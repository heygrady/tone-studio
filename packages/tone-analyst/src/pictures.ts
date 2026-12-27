import { fileURLToPath } from 'node:url'
import { type Part, STEPS_PER_BAR } from '@heygrady/tone-midi'
import {
  createCanvas,
  GlobalFonts,
  loadImage,
  type SKRSContext2D as Pen,
} from '@napi-rs/canvas'
import { type Listening, noteName, partsWithNotes } from './faults.js'
import { createSpectrum } from './fft.js'
import { loudnessOverTime } from './measure.js'

// The same font on every computer, so that a picture is the same as well.
GlobalFonts.registerFromPath(
  fileURLToPath(
    import.meta
      .resolve('@fontsource-variable/saira/files/saira-latin-wdth-normal.woff2')
  ),
  'Saira'
)

const NIGHT = '#130b24'
const LINE = '#3d3059'
const TEXT = '#ded5f3'
const COLORS: Record<Part, string> = {
  drums: '#f2f2f2',
  bass: '#ff2f92',
  chords: '#8f7bff',
  arp: '#46f2d2',
  lead: '#ffd23f',
  effects: '#ff8a3d',
}

/** Both pictures have the same time scale, so that they can be compared. */
const WIDTH = 1400
const LEFT = 90
const RIGHT = 20
const TOP = 34

function startPicture(height: number) {
  const canvas = createCanvas(WIDTH, height)
  const pen = canvas.getContext('2d')
  pen.fillStyle = NIGHT
  pen.fillRect(0, 0, WIDTH, height)
  pen.font = '16px Saira'
  pen.textBaseline = 'middle'
  return { canvas, pen }
}

function write(
  pen: Pen,
  text: string,
  x: number,
  y: number,
  align: CanvasTextAlign
) {
  pen.fillStyle = TEXT
  pen.textAlign = align
  pen.fillText(text, x, y)
}

function drawLine(pen: Pen, from: [number, number], to: [number, number]) {
  pen.strokeStyle = LINE
  pen.lineWidth = 1
  pen.beginPath()
  pen.moveTo(...from)
  pen.lineTo(...to)
  pen.stroke()
}

/** How much of the end is shown, in seconds after the last bar. */
const END = 1

const secondsShown = ({ tape }: Listening) =>
  Math.min(tape.seconds + END, tape.mix.left.length / tape.sampleRate)

/** Where a second is, from the left. */
function timeScale(piece: Listening) {
  const seconds = secondsShown(piece)
  return (time: number) => LEFT + (time / seconds) * (WIDTH - LEFT - RIGHT)
}

/** A line and a number for every bar, or for every few if there are many. */
function drawBars(pen: Pen, piece: Listening, height: number) {
  const x = timeScale(piece)
  const bar = (STEPS_PER_BAR * 60) / piece.session.tempo / 4
  const bars = Math.round(piece.tape.seconds / bar)
  const every = 2 ** Math.max(0, Math.ceil(Math.log2(bars / 32)))
  for (let i = 0; i <= bars; i += every) {
    drawLine(pen, [x(i * bar), TOP], [x(i * bar), height])
    if (i < bars) write(pen, String(i + 1), x(i * bar) + 4, TOP / 2, 'left')
  }
}

const LOUDNESS = { height: 110, top: 0, bottom: -48 }

/** Every part with its notes over time, and how loud the mix is. */
export function drawScore(piece: Listening): Buffer {
  const { session, tape } = piece
  const gap = 24
  const lanes = partsWithNotes(session).map((part) => {
    let start = 0
    const notes = session.clips
      .filter((clip) => clip.part === part)
      .flatMap((clip) => {
        const from = start
        start += clip.bars * STEPS_PER_BAR
        return clip.notes.map((note) => ({ ...note, step: note.step + from }))
      })
    const heights = notes.map(({ note }) => note)
    const [low, high] = [Math.min(...heights) - 1, Math.max(...heights) + 1]
    return { part, notes, low, high, rows: high - low + 1 }
  })
  const row = Math.max(
    5,
    Math.min(14, 560 / lanes.reduce((sum, { rows }) => sum + rows, 1))
  )
  const lanesHeight = lanes.reduce((sum, { rows }) => sum + rows * row + gap, 0)
  const height = TOP + lanesHeight + LOUDNESS.height + 10
  const { canvas, pen } = startPicture(height)
  const x = timeScale(piece)
  const step = 60 / session.tempo / 4
  drawBars(pen, piece, height)

  let y = TOP
  for (const { part, notes, high, rows } of lanes) {
    const yOf = (note: number) => y + (high - note) * row
    const heights = notes.map(({ note }) => note)
    const [lowest, highest] = [Math.min(...heights), Math.max(...heights)]
    const named = new Set([lowest, highest])
    for (let note = highest; note >= lowest; note--) {
      if (note % 12 !== 0) continue
      const bottom = yOf(note) + row
      drawLine(pen, [LEFT, bottom], [WIDTH - RIGHT, bottom])
      // Where there is room beside the two names that are always there.
      if (Math.min(note - lowest, highest - note) * row > 16) named.add(note)
    }
    write(pen, part, 8, y + 10, 'left')
    for (const note of named) {
      write(pen, noteName(note), LEFT - 8, yOf(note) + row / 2, 'right')
    }
    pen.fillStyle = COLORS[part]
    for (const { step: from, length, note, loudness } of notes) {
      // A quiet note is darker.
      pen.globalAlpha = 0.25 + 0.75 * (loudness / 127)
      const width = x((from + length) * step) - x(from * step)
      pen.fillRect(x(from * step), yOf(note), Math.max(1, width - 1), row - 1)
    }
    pen.globalAlpha = 1
    y += rows * row + gap
  }

  const { top, bottom } = LOUDNESS
  const yOfLoudness = (lufs: number) =>
    y + ((top - Math.max(bottom, lufs)) / (top - bottom)) * LOUDNESS.height
  for (const lufs of [-12, -24, -36]) {
    drawLine(pen, [LEFT, yOfLoudness(lufs)], [WIDTH - RIGHT, yOfLoudness(lufs)])
    write(pen, String(lufs), LEFT - 8, yOfLoudness(lufs), 'right')
  }
  write(pen, 'LUFS', 8, y + 10, 'left')
  pen.strokeStyle = TEXT
  pen.lineWidth = 2
  pen.beginPath()
  for (const [i, lufs] of loudnessOverTime(
    tape.mix,
    tape.sampleRate
  ).entries()) {
    // Each value is for the 0.4 seconds around it.
    const time = i / 10 + 0.2
    if (time < secondsShown(piece)) pen.lineTo(x(time), yOfLoudness(lufs))
  }
  pen.stroke()
  return canvas.toBuffer('image/png')
}

/** From silent to loud: night, violet, pink, yellow, white. */
const HEAT = [
  [19, 11, 36],
  [74, 32, 130],
  [255, 47, 146],
  [255, 210, 63],
  [255, 255, 255],
] as const

function heat(strength: number): [number, number, number] {
  const at = Math.min(0.9999, Math.max(0, strength)) * (HEAT.length - 1)
  const [from, to] = [HEAT[Math.floor(at)], HEAT[Math.floor(at) + 1]]
  if (!from || !to) return [0, 0, 0]
  const mix = (i: 0 | 1 | 2) => from[i] + (to[i] - from[i]) * (at % 1)
  return [mix(0), mix(1), mix(2)]
}

/** The lowest and highest pitch in the picture, in Hz. */
const [LOWEST, HIGHEST] = [30, 16_000]
/** What is black and what is white, in dBFS. It never changes. */
const [QUIET, LOUD] = [-84, -12]
const SPECTRUM_HEIGHT = 480

/** Which pitches of the mix sound when. */
export function drawSpectrum(piece: Listening): Buffer {
  const { tape } = piece
  const size = 4096
  const spectrum = createSpectrum(size)
  const { canvas, pen } = startPicture(TOP + SPECTRUM_HEIGHT + 10)
  const width = WIDTH - LEFT - RIGHT
  const image = pen.createImageData(width, SPECTRUM_HEIGHT)

  for (let column = 0; column < width; column++) {
    const middle = Math.round(
      (column / width) * secondsShown(piece) * tape.sampleRate
    )
    const strengths = spectrum(tape.mix, middle - size / 2)
    for (let line = 0; line < SPECTRUM_HEIGHT; line++) {
      const hz = LOWEST * (HIGHEST / LOWEST) ** (1 - line / SPECTRUM_HEIGHT)
      const at = (hz * size) / tape.sampleRate
      const next = at * (HIGHEST / LOWEST) ** (1 / SPECTRUM_HEIGHT)
      let strongest = 0
      for (let i = Math.floor(at); i <= Math.floor(next); i++) {
        strongest = Math.max(strongest, strengths[i] ?? 0)
      }
      const dB = 20 * Math.log10(strongest + 1e-9)
      const pixel = (line * width + column) * 4
      image.data.set(heat((dB - QUIET) / (LOUD - QUIET)), pixel)
      image.data[pixel + 3] = 255
    }
  }
  pen.putImageData(image, LEFT, TOP)
  pen.globalAlpha = 0.6
  drawBars(pen, piece, TOP + SPECTRUM_HEIGHT)
  pen.globalAlpha = 1
  for (const hz of [50, 100, 200, 500, 1000, 2000, 5000, 10_000]) {
    const y =
      TOP +
      SPECTRUM_HEIGHT * (1 - Math.log(hz / LOWEST) / Math.log(HIGHEST / LOWEST))
    write(pen, `${hz} Hz`, LEFT - 8, y, 'right')
    drawLine(pen, [LEFT - 5, y], [LEFT, y])
  }
  return canvas.toBuffer('image/png')
}

/** The pictures of two versions side by side. */
export async function drawBeforeAfter(
  before: Buffer[],
  now: Buffer[]
): Promise<Buffer> {
  const columns = await Promise.all(
    [before, now].map((pictures) =>
      Promise.all(pictures.map((picture) => loadImage(picture)))
    )
  )
  const scale = 0.55
  const heights = (columns[0] ?? []).map(
    (picture, row) =>
      Math.max(picture.height, columns[1]?.[row]?.height ?? 0) * scale
  )
  const canvas = createCanvas(
    WIDTH * scale * 2 + 10,
    TOP + heights.reduce((sum, height) => sum + height, 0)
  )
  const pen = canvas.getContext('2d')
  pen.fillStyle = NIGHT
  pen.fillRect(0, 0, canvas.width, canvas.height)
  pen.font = '18px Saira'
  pen.textBaseline = 'middle'
  for (const [column, pictures] of columns.entries()) {
    const left = column * (WIDTH * scale + 10)
    write(pen, column === 0 ? 'before' : 'now', left + 8, TOP / 2, 'left')
    let top = TOP
    for (const [row, picture] of pictures.entries()) {
      pen.drawImage(
        picture,
        left,
        top,
        picture.width * scale,
        picture.height * scale
      )
      top += heights[row] ?? 0
    }
  }
  return canvas.toBuffer('image/png')
}
