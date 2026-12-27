import { writeFileSync } from 'node:fs'
// The quick script behind the first rough song. It is not part of the studio, and
// goes when `studio render` plays a song sheet. After `yarn build`:
//
//   node scripts/rough-song/rough.mjs 64 1984 all \
//     '{"drums":-9,"bass":-0.5,"chords":-7,"arp":-8,"lead":-6.5}' 1 recordings/rough.wav
//
// The arguments: bars, seed, one part or `all`, the level of each part in dB, the
// level of the master in dB, and the file.
import { registerHooks, createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
registerHooks({
  resolve: (s, c, n) =>
    n(s, { ...c, conditions: ['browser', ...c.conditions] }),
})
const R = fileURLToPath(new URL('../../packages/', import.meta.url))
await import(R + 'tone-analyst/dist/webAudio.js')
const Tone = await import(
  createRequire(R + 'tone-rack/package.json')
    .resolve('tone')
    .replace('build/Tone.js', 'build/esm/index.js')
)
const core = await import(R + 'tone-core/dist/nodes.js').catch(
  () => import(R + 'tone-core/dist/nodes/index.js')
)
const { createSynth, PROFILES } = await import(R + 'tone-rack/dist/index.js')
const { compose, findMoods, countBars } = await import(
  R + 'tone-song/dist/index.js'
)
const { readFolder, LIBRARY_FOLDER } = await import(
  R + 'tone-song/dist/files.js'
)
const { measure, toWav } = await import(R + 'tone-analyst/dist/index.js')
const { KIT } = await import('./drums.mjs')
const { library, sheets, problems } = readFolder(`${LIBRARY_FOLDER}/outrun`)
if (problems) throw problems
const song = sheets[0],
  bars = Number(process.argv[2] ?? countBars(song)),
  step = 60 / song.tempo / 4
const clips = compose(song, library, process.argv[3] ?? song.seed, {
  from: 0,
  to: bars,
})
const env = (attack, decay, sustain, release) => ({
  attack,
  decay,
  sustain,
  release,
})
const PAD = {
  range: [36, 96],
  level: -12,
  oscillator: { type: 'sawtooth', copies: 3, spread: 24 },
  sub: -60,
  glide: 0,
  filter: {
    closed: 900,
    octaves: 1.8,
    resonance: 0.8,
    ...env(0.12, 0.6, 0.6, 0.5),
  },
  loudness: env(0.05, 0.4, 0.8, 0.45),
}
const ARP = {
  range: [36, 108],
  level: -6,
  oscillator: { type: 'square', copies: 2, spread: 10 },
  sub: -60,
  glide: 0.03,
  filter: {
    closed: 500,
    octaves: 2.8,
    resonance: 2,
    ...env(0.002, 0.16, 0.15, 0.12),
  },
  loudness: env(0.002, 0.18, 0.25, 0.1),
}
const LEAD = {
  range: [36, 108],
  level: -5,
  oscillator: { type: 'sawtooth', copies: 3, spread: 18 },
  sub: -18,
  glide: 0.06,
  filter: {
    closed: 900,
    octaves: 2,
    resonance: 1.2,
    ...env(0.01, 0.4, 0.6, 0.25),
  },
  loudness: env(0.012, 0.3, 0.8, 0.22),
}
const LEVEL = {
  drums: -5,
  bass: -5,
  chords: -14,
  arp: -15,
  lead: -9,
  ...JSON.parse(process.argv[5] ?? '{}'),
}
const only =
  process.argv[4] && process.argv[4] !== 'all' ? process.argv[4] : null
const events = new Map()
const at = (t, order, f) => {
  const k = Math.round(t * 1e6) / 1e6
  if (!events.has(k)) events.set(k, [])
  events.get(k).push([order, f])
}
const seconds = bars * 16 * step
const build = async (out) => {
  const ceiling = core.createCeiling(-1).connect(out)
  const glue = new Tone.Compressor({
    threshold: -16,
    ratio: 2,
    attack: 0.03,
    release: 0.2,
  }).connect(ceiling)
  const master = new Tone.Volume(Number(process.argv[6] ?? 0)).connect(glue)
  const reverb = new Tone.Reverb({
    decay: 2.6,
    preDelay: 0.02,
    wet: 1,
  }).connect(master)
  await reverb.ready
  const low = new Tone.Filter({ type: 'highpass', frequency: 250 }).connect(
    reverb
  )
  const delay = new Tone.PingPongDelay({
    delayTime: step * 3,
    feedback: 0.35,
    wet: 1,
  }).connect(master)
  const roomSend = new Tone.Gain(1).connect(low),
    echoSend = new Tone.Gain(1).connect(delay)
  delay.connect(new Tone.Volume(-12).connect(low))
  const duck = (depth) => {
    const g = new Tone.Gain(1).connect(master)
    g.depth = depth
    return g
  }
  const ducks = { bass: duck(0.45), chords: duck(0.4), arp: duck(0.7) }
  const channel = (part, room, echo = -Infinity) => {
    const strip = new Tone.Volume(LEVEL[part])
    if (!only || only === part) strip.connect(ducks[part] ?? master)
    if (!only || only === part) {
      strip.connect(new Tone.Volume(room).connect(roomSend))
      if (echo > -99) strip.connect(new Tone.Volume(echo).connect(echoSend))
    }
    return strip
  }
  const strips = {
    drums: channel('drums', -60),
    bass: channel('bass', -30),
    chords: channel('chords', -7),
    arp: channel('arp', -10, -9),
    lead: channel('lead', -10, -11),
  }
  // drums
  const pans = {
    42: 0.25,
    46: 0.25,
    48: -0.35,
    45: 0,
    41: 0.35,
    49: -0.3,
    51: 0.35,
    70: -0.4,
    54: 0.4,
    56: 0.3,
    37: -0.2,
  }
  const gains = {
    36: -2.5,
    38: -1.5,
    39: -7,
    42: -13,
    46: -14,
    48: -5,
    45: -5,
    41: -5,
    49: -12,
    51: -16,
    70: -18,
    54: -18,
    56: -16,
    37: -12,
  }
  const rooms = { 38: -13, 39: -12, 48: -10, 45: -10, 41: -10, 49: -14 }
  const pads = {}
  for (const [n, data] of Object.entries(KIT)) {
    const p = new Tone.Panner({ pan: pans[n] ?? 0, channelCount: 1 }).connect(
      new Tone.Volume(gains[n]).connect(strips.drums)
    )
    if (rooms[n] !== undefined && (!only || only === 'drums'))
      p.connect(new Tone.Volume(rooms[n] + gains[n]).connect(roomSend))
    pads[n] = { p, buffer: Tone.ToneAudioBuffer.fromArray(data) }
  }
  let openHat
  const hit = (n, loud, t) => {
    const src = new Tone.ToneBufferSource({ url: pads[n].buffer }).connect(
      pads[n].p
    )
    src.start(t, 0, undefined, (loud / 110) ** 1.6)
    if (n === 42 && openHat) {
      openHat.stop(t + 0.01)
      openHat = null
    }
    if (n === 46) openHat = src
    if (n === 36)
      for (const g of Object.values(ducks)) {
        g.gain.cancelAndHoldAtTime(t)
        g.gain.linearRampToValueAtTime(g.depth, t + 0.012)
        g.gain.setTargetAtTime(1, t + 0.05, 0.085)
      }
  }
  // synths
  const chorus = new Tone.Chorus({
    frequency: 0.5,
    delayTime: 5,
    depth: 0.7,
    wet: 0.5,
  })
    .start()
    .connect(strips.chords)
  const bass = createSynth(PROFILES['rolling-saw'])
  bass.output.connect(strips.bass)
  bass.turn('color', 0.35, 0)
  const arp = createSynth(ARP)
  arp.output.connect(strips.arp)
  arp.turn('space', 0.6, 0)
  const lead = createSynth(LEAD)
  lead.output.connect(strips.lead)
  lead.turn('space', 0.4, 0)
  lead.turn('color', 0.25, 0)
  const pad = Array.from({ length: 9 }, () => {
    const s = createSynth(PAD)
    s.output.connect(chorus)
    return { s, free: 0, note: null }
  })
  const mono = { bass, arp, lead }
  for (const clip of clips)
    for (const note of clip.notes) {
      const t0 = note.step * step,
        t1 = (note.step + note.length) * step
      if (
        only &&
        clip.part !== only &&
        !(clip.part === 'drums' && note.note === 36)
      )
        continue
      if (clip.part === 'drums')
        at(t0, 2, (t) => hit(note.note, note.loudness, t))
      else if (clip.part === 'chords')
        at(t0, 1, (t) => {
          const v =
            pad
              .filter((x) => x.free <= t0 + 1e-6)
              .sort((a, b) => a.free - b.free)[0] ??
            pad.sort((a, b) => a.free - b.free)[0]
          v.free = t1
          v.s.play({
            kind: 'on',
            part: 'chords',
            at: t,
            note: note.note,
            loudness: note.loudness,
          })
          v.s.play({
            kind: 'off',
            part: 'chords',
            at: t + t1 - t0,
            note: note.note,
          })
        })
      else {
        at(t0, 1, (t) =>
          mono[clip.part].play({
            kind: 'on',
            part: clip.part,
            at: t,
            note: note.note,
            loudness: note.loudness,
          })
        )
        at(t1, 0, (t) =>
          mono[clip.part].play({
            kind: 'off',
            part: clip.part,
            at: t,
            note: note.note,
          })
        )
      }
    }
  // moods, once a beat
  for (let bar = 0; bar < bars; bar += 0.25)
    at(bar * 16 * step, 3, () => {
      const { brightness, space } = findMoods(song, bar),
        over = bar === 0 ? 0 : step * 4
      bass.turn('tone', 0.35 + 0.3 * brightness, over || 0.01)
      arp.turn('tone', 0.3 + 0.4 * brightness, over || 0.01)
      lead.turn('tone', 0.35 + 0.3 * brightness, over || 0.01)
      for (const v of pad)
        v.s.turn('tone', 0.25 + 0.5 * brightness, over || 0.01)
      roomSend.gain.rampTo(Tone.dbToGain(-6 + 10 * space), over || 0.01)
      echoSend.gain.rampTo(Tone.dbToGain(-8 + 12 * space), over || 0.01)
    })
  const { transport } = Tone.getContext()
  for (const [t, list] of events) {
    list.sort((a, b) => a[0] - b[0])
    transport.schedule((time) => {
      for (const [, f] of list) f(time)
    }, t)
  }
}
const t = performance.now()
const [left, right] = await core.renderChannels(seconds + 4, build, {
  channels: 2,
})
const sound = { left, right }
console.log(
  only ?? 'all',
  'bars',
  bars,
  'took',
  Math.round((performance.now() - t) / 1000),
  's',
  JSON.stringify(measure(sound, 44100))
)
if (process.argv[7]) writeFileSync(process.argv[7], toWav(sound, 44100))
process.exit(0)
