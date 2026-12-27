/** How many letters have to change to get from one word to the other. */
function distance(a: string, b: string): number {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    const next = [i]
    for (let j = 1; j <= b.length; j++) {
      const swap = (row[j - 1] ?? 0) + (a[i - 1] === b[j - 1] ? 0 : 1)
      next.push(Math.min(swap, (row[j] ?? 0) + 1, (next[j - 1] ?? 0) + 1))
    }
    row = next
  }
  return row[b.length] ?? 0
}

/** The word that was probably meant, if one is close enough. */
export function nearest(
  word: string,
  words: readonly string[]
): string | undefined {
  let best: string | undefined
  let bestDistance = Math.max(1, Math.floor(word.length / 3)) + 1
  for (const candidate of words) {
    const d = distance(word, candidate)
    if (d < bestDistance && d < candidate.length) {
      best = candidate
      bestDistance = d
    }
  }
  return best
}

/** A list for a message, with the word that was probably meant in front. */
export function choices(word: string, words: readonly string[]): string {
  if (words.length === 0) return 'there are none yet'
  const meant = nearest(word, words)
  const others = words
    .filter((other) => other !== meant)
    .map((other) => `\`${other}\``)
    .join(', ')
  if (meant === undefined) return `one of ${others}`
  return others === ''
    ? `\`${meant}\``
    : `\`${meant}\`. The others are ${others}`
}
