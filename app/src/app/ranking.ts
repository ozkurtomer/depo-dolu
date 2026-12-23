import type { FuelKey, LatestFile } from './models';
import { fold, trCompare } from './format';

export interface RankedCity { slug: string; name: string; price: number; rank: number; }

/** İller fiyata göre; aynı fiyatlılar aynı sırayı alır. Arama sırayı değiştirmez, yalnızca listeyi süzer. */
export function rankCities(prices: LatestFile['prices'], fuel: FuelKey, expensiveFirst = false, query = ''): RankedCity[] {
  const all = Object.entries(prices)
    .flatMap(([slug, c]) => (c[fuel] == null ? [] : [{ slug, name: c.name, price: c[fuel]!, rank: 0 }]))
    .sort((a, b) => a.price - b.price || trCompare(a.name, b.name));
  all.forEach((c, i) => (c.rank = i > 0 && c.price === all[i - 1].price ? all[i - 1].rank : i + 1));
  if (expensiveFirst) all.sort((a, b) => b.price - a.price || trCompare(a.name, b.name));
  const q = fold(query.trim());
  return q ? all.filter(c => fold(c.name).includes(q)) : all;
}
