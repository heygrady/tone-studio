export const RATE = 44100
let seed = 7
const rnd = () => {
  seed = (seed * 1664525 + 1013904223) >>> 0
  return seed / 2 ** 31 - 1
}
const make = (sec, f) => {
  const n = Math.ceil(sec * RATE),
    out = new Float32Array(n)
  for (let i = 0; i < n; i++) out[i] = f(i / RATE, i)
  const fade = 0.004 * RATE
  for (let i = 0; i < fade; i++) out[n - 1 - i] *= i / fade
  return out
}
const norm = (x, peak = 0.9) => {
  let m = 0
  for (const v of x) m = Math.max(m, Math.abs(v))
  return x.map((v) => (v * peak) / m)
}
// State variable filter
const svf = (type, hz, q = 0.7) => {
  let a = 0,
    b = 0
  const g = Math.tan((Math.PI * hz) / RATE),
    k = 1 / q,
    a1 = 1 / (1 + g * (g + k))
  return (x) => {
    const v3 = x - b,
      v1 = a1 * (a + g * v3),
      v2 = b + g * v1
    a = 2 * v1 - a
    b = 2 * v2 - b
    return type === 'low' ? v2 : type === 'band' ? v1 * k : x - k * v1 - v2
  }
}
const sweep = (from, to, time) => {
  let p = 0
  return (t) => {
    p += (to + (from - to) * Math.exp(-t / time)) / RATE
    return Math.sin(2 * Math.PI * p)
  }
}
const metal = (base) => {
  const f = [1, 1.483, 1.932, 2.546, 2.63, 3.897].map((r) => r * base)
  const ph = f.map(() => Math.abs(rnd()))
  return () => {
    let s = 0
    f.forEach((hz, i) => {
      ph[i] = (ph[i] + hz / RATE) % 1
      s += ph[i] < 0.5 ? 1 : -1
    })
    return s / 6
  }
}
export const KIT = {}
{
  const body = sweep(210, 47, 0.028),
    lp = svf('low', 3500)
  KIT[36] = norm(
    make(
      0.42,
      (t) =>
        Math.tanh(
          1.7 * body(t) * Math.min(1, t / 0.001) * Math.exp(-t / 0.13)
        ) +
        lp(rnd()) * 0.5 * Math.exp(-t / 0.004)
    )
  )
}
{
  const a = sweep(260, 185, 0.02),
    b = sweep(400, 330, 0.02),
    bp = svf('band', 2300, 0.5),
    hp = svf('high', 900)
  KIT[38] = norm(
    make(0.34, (t) => {
      const n = rnd()
      const gate =
        t < 0.2
          ? Math.exp(-t / 0.35)
          : Math.exp(-0.2 / 0.35) * Math.exp(-(t - 0.2) / 0.02)
      return Math.tanh(
        1.4 *
          (0.9 * a(t) * Math.exp(-t / 0.07) +
            0.4 * b(t) * Math.exp(-t / 0.05) +
            hp(n) * 0.75 * Math.exp(-t / 0.06) +
            bp(n) * 0.8 * gate)
      )
    })
  )
}
{
  const bp = svf('band', 1300, 1.2)
  KIT[39] = norm(
    make(0.25, (t) => {
      const burst =
        [0, 0.011, 0.022].reduce(
          (s, d) => s + (t >= d ? Math.exp(-(t - d) / 0.004) : 0),
          0
        ) + (t > 0.03 ? Math.exp(-(t - 0.03) / 0.06) : 0)
      return bp(rnd()) * burst
    })
  )
}
{
  const a = sweep(900, 820, 0.01),
    hp = svf('high', 500)
  KIT[37] = norm(
    make(0.06, (t) => hp(a(t) + rnd() * 0.3) * Math.exp(-t / 0.012))
  )
}
const hat = (sec, d) => {
  const m = metal(540),
    h1 = svf('high', 7000),
    h2 = svf('high', 7000)
  return norm(
    make(
      sec,
      (t) =>
        h2(h1(m() + rnd() * 0.5)) * Math.min(1, t / 0.0005) * Math.exp(-t / d)
    ),
    0.8
  )
}
KIT[42] = hat(0.09, 0.018)
KIT[46] = hat(0.42, 0.12)
const tom = (hz) => {
  const s = sweep(hz * 1.9, hz, 0.05),
    bp = svf('band', hz * 5, 0.6)
  return norm(
    make(
      0.5,
      (t) =>
        Math.tanh(1.5 * s(t) * Math.exp(-t / 0.16)) +
        bp(rnd()) *
          0.5 *
          (t < 0.24 ? 0.7 : 0.7 * Math.exp(-(t - 0.24) / 0.03)) *
          Math.exp(-t / 0.3)
    )
  )
}
KIT[48] = tom(165)
KIT[45] = tom(120)
KIT[41] = tom(85)
const cym = (sec, d, hz, noise) => {
  const m = metal(hz),
    h1 = svf('high', 4200),
    h2 = svf('high', 4200)
  return norm(
    make(
      sec,
      (t) =>
        h2(h1(m() * 0.6 + rnd() * noise)) *
        (0.6 * Math.exp(-t / d) + 0.4 * Math.exp(-t / (d / 6))) *
        Math.min(1, t / 0.001)
    ),
    0.8
  )
}
KIT[49] = cym(2.4, 0.6, 430, 1.1)
KIT[51] = cym(1.2, 0.35, 620, 0.2)
{
  const hp = svf('high', 6000)
  KIT[70] = norm(
    make(0.1, (t) => hp(rnd()) * Math.min(1, t / 0.02) * Math.exp(-t / 0.03)),
    0.7
  )
}
{
  const m = metal(1900),
    hp = svf('high', 6000)
  KIT[54] = norm(
    make(0.2, (t) => hp(m() + rnd() * 0.3) * Math.exp(-t / 0.05)),
    0.7
  )
}
{
  let p = 0
  const bp = svf('band', 900, 1)
  KIT[56] = norm(
    make(0.3, (t) => {
      p += 1 / RATE
      return (
        bp(
          Math.sign(Math.sin(2 * Math.PI * 560 * p)) +
            Math.sign(Math.sin(2 * Math.PI * 845 * p))
        ) * Math.exp(-t / 0.07)
      )
    })
  )
}
