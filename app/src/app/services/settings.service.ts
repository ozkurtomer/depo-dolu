import { Injectable, inject, signal } from '@angular/core';
import { Preferences } from '@capacitor/preferences';
import { FuelKey, Settings, topicFor } from '../models';
import { AnalyticsService } from './analytics.service';
import { PushResult, PushService } from './push.service';
import { WidgetService } from './widget.service';

const KEY = 'depodolu.settings.v1';

const DEFAULTS: Settings = {
  city: null, fuel: 'benzin', notify: false, liters: 50, consumption: 7, monthlyKm: 1200, alarm: null,
  favorites: [], theme: 'system', prefsDone: false, analytics: true,
};

/** Kullanıcının seçimleri. Cihazda saklanır; sunucuya hiçbir şey gönderilmez. */
@Injectable({ providedIn: 'root' })
export class SettingsService {
  private push = inject(PushService);
  private widget = inject(WidgetService);
  private analytics = inject(AnalyticsService);

  readonly settings = signal<Settings>(DEFAULTS);
  readonly loaded = signal(false);

  async load(): Promise<void> {
    try {
      const { value } = await Preferences.get({ key: KEY });
      if (value) this.settings.set({ ...DEFAULTS, ...JSON.parse(value) });
    } catch {
      // Bozuk kayıt: varsayılanlarla devam et.
    }
    this.loaded.set(true);
    // Kutu, güncellemeden sonra ilk açılışta da seçili ili görsün.
    this.widget.refresh();
    this.analytics.apply(this.settings());
  }

  async update(patch: Partial<Settings>): Promise<Settings> {
    const next = { ...this.settings(), ...patch };
    this.settings.set(next);
    await Preferences.set({ key: KEY, value: JSON.stringify(next) });
    // Android ana ekran kutusu ve alarm aynı kaydı okur; değişikliği hemen görsünler.
    this.widget.refresh();
    if ('analytics' in patch || 'city' in patch || 'fuel' in patch) this.analytics.apply(next);
    return next;
  }

  /**
   * İl ya da yakıt değişince bildirim aboneliğini de taşır:
   * eski konudan çıkar, yenisine abone olur.
   */
  async select(city: string, fuel: FuelKey): Promise<void> {
    const before = this.settings();
    await this.update({ city, fuel });
    if (before.notify && before.city && (before.city !== city || before.fuel !== fuel)) {
      const ok = await this.push.enable(topicFor(city, fuel), topicFor(before.city, before.fuel));
      if (ok !== 'ok') await this.update({ notify: false });
    }
  }

  async setNotify(on: boolean): Promise<PushResult | 'off'> {
    const s = this.settings();
    if (!s.city) return 'error';
    const topic = topicFor(s.city, s.fuel);
    if (!on) {
      try {
        await this.push.disable(topic);
        await this.update({ notify: false });
        return 'off';
      } catch {
        return 'error';
      }
    }
    const result = await this.push.enable(topic);
    await this.update({ notify: result === 'ok' });
    return result;
  }
}
