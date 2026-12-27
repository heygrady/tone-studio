/** Calls something before every frame, with the seconds since the last one. */
export function eachFrame(draw: (seconds: number) => void): () => void {
  let last = performance.now()
  const next = (now: number) => {
    frame = requestAnimationFrame(next)
    draw((now - last) / 1000)
    last = now
  }
  let frame = requestAnimationFrame(next)
  return () => cancelAnimationFrame(frame)
}
