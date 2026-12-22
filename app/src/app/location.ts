import { CITY_COORDS } from './trip';

/** Bundan uzaktaki konum Türkiye'de bir ile bağlanmaz (yurt dışı). */
const MAX_KM = 200;

/** Konuma en yakın il merkezi. Sınır ilçelerinde komşu il çıkabilir; kullanıcı onaylayıp değiştirebilir. */
export function nearestCity(lat: number, lon: number): string | null {
  const rad = (d: number) => d * Math.PI / 180;
  let best: string | null = null;
  let bestKm = MAX_KM;
  for (const [slug, [cLat, cLon]] of Object.entries(CITY_COORDS)) {
    const h = Math.sin(rad(cLat - lat) / 2) ** 2
      + Math.cos(rad(lat)) * Math.cos(rad(cLat)) * Math.sin(rad(cLon - lon) / 2) ** 2;
    const km = 2 * 6371 * Math.asin(Math.sqrt(h));
    if (km < bestKm) { best = slug; bestKm = km; }
  }
  return best;
}

/** Telefonun harita uygulamasında çevredeki akaryakıt istasyonlarını arar; konum bize gelmez. */
export function stationsUrl(platform: string): string {
  const q = encodeURIComponent('akaryakıt istasyonu');
  return platform === 'ios'
    ? `https://maps.apple.com/?q=${q}`
    : `https://www.google.com/maps/search/?api=1&query=${q}`;
}
