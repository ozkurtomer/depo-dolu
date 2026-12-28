import { Component, computed, effect, inject, input, output, signal } from '@angular/core';
import { IonContent, IonRefresher, IonRefresherContent } from '@ionic/angular/standalone';
import { Capacitor } from '@capacitor/core';
import { Share } from '@capacitor/share';
import { ChangeEntry, FUELS, FuelKey, HistoryEntry, fuelLabel } from '../models';
import { PricesService } from '../services/prices.service';
import { PushService } from '../services/push.service';
import { SettingsService } from '../services/settings.service';
import { APP_STORE_URL, REPO_URL, TELEGRAM_BOT_URL, TELEGRAM_URL, WEB_URL } from '../config';
import { ago, decimalSeparator, pct, tl, tlWhole } from '../format';
import { locale, t } from '../i18n';
import { LangService } from '../services/lang.service';
import { PriceChartComponent } from './price-chart.component';
import { priceShareUrl } from '../share';
import { RangeKey, RANGES, availableRanges, seriesChange, sliceSeries } from '../trip';
import { TripComponent } from './trip.component';
import { BudgetComponent } from './budget.component';
import { AnnouncementComponent } from './announcement.component';
import { InstallCardComponent } from './install-card.component';
import { FuelLogComponent } from './fuel-log.component';
import { AlarmComponent } from './alarm.component';
import { FavoritesComponent } from './favorites.component';
import { stationsUrl } from '../location';
import { RemindersComponent } from './reminders.component';

const TANK_SIZES = [30, 40, 50, 60, 70];

@Component({
  selector: 'dd-home',
  imports: [IonContent, IonRefresher, IonRefresherContent, PriceChartComponent, TripComponent, BudgetComponent,
    AnnouncementComponent, InstallCardComponent, FuelLogComponent, AlarmComponent, FavoritesComponent, RemindersComponent],
  templateUrl: './home.component.html',
  styleUrl: './home.component.scss',
  host: { class: 'ion-page' },
})
export class HomeComponent {
  readonly prices = inject(PricesService);
  readonly push = inject(PushService);
  private settingsService = inject(SettingsService);
  private lang = inject(LangService);

  readonly pickCity = output<void>();
  /** Aynı bileşen iki sekmeyi çizer: fiyat ekranı ya da araçlar. */
  readonly view = input<'price' | 'tools'>('price');

  readonly fuels = FUELS;
  readonly tanks = TANK_SIZES;
  readonly stationsUrl = stationsUrl(Capacitor.getPlatform());
  readonly telegramUrl = TELEGRAM_URL;
  readonly hasBot = !!TELEGRAM_BOT_URL;

  /** Seçili il ve yakıtı bota taşır; kullanıcı botta ilini yeniden seçmek zorunda kalmaz. */
  readonly telegramLink = computed(() => {
    const s = this.settings();
    if (!TELEGRAM_BOT_URL) return TELEGRAM_URL;
    return s.city ? `${TELEGRAM_BOT_URL}?start=${s.city}_${s.fuel}` : TELEGRAM_BOT_URL;
  });
  readonly repoUrl = REPO_URL;
  /** Mağaza bağlantısı yalnız web'de; telefon uygulamasında gösterilmez. */
  readonly appStoreUrl = Capacitor.isNativePlatform() ? '' : APP_STORE_URL;
  readonly privacyUrl = `${REPO_URL}/blob/main/docs/PRIVACY.md`;
  readonly allPricesUrl = `${WEB_URL}fiyatlar/`;
  readonly mapUrl = `${WEB_URL}harita/`;
  readonly tl = tl;
  readonly tlWhole = tlWhole;
  readonly ago = ago;
  readonly fuelLabel = fuelLabel;
  readonly t = t;
  readonly decimalSeparator = decimalSeparator;
  readonly pct = pct;
  /** Cümle içinde küçük harfle kullanılan yakıt adı (LPG hariç). */
  readonly fuelLower = (key: FuelKey) => (key === 'lpg' ? fuelLabel(key) : fuelLabel(key).toLocaleLowerCase(locale()));

  readonly settings = this.settingsService.settings;
  readonly history = signal<HistoryEntry[]>([]);
  readonly feed = signal<ChangeEntry[]>([]);
  readonly pushMessage = signal<string | null>(null);
  readonly busy = signal(false);
  readonly shareMessage = signal<string | null>(null);
  readonly sourceUrl = computed(() => this.prices.latest()?.sourceUrl ?? 'https://www.epdk.gov.tr/Detay/Icerik/3-0-158/akaryak%C4%B1tfiyat');

  readonly city = computed(() => {
    const slug = this.settings().city;
    return slug ? this.prices.latest()?.prices[slug] ?? null : null;
  });

  readonly price = computed(() => this.city()?.[this.settings().fuel] ?? null);

  /** "97,80" → ["97", "80"] */
  readonly digits = computed(() => {
    this.lang.lang(); // dil değişince ayraç da değişir
    const p = this.price();
    return p == null ? null : tl(p).split(decimalSeparator());
  });

  readonly series = computed(() => PricesService.series(this.history(), this.settings().fuel));

  /** Grafik aralığı: geçmiş uzadıkça 1 ay / 3 ay / 1 yıl düğmeleri görünür. */
  readonly range = signal<RangeKey>('all');
  readonly ranges = computed(() => availableRanges(this.series()));
  readonly visibleSeries = computed(() => {
    const days = RANGES.find(r => r.key === this.range())?.days ?? null;
    return this.ranges().length ? sliceSeries(this.series(), days) : this.series();
  });
  readonly rangeChange = computed(() => seriesChange(this.visibleSeries()));

  readonly lastMove = computed(() => {
    const s = this.series();
    if (s.length < 2) return null;
    const delta = s[s.length - 1].price - s[s.length - 2].price;
    return { delta: Math.abs(delta), up: delta > 0, at: s[s.length - 1].at };
  });

  /** Seçili yakıt için Türkiye geneli: ortalama, en ucuz, en pahalı ve bu ilin sırası. */
  readonly country = computed(() => {
    const latest = this.prices.latest();
    const fuel = this.settings().fuel;
    const mine = this.price();
    if (!latest || mine == null) return null;

    const all = Object.entries(latest.prices)
      .map(([slug, c]) => ({ slug, name: c.name, price: c[fuel] }))
      .filter((c): c is { slug: string; name: string; price: number } => c.price != null)
      .sort((a, b) => a.price - b.price);
    if (all.length < 2) return null;

    const avg = all.reduce((s, c) => s + c.price, 0) / all.length;
    const diff = mine - avg;
    const rank = all.filter(c => c.price < mine).length + 1;
    return { avg, diff, rank, total: all.length, cheapest: all[0], priciest: all[all.length - 1] };
  });

  readonly tank = computed(() => {
    const price = this.price();
    return price == null ? null : price * this.settings().liters;
  });

  readonly cityFeed = computed(() => this.feed().filter(c => c.city === this.settings().city).slice(0, 5));

  constructor() {
    effect(() => {
      const slug = this.settings().city;
      if (slug) this.loadHistory(slug);
    });
    this.prices.changes().then(f => this.feed.set(f));
  }

  private async loadHistory(slug: string) {
    this.history.set([]);
    const history = await this.prices.history(slug);
    if (this.settings().city === slug) this.history.set(history);
  }

  async refresh(event: CustomEvent) {
    const slug = this.settings().city;
    try {
      await Promise.all([
        this.prices.loadLatest(),
        slug ? this.loadHistory(slug) : Promise.resolve(),
        this.prices.changes().then(f => this.feed.set(f)),
      ]);
    } finally {
      (event.target as HTMLIonRefresherElement).complete();
    }
  }

  async chooseFuel(fuel: FuelKey) {
    const s = this.settings();
    if (!s.city || s.fuel === fuel) return;
    await this.settingsService.select(s.city, fuel);
  }

  setLiters(liters: number) {
    this.settingsService.update({ liters });
  }

  async toggleNotify() {
    if (this.busy()) return;
    this.busy.set(true);
    try {
      const result = await this.settingsService.setNotify(!this.settings().notify);
      this.pushMessage.set(
        result === 'denied' ? 'home.pushDenied' : result === 'error' ? 'home.pushError' : null,
      );
    } finally {
      this.busy.set(false);
    }
  }

  async sharePrice(copyOnly = false) {
    const s = this.settings();
    const city = this.city();
    const price = this.price();
    if (!s.city || !city || price == null) return;
    const url = priceShareUrl(WEB_URL, s.city, s.fuel);
    const text = t('home.shareText', { city: city.name, fuel: fuelLabel(s.fuel), price: tl(price) });
    try {
      if (!copyOnly && Capacitor.isNativePlatform()) {
        // Telefonda Android/iOS'un kendi paylaşım menüsü (WhatsApp, Telegram...)
        await Share.share({ title: 'Depo Dolu', text, url, dialogTitle: t('home.shareDialog') });
      } else if (!copyOnly && navigator.share) {
        await navigator.share({ title: 'Depo Dolu', text, url });
      } else {
        await navigator.clipboard.writeText(`${text}\n${url}`);
        this.shareMessage.set('home.copied');
      }
    } catch (error) {
      const cancelled = (error instanceof DOMException && error.name === 'AbortError')
        || (error instanceof Error && /cancel/i.test(error.message));
      if (!cancelled)
        this.shareMessage.set('home.shareFail');
    }
  }
}
