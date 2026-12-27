import { type Accessor, createSignal, onSettled } from 'solid-js'

/**
 * The note of the A key. Z and X move it an octave down and up, as far as the
 * instrument can play.
 */
export function useOctave(
  range: Accessor<readonly [low: number, high: number]>
): Accessor<number> {
  const [octave, setOctave] = createSignal(1)
  const octaves = () => Math.floor((range()[1] - range()[0]) / 12)

  onSettled(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return
      const change = { KeyZ: -1, KeyX: 1 }[event.code] ?? 0
      setOctave((now) => Math.min(octaves() - 1, Math.max(0, now + change)))
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  })
  return () => range()[0] + octave() * 12
}
