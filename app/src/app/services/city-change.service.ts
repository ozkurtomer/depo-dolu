import { Injectable, inject } from '@angular/core';
import { AlertController } from '@ionic/angular/standalone';
import { t } from '../i18n';
import { PricesService } from './prices.service';
import { SettingsService } from './settings.service';

/** İl değiştirmeden önce kullanıcıya sorar. İlk seçimde ve aynı ile dokununca sormaz. */
@Injectable({ providedIn: 'root' })
export class CityChangeService {
  private alerts = inject(AlertController);
  private settings = inject(SettingsService);
  private prices = inject(PricesService);

  async confirm(slug: string): Promise<boolean> {
    const current = this.settings.settings().city;
    if (!current || current === slug) return true;
    const city = this.prices.latest()?.prices[slug]?.name ?? slug;
    const alert = await this.alerts.create({
      message: t('city.confirm', { city }),
      buttons: [
        { text: t('city.confirmNo'), role: 'cancel' },
        { text: t('city.confirmYes'), role: 'confirm' },
      ],
    });
    await alert.present();
    const { role } = await alert.onDidDismiss();
    return role === 'confirm';
  }
}
