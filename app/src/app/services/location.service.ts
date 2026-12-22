import { Injectable } from '@angular/core';
import { Geolocation } from '@capacitor/geolocation';
import { nearestCity } from '../location';

@Injectable({ providedIn: 'root' })
export class LocationService {
  /** İzin reddi ya da konum kapalıysa hata fırlatır; Türkiye dışındaysa null döner. */
  async findCity(): Promise<string | null> {
    const { coords } = await Geolocation.getCurrentPosition({ enableHighAccuracy: false, timeout: 10000 });
    return nearestCity(coords.latitude, coords.longitude);
  }
}
