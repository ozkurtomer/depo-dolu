import { Component, OnInit, computed, effect, inject, signal, viewChild } from '@angular/core';
import { App } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { IonApp } from '@ionic/angular/standalone';
import { HomeComponent } from './home/home.component';
import { InstallService } from './services/install.service';
import { LangService } from './services/lang.service';
import { PricesService } from './services/prices.service';
import { ReviewService } from './services/review.service';
import { ThemeService } from './services/theme.service';
import { SettingsService } from './services/settings.service';
import { SetupComponent } from './setup/setup.component';
import { SettingsComponent } from './settings/settings.component';
import { CitiesComponent } from './cities/cities.component';
import { RemindersService } from './services/reminders.service';
import { Tab, TabBarComponent } from './tab-bar.component';
import { cityPagePath, selectionFromUrl } from './share';
import { CITY_COORDS } from './trip';

@Component({
  selector: 'app-root',
  imports: [IonApp, HomeComponent, SetupComponent, SettingsComponent, CitiesComponent, TabBarComponent],
  template: `
    <ion-app>
      @if (settings.loaded()) {
        @if (showSetup()) {
          <dd-setup [mode]="settings.settings().city ? 'city' : 'onboard'" (done)="pickingCity.set(false)" />
        } @else if (firstRun()) {
          <dd-settings [first]="true" (done)="finishFirstRun()" (pickCity)="pickingCity.set(true)" />
        } @else {
          <div class="shell">
            <div class="view">
              @switch (tab()) {
                @case ('cities') { <dd-cities (picked)="tab.set('price')" /> }
                @case ('tools') { <dd-home view="tools" (pickCity)="pickingCity.set(true)" /> }
                @case ('settings') { <dd-settings (pickCity)="pickingCity.set(true)" /> }
                @default { <dd-home (pickCity)="pickingCity.set(true)" /> }
              }
            </div>
            <dd-tab-bar [active]="tab()" (choose)="tab.set($event)" />
          </div>
        }
      }
    </ion-app>
  `,
  styles: `
    .shell { position: absolute; inset: 0; display: flex; flex-direction: column; }
    .view { position: relative; flex: 1; min-height: 0; }
  `,
})
export class AppComponent implements OnInit {
  readonly settings = inject(SettingsService);
  private prices = inject(PricesService);
  // Tarayıcının kurulum olayı sayfa açılır açılmaz gelir; servis şimdiden dinlemeli.
  private install = inject(InstallService);
  // Dil, ilk ekran çizilmeden önce seçilmeli.
  private lang = inject(LangService);
  private theme = inject(ThemeService);
  private review = inject(ReviewService);
  private reminders = inject(RemindersService);

  readonly pickingCity = signal(false);
  readonly tab = signal<Tab>('price');
  /** Uygulamayı ilk kuran, il seçtikten sonra tercihlerini tamamlar. Web'de zorlanmaz. */
  readonly firstRun = computed(() => Capacitor.isNativePlatform() && !this.settings.settings().prefsDone);
  private setup = viewChild(SetupComponent);
  readonly showSetup = computed(() => this.pickingCity() || !this.settings.settings().city);

  /** Statik il sayfasından (bursa/motorin/) açıldıysa adres seçimle birlikte değişir. */
  private onCityPage = signal(false);

  constructor() {
    // Android geri tuşu: önce bir önceki ekrana döner, ana ekranda uygulamayı arka plana alır.
    if (Capacitor.getPlatform() === 'android') {
      App.addListener('backButton', () => {
        const setup = this.setup();
        if (setup?.step() === 'fuel') setup.step.set('city');
        else if (this.pickingCity()) this.pickingCity.set(false);
        else if (this.firstRun()) this.finishFirstRun();
        else if (this.tab() !== 'price') this.tab.set('price');
        else App.minimizeApp();
      });
    }
    effect(() => {
      const { city, fuel } = this.settings.settings();
      if (!this.onCityPage() || !city) return;
      const next = new URL(cityPagePath(city, fuel), document.baseURI);
      if (next.pathname !== window.location.pathname) history.replaceState(null, '', next);
    });
  }

  finishFirstRun() {
    void this.settings.update({ prefsDone: true });
  }

  async ngOnInit() {
    const pricesLoaded = this.prices.loadLatest();
    await this.settings.load();
    // Paylaşılan seçim fiyatlar gelmeden uygulanır: il sayfasından gelen yeni kullanıcı
    // önce "Hangi ilde?" ekranını görmesin. İl anahtarları sabit listeyle doğrulanır.
    const url = new URL(window.location.href);
    const shared = selectionFromUrl(url, { prices: CITY_COORDS });
    if (shared) {
      await this.settings.select(shared.city, shared.fuel);
      this.onCityPage.set(!url.searchParams.has('il'));
    }
    await pricesLoaded;
    await this.reminders.load();
    await this.review.onAppOpen();
  }
}
