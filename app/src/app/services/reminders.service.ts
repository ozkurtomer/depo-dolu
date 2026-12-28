import { Injectable, inject, signal } from '@angular/core';
import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import { Preferences } from '@capacitor/preferences';
import { t } from '../i18n';
import {
  ALL_NOTICE_IDS, DEFAULT_LEAD, LeadDays, ReminderKey, Reminders, noticePlan, parseLead, parseReminders,
} from '../maintenance';
import { LangService } from './lang.service';

const KEY = 'depodolu.reminders.v1';
const LEAD_KEY = 'depodolu.reminders.lead.v1';

export type ScheduleResult = 'ok' | 'denied' | 'error';

/** Bakım tarihleri cihazda saklanır; bildirimleri telefonun kendisi kurar, sunucu yoktur. */
@Injectable({ providedIn: 'root' })
export class RemindersService {
  private lang = inject(LangService);
  readonly reminders = signal<Reminders>({});
  /** Tarihten kaç gün önce ilk bildirim gelsin. */
  readonly lead = signal<LeadDays>(DEFAULT_LEAD);
  readonly supported = Capacitor.isNativePlatform();
  private loading: Promise<void> | null = null;
  private queue: Promise<unknown> = Promise.resolve();

  load(): Promise<void> {
    return (this.loading ??= (async () => {
      try {
        const { value } = await Preferences.get({ key: KEY });
        if (value) this.reminders.set(parseReminders(JSON.parse(value)));
        const lead = await Preferences.get({ key: LEAD_KEY });
        if (lead.value) this.lead.set(parseLead(Number(lead.value)));
      } catch {
        // Bozuk kayıt: boş listeyle devam et.
      }
    })());
  }

  /** `date` boşsa hatırlatıcı silinir. İzin yalnızca kullanıcı tarih girince istenir. */
  async set(key: ReminderKey, date: string): Promise<ScheduleResult> {
    await this.load();
    const next = parseReminders({ ...this.reminders(), [key]: date });
    this.reminders.set(next);
    await Preferences.set({ key: KEY, value: JSON.stringify(next) });
    return this.schedule(!!date);
  }

  /** Seçilen süre kaydedilir ve kurulu bildirimler yeni süreye göre yeniden kurulur. */
  async setLead(days: number): Promise<ScheduleResult> {
    await this.load();
    const lead = parseLead(days);
    this.lead.set(lead);
    await Preferences.set({ key: LEAD_KEY, value: String(lead) });
    return this.schedule(true);
  }

  /** Art arda değişiklikler sırayla kurulur; eski liste yenisinin üstüne yazamaz. */
  private schedule(ask: boolean): Promise<ScheduleResult> {
    const run = async (): Promise<ScheduleResult> => {
      if (!this.supported) return 'ok';
      try {
        await LocalNotifications.cancel({ notifications: ALL_NOTICE_IDS.map(id => ({ id })) });
        const plan = noticePlan(this.reminders(), new Date(), this.lead());
        if (!plan.length) return 'ok';
        let { display } = await LocalNotifications.checkPermissions();
        if (ask && display !== 'granted') ({ display } = await LocalNotifications.requestPermissions());
        if (display !== 'granted') return 'denied';
        this.lang.lang();
        await LocalNotifications.schedule({
          notifications: plan.map(n => ({
            id: n.id,
            title: t('care.' + n.key),
            body: t(n.daysBefore === 1 ? 'care.tomorrow' : 'care.soon', { n: n.daysBefore }),
            schedule: { at: n.at, allowWhileIdle: true },
          })),
        });
        return 'ok';
      } catch (e) {
        console.warn('Bakım bildirimi kurulamadı', e);
        return 'error';
      }
    };
    const result = this.queue.then(run);
    this.queue = result;
    return result;
  }
}
