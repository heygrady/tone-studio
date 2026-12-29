const EPSILON = 1e-9

/**
 * Classic Dan Dugan constant-sum melodic gain sharing:
 * given non-negative linear stem levels (and optional priority weights),
 * returns per-stem linear gains in `[0, 1]` whose weighted shares sum to `1.0`.
 *
 * When a lead stem rises, competing chords/arp stems yield proportionally so
 * total combined bus power stays rock-solid without abrupt bar-level steps.
 */
export function computeDuganGains(
  levelsLinear: readonly number[],
  priorities?: readonly number[]
): number[] {
  const count = levelsLinear.length
  if (count === 0) return []

  const weighted: number[] = []
  let total = 0
  for (let i = 0; i < count; i++) {
    const raw = levelsLinear[i] ?? 0
    const level = Number.isFinite(raw) && raw > 0 ? raw : 0
    const rawW = priorities?.[i] ?? 1
    const weight = Number.isFinite(rawW) && rawW > 0 ? rawW : 1
    const wLevel = level * weight
    weighted.push(wLevel)
    total += wLevel
  }

  if (total <= EPSILON) {
    return Array.from({ length: count }, () => 1)
  }

  return weighted.map((w) => w / total)
}
