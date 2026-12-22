import { Injectable } from '@angular/core';
import { InAppReview } from '@capacitor-community/in-app-review';
import { Capacitor } from '@capacitor/core';
import { Preferences } from '@capacitor/preferences';
import { recordOpen } from '../review';

const KEY = 'depodolu.review.v1';

/** Mağazanın kendi puanlama penceresi. Gösterip göstermeyeceğine sistem karar verir. */
@Injectable({ providedIn: 'root' })
export class ReviewService {
  async onAppOpen(): Promise<void> {
    if (!Capacitor.isNativePlatform()) return;
    try {
      const { value } = await Preferences.get({ key: KEY });
      const { state, ask } = recordOpen(value ? JSON.parse(value) : null, Date.now());
      await Preferences.set({ key: KEY, value: JSON.stringify(state) });
      if (ask) setTimeout(() => InAppReview.requestReview().catch(() => { }), 8000);
    } catch (e) {
      console.warn('Puan isteği atlandı', e);
    }
  }
}
