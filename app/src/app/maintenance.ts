/** Araç bakım tarihleri: saf hesaplar. Tarihler "2027-03-15" biçiminde, cihazın yerel gününe göredir. */
export const REMINDER_KEYS = ['muayene', 'sigorta', 'kasko', 'yag'] as const;
export type ReminderKey = (typeof REMINDER_KEYS)[number];
export type Reminders = Partial<Record<ReminderKey, string>>;

/** Kullanıcının seçebildiği "kaç gün önce" değerleri. Tarihten 1 gün önceki bildirim her zaman gelir. */
export const LEAD_OPTIONS = [1, 3, 7, 14, 30] as const;
export type LeadDays = (typeof LEAD_OPTIONS)[number];
export const DEFAULT_LEAD: LeadDays = 7;

/** Kayıtlı değer tanınmıyorsa varsayılana döner. */
export const parseLead = (value: unknown): LeadDays =>
  LEAD_OPTIONS.includes(value as LeadDays) ? (value as LeadDays) : DEFAULT_LEAD;

export const noticeDays = (lead: LeadDays): number[] => (lead === 1 ? [1] : [lead, 1]);
const NOTICE_HOUR = 10;

function parts(date: string): [number, number, number] | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  if (!m) return null;
  const [y, mo, d] = [+m[1], +m[2], +m[3]];
  const check = new Date(y, mo - 1, d);
  return y >= 2000 && y <= 2100 && check.getMonth() === mo - 1 && check.getDate() === d ? [y, mo, d] : null;
}

export const isDate = (value: unknown): value is string => typeof value === 'string' && parts(value) !== null;

/** Bugünden tarihe kaç gün var? Bugün 0, geçmiş eksi. Saat farkı ve yaz saati sonucu etkilemez. */
export function daysLeft(date: string, now = new Date()): number | null {
  const p = parts(date);
  if (!p) return null;
  return Math.round((Date.UTC(p[0], p[1] - 1, p[2]) - Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())) / 86_400_000);
}

/** "Yapıldı": aynı gün bir yıl sonrası. 29 Şubat, 28 Şubat'a düşer. */
export function addYear(date: string): string {
  const p = parts(date);
  if (!p) return date;
  const [y, m, d] = p;
  const day = Math.min(d, new Date(y + 1, m, 0).getDate());
  return `${y + 1}-${String(m).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export interface Notice { id: number; key: ReminderKey; daysBefore: number; at: Date; }

/** Her bildirimin sabit bir numarası vardır; yeniden kurmadan önce hepsi iptal edilir. */
export const noticeId = (key: ReminderKey, daysBefore: number) =>
  7000 + REMINDER_KEYS.indexOf(key) * 10 + (daysBefore === 1 ? 1 : 0);

export const ALL_NOTICE_IDS = REMINDER_KEYS.flatMap(k => [noticeId(k, DEFAULT_LEAD), noticeId(k, 1)]);

/** Yalnızca gelecekteki bildirimler: geçmişe bildirim kurulursa telefon hemen gösterir. */
export function noticePlan(reminders: Reminders, now = new Date(), lead: LeadDays = DEFAULT_LEAD): Notice[] {
  return REMINDER_KEYS.flatMap(key => {
    const p = reminders[key] ? parts(reminders[key]!) : null;
    if (!p) return [];
    return noticeDays(lead)
      .map(daysBefore => ({ id: noticeId(key, daysBefore), key, daysBefore, at: new Date(p[0], p[1] - 1, p[2] - daysBefore, NOTICE_HOUR) }))
      .filter(n => n.at.getTime() > now.getTime());
  });
}

/** Cihazdaki kayıt bozuksa ya da tanınmayan alan varsa sessizce atılır. */
export function parseReminders(value: unknown): Reminders {
  const out: Reminders = {};
  if (value && typeof value === 'object')
    for (const key of REMINDER_KEYS) {
      const date = (value as Record<string, unknown>)[key];
      if (isDate(date)) out[key] = date;
    }
  return out;
}
