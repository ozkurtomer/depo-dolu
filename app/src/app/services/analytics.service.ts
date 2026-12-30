import { Injectable } from '@angular/core';
import { Capacitor } from '@capacitor/core';
import { FirebaseAnalytics } from '@capacitor-firebase/analytics';
import { Settings } from '../models';

/**
 * İsimsiz kullanım sayacı (Google Analytics for Firebase): kaç kişi açıyor, geri dönüyor mu,
 * hangi il ve yakıt seçiliyor. Hesap, ad ve reklam kimliği yok. Yalnız telefon uygulamasında çalışır;
 * Ayarlar'dan kapatılabilir. Sayaç hata verirse uygulama etkilenmez.
 */
@Injectable({ providedIn: 'root' })
export class AnalyticsService {
  readonly supported = Capacitor.isNativePlatform();

  async apply({ analytics, city, fuel }: Pick<Settings, 'analytics' | 'city' | 'fuel'>): Promise<void> {
    if (!this.supported) return;
    try {
      await FirebaseAnalytics.setEnabled({ enabled: analytics });
      if (!analytics) return;
      await FirebaseAnalytics.setUserProperty({ key: 'il', value: city });
      await FirebaseAnalytics.setUserProperty({ key: 'yakit', value: fuel });
    } catch (e) {
      console.warn('Kullanım sayacı ayarlanamadı', e);
    }
  }
}
