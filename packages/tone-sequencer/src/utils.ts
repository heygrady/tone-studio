export interface WindowMeta {
  windowKey: string
  clipId: string
  barStart: number
  barEnd: number
}

/** Build a window key from its components */
export function createWindowKey(
  clipId: string,
  barStart: number,
  barEnd: number
): string {
  return `${clipId}:${barStart}:${barEnd}`
}

/** Parse a window key into its components */
export function parseWindowKey(key: string): WindowMeta {
  const lastColon = key.lastIndexOf(':')
  const secondLastColon = key.lastIndexOf(':', lastColon - 1)
  return {
    windowKey: key,
    clipId: key.substring(0, secondLastColon),
    barStart: Number(key.substring(secondLastColon + 1, lastColon)),
    barEnd: Number(key.substring(lastColon + 1)),
  }
}
