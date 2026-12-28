import { Component, inject, signal } from '@angular/core';
import { t } from '../i18n';
import { LEAD_OPTIONS, REMINDER_KEYS, ReminderKey, addYear, daysLeft } from '../maintenance';
import { RemindersService } from '../services/reminders.service';

@Component({
  selector: 'dd-reminders',
  template: `
    <section class="card">
      <h2>{{ t('care.title') }}</h2>
      <div class="fields">
        @if (service.supported) {
        <label class="wide">{{ t('care.lead') }}
          <select (change)="setLead($any($event.target).value)">
            @for (days of leadOptions; track days) {
            <option [value]="days" [selected]="days === service.lead()">{{ t('care.lead' + days) }}</option>
            }
          </select>
        </label>
        }
        @for (key of keys; track key) {
        <label class="wide">{{ t('care.' + key) }}
          <input type="date" min="2000-01-01" max="2100-12-31" [value]="service.reminders()[key] ?? ''"
            (change)="set(key, $any($event.target).value)" />
          @if (status(key); as s) {
          <span class="due" [class.bad]="s.urgent">{{ s.text }}
            <button type="button" class="btn ghost small" (click)="renew(key)">{{ t('care.renew') }}</button>
            <button type="button" class="btn ghost small" (click)="set(key, '')">{{ t('care.clear') }}</button>
          </span>
          }
        </label>
        }
      </div>
      @if (message(); as m) { <p class="note bad" role="status">{{ t(m) }}</p> }
      <p class="note">{{ t(service.supported ? 'care.note' : 'care.noteWeb') }}</p>
    </section>
  `,
  styleUrl: './tools.scss',
  styles: `.due { display: flex; flex-wrap: wrap; align-items: center; gap: 0.25rem; font-weight: 600; }`,
})
export class RemindersComponent {
  readonly service = inject(RemindersService);
  readonly keys = REMINDER_KEYS;
  readonly leadOptions = LEAD_OPTIONS;
  readonly t = t;
  readonly message = signal<string | null>(null);

  constructor() {
    this.service.load();
  }

  status(key: ReminderKey) {
    const date = this.service.reminders()[key];
    const days = date ? daysLeft(date) : null;
    if (days == null) return null;
    const text = days < 0 ? t('care.overdue', { n: -days }) : days === 0 ? t('care.today') : t('care.left', { n: days });
    return { text, urgent: days <= 7 };
  }

  async set(key: ReminderKey, date: string) {
    const result = await this.service.set(key, date);
    this.message.set(result === 'denied' ? 'care.denied' : result === 'error' ? 'care.error' : null);
  }

  async setLead(value: string) {
    const result = await this.service.setLead(Number(value));
    this.message.set(result === 'denied' ? 'care.denied' : result === 'error' ? 'care.error' : null);
  }

  renew(key: ReminderKey) {
    const date = this.service.reminders()[key];
    if (date) return this.set(key, addYear(date));
    return undefined;
  }
}
