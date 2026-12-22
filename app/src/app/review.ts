export interface ReviewState {
  opens: number;
  firstAt: number;
  asked: boolean;
}

const MIN_OPENS = 5;
const MIN_AGE_MS = 3 * 24 * 60 * 60 * 1000;

/** Bir açılışı kaydeder; puan istemenin zamanı geldiyse `ask` doğru döner (ömür boyu bir kez). */
export function recordOpen(state: ReviewState | null, now: number): { state: ReviewState; ask: boolean } {
  const prev = state ?? { opens: 0, firstAt: now, asked: false };
  const opens = prev.opens + 1;
  const ask = !prev.asked && opens >= MIN_OPENS && now - prev.firstAt >= MIN_AGE_MS;
  return { state: { ...prev, opens, asked: prev.asked || ask }, ask };
}
