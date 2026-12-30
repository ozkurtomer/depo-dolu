import { Capacitor } from '@capacitor/core';
import { Component, computed, inject, input, output, signal } from '@angular/core';
import { IonContent } from '@ionic/angular/standalone';
import { APP_STORE_URL, REPO_URL, TELEGRAM_BOT_URL } from '../config';
import { t } from '../i18n';
import { FUELS, FuelKey, Theme } from '../models';
import { LangService } from '../services/lang.service';
import { PricesService } from '../services/prices.service';
import { PushService } from '../services/push.service';
import { SettingsService } from '../services/settings.service';

/** Kullanıcı tercihleri. Her değişiklik hemen kaydedilir; "Kaydet" düğmesi yoktur. */
@Component({
  selector: 'dd-settings',
  imports: [IonContent],
  templateUrl: './settings.component.html',
  styleUrl: './settings.component.scss',
  host: { class: 'ion-page' },
})
export class SettingsComponent {
  private prices = inject(PricesService);
  private service = inject(SettingsService);
  readonly push = inject(PushService);
  readonly lang = inject(LangService);

  /** İlk kurulumda alttaki onay düğmesi gösterilir; sekme olarak açılınca gerek yoktur. */
  readonly first = input(false);
  readonly done = output<void>();
  readonly pickCity = output<void>();

  readonly settings = this.service.settings;
  readonly t = t;
  readonly fuels = FUELS;
  readonly tanks = [30, 40, 50, 60, 70];
  readonly themes: Theme[] = ['system', 'light', 'dark'];
  readonly privacyUrl = `${REPO_URL}/blob/main/docs/PRIVACY.md`;
  /** Mağazadaki puan ve yorum sayfası; web'de gösterilmez. */
  readonly rateUrl = Capacitor.getPlatform() === 'ios' ? `${APP_STORE_URL}?action=write-review`
    : Capacitor.getPlatform() === 'android' ? 'https://play.google.com/store/apps/details?id=com.depodolu.app' : '';
  /** Seçili il ve yakıtı bota taşır; botta yeniden seçmek gerekmez. */
  readonly telegramLink = computed(() => {
    const s = this.settings();
    return s.city ? `${TELEGRAM_BOT_URL}?start=${s.city}_${s.fuel}` : TELEGRAM_BOT_URL;
  });
  readonly message = signal<string | null>(null);
  readonly busy = signal(false);

  readonly cityName = computed(() => {
    const slug = this.settings().city;
    return slug ? this.prices.latest()?.prices[slug]?.name ?? '' : '';
  });

  setTheme(theme: Theme) {
    this.service.update({ theme });
  }

  setLang(lang: 'tr' | 'en') {
    if (this.lang.lang() !== lang) this.lang.toggle();
  }

  setFuel(fuel: FuelKey) {
    const city = this.settings().city;
    if (city && this.settings().fuel !== fuel) this.service.select(city, fuel);
  }

  setLiters(liters: number) {
    this.service.update({ liters });
  }

  /** Boş ya da saçma girişler kaydedilmez; alan eski değerine döner. */
  setNumber(key: 'consumption' | 'monthlyKm', input: HTMLInputElement) {
    const value = input.valueAsNumber;
    const max = key === 'consumption' ? 50 : 20000;
    if (Number.isFinite(value) && value > 0 && value <= max) this.service.update({ [key]: value });
    else input.value = String(this.settings()[key]);
  }

  setAnalytics(on: boolean) {
    this.service.update({ analytics: on });
  }

  async setNotify(on: boolean) {
    if (this.busy()) return;
    this.busy.set(true);
    try {
      const result = await this.service.setNotify(on);
      this.message.set(result === 'denied' ? 'home.pushDenied' : result === 'error' ? 'home.pushError' : null);
    } finally {
      this.busy.set(false);
    }
  }
}
