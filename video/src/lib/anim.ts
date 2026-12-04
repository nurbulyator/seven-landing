export const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;

export const linear = (t: number) => t;
export const easeInCubic = (t: number) => t * t * t;
export const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);
export const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
export const easeOutExpo = (t: number) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t));
export const easeInExpo = (t: number) => (t <= 0 ? 0 : Math.pow(2, 10 * t - 10));
export const easeInOutExpo = (t: number) =>
  t <= 0 ? 0 : t >= 1 ? 1 : t < 0.5 ? Math.pow(2, 20 * t - 10) / 2 : (2 - Math.pow(2, -20 * t + 10)) / 2;
export const easeOutBack = (t: number) => {
  const c1 = 1.4;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
};

/** Прогресс 0..1 на отрезке кадров [a, b] с плавностью. */
export const prog = (f: number, a: number, b: number, ease: (t: number) => number = linear) =>
  ease(clamp01((f - a) / (b - a)));

/** Окно видимости: проявление на [a, a+fin], угасание на [b-fout, b]. */
export const win = (f: number, a: number, b: number, fin = 15, fout = 15) =>
  Math.min(prog(f, a, a + fin, easeOutCubic), 1 - prog(f, b - fout, b, easeInCubic));

/** Кусочная интерполяция по ключам [кадр, значение] с плавностью на каждом отрезке. */
export function keys(f: number, k: readonly (readonly [number, number])[], ease = easeInOutCubic) {
  if (f <= k[0][0]) return k[0][1];
  for (let i = 1; i < k.length; i++) {
    if (f <= k[i][0]) {
      const [fa, va] = k[i - 1];
      const [fb, vb] = k[i];
      return mix(va, vb, ease((f - fa) / (fb - fa)));
    }
  }
  return k[k.length - 1][1];
}

/** Детерминированный ГПСЧ (mulberry32). */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
