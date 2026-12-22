import { Injectable, effect, inject, signal } from '@angular/core';
import { Capacitor, SystemBars, SystemBarsStyle } from '@capacitor/core';
import { SettingsService } from './settings.service';

/** Açık / koyu görünüm. "Sistem" seçiliyken telefonun ayarı izlenir. */
@Injectable({ providedIn: 'root' })
export class ThemeService {
  private settings = inject(SettingsService);
  private media = window.matchMedia('(prefers-color-scheme: dark)');
  private systemDark = signal(this.media.matches);

  constructor() {
    this.media.addEventListener('change', e => this.systemDark.set(e.matches));
    effect(() => {
      const theme = this.settings.settings().theme;
      const dark = theme === 'dark' || (theme === 'system' && this.systemDark());
      document.documentElement.classList.toggle('dd-dark', dark);
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#0f1719' : '#0E3B4A');
      if (Capacitor.isNativePlatform())
        SystemBars.setStyle({ style: dark ? SystemBarsStyle.Dark : SystemBarsStyle.Light }).catch(() => { });
    });
  }
}
