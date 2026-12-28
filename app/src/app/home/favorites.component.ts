import { Component, computed, inject } from '@angular/core';
import { tl } from '../format';
import { t } from '../i18n';
import { CityChangeService } from '../services/city-change.service';
import { PricesService } from '../services/prices.service';
import { SettingsService } from '../services/settings.service';

/** Favori illerin seçili yakıttaki fiyatı; dokununca o ile geçer. */
@Component({
  selector: 'dd-favorites',
  template: `
    <section class="card">
      <div class="head">
        <h2>{{ t('fav.title') }}</h2>
        <button type="button" class="btn ghost small" [attr.aria-pressed]="isFavorite()" (click)="toggle()">
          {{ isFavorite() ? '★ ' + t('fav.remove') : '☆ ' + t('fav.add') }}
        </button>
      </div>
      @if (rows().length) {
        <div class="chips">
          @for (r of rows(); track r.slug) {
            <button type="button" class="chip" [class.on]="r.slug === settings().city" (click)="open(r.slug)">
              {{ r.name }} <small>{{ r.price == null ? '—' : tl(r.price) + ' ₺' }}</small>
            </button>
          }
        </div>
      } @else {
        <p class="sub">{{ t('fav.empty') }}</p>
      }
    </section>
  `,
  styleUrl: './tools.scss',
})
export class FavoritesComponent {
  private prices = inject(PricesService);
  private settingsService = inject(SettingsService);
  private cityChange = inject(CityChangeService);
  readonly settings = this.settingsService.settings;
  readonly t = t;
  readonly tl = tl;

  readonly isFavorite = computed(() => this.settings().favorites.includes(this.settings().city ?? ''));
  readonly rows = computed(() => {
    const latest = this.prices.latest();
    const { favorites, fuel } = this.settings();
    return favorites.flatMap(slug => {
      const city = latest?.prices[slug];
      return city ? [{ slug, name: city.name, price: city[fuel] }] : [];
    });
  });

  toggle() {
    const { city, favorites } = this.settings();
    if (!city) return;
    this.settingsService.update({
      favorites: favorites.includes(city) ? favorites.filter(f => f !== city) : [...favorites, city],
    });
  }

  async open(slug: string) {
    if (!(await this.cityChange.confirm(slug))) return;
    await this.settingsService.select(slug, this.settings().fuel);
  }
}
