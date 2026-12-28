import { Component, computed, inject, output, signal } from '@angular/core';
import { IonContent } from '@ionic/angular/standalone';
import { tl } from '../format';
import { t } from '../i18n';
import { FUELS, FuelKey } from '../models';
import { rankCities } from '../ranking';
import { CityChangeService } from '../services/city-change.service';
import { LangService } from '../services/lang.service';
import { PricesService } from '../services/prices.service';
import { SettingsService } from '../services/settings.service';

/** İllerin fiyat sıralaması. Bir ile dokununca o il seçilir ve fiyat ekranına dönülür. */
@Component({
  selector: 'dd-cities',
  imports: [IonContent],
  templateUrl: './cities.component.html',
  styleUrl: './cities.component.scss',
  host: { class: 'ion-page' },
})
export class CitiesComponent {
  private prices = inject(PricesService);
  private settingsService = inject(SettingsService);
  private lang = inject(LangService);
  private cityChange = inject(CityChangeService);

  readonly picked = output<void>();

  readonly t = t;
  readonly tl = tl;
  readonly fuels = FUELS;
  readonly fuel = signal<FuelKey>(this.settingsService.settings().fuel);
  readonly expensiveFirst = signal(false);
  readonly query = signal('');
  readonly selected = computed(() => this.settingsService.settings().city);

  readonly rows = computed(() => {
    this.lang.lang();
    const latest = this.prices.latest();
    return latest ? rankCities(latest.prices, this.fuel(), this.expensiveFirst(), this.query()) : [];
  });

  async choose(slug: string) {
    if (!(await this.cityChange.confirm(slug))) return;
    await this.settingsService.select(slug, this.fuel());
    this.picked.emit();
  }
}
