import { useStartAudio } from '@heygrady/solid-tone/components'
import type { Rig } from '@heygrady/tone-session'
import { grid, nightdrive, outrun } from '@heygrady/tone-session/rigs'
import {
  Soundtrack,
  type SoundtrackStatus,
} from '@heygrady/tone-session/soundtrack'
import {
  assembleSongWithMotifs,
  FORM_NAMES,
  type FormName,
  type Library,
  type Mood,
  MOODS,
  type Moods,
  type SongSheet,
  STYLE_NAMES,
  type StyleName,
} from '@heygrady/tone-song'
import { library, sheets } from '@heygrady/tone-song/outrun'
import type { JSX } from '@solidjs/web'
import { createMemo, createSignal, For, onSettled, Show } from 'solid-js'

type RigId = 'nightdrive' | 'grid' | 'outrun'
type SwitchMode = 'phrase' | 'instant'
type Verdict = 'star' | 'up' | 'down'

const MUSIC_TAGS = [
  'nightdrive',
  'great-hook',
  'great-groove',
  'lush-mix',
  'repetitive',
  'too-bright',
  'too-dark',
  'too-busy',
  'weak-drop',
] as const

interface PlacePreset {
  label: string
  sheet: string
  style: StyleName
  rig: RigId
  moods: Partial<Moods>
}

const PRESETS: readonly PlacePreset[] = [
  {
    label: 'Night Drive',
    sheet: 'nightdrive-1',
    style: 'nightdrive',
    rig: 'nightdrive',
    moods: { energy: 0.65, brightness: 0.55, space: 0.72 },
  },
  {
    label: 'Midnight',
    sheet: 'midnight-1',
    style: 'nightdrive',
    rig: 'nightdrive',
    moods: { energy: 0.52, brightness: 0.45, space: 0.78 },
  },
  {
    label: 'Neon Rain',
    sheet: 'neon-rain-1',
    style: 'nightdrive',
    rig: 'nightdrive',
    moods: { energy: 0.58, brightness: 0.48, space: 0.78 },
  },
  {
    label: 'Starway',
    sheet: 'starway-1',
    style: 'nightdrive',
    rig: 'nightdrive',
    moods: { energy: 0.72, brightness: 0.62, space: 0.68 },
  },
  {
    label: 'Title Menu',
    sheet: 'drift-1',
    style: 'ambient',
    rig: 'grid',
    moods: { energy: 0.2, brightness: 0.35, space: 0.8 },
  },
  {
    label: 'Solar Map',
    sheet: 'orbit-1',
    style: 'starlight',
    rig: 'grid',
    moods: { energy: 0.4, brightness: 0.65, space: 0.7 },
  },
  {
    label: 'Ultima / Deep',
    sheet: 'abyss-1',
    style: 'grid',
    rig: 'grid',
    moods: { energy: 0.35, brightness: 0.3, space: 0.85 },
  },
  {
    label: 'Pale / Haze',
    sheet: 'mist-1',
    style: 'dreamwave',
    rig: 'grid',
    moods: { energy: 0.4, brightness: 0.5, space: 0.75 },
  },
  {
    label: 'Home / Rust',
    sheet: 'circuit-1',
    style: 'grid',
    rig: 'grid',
    moods: { energy: 0.55, brightness: 0.55, space: 0.5 },
  },
  {
    label: 'Cinder / Halo',
    sheet: 'crown-1',
    style: 'starlight',
    rig: 'grid',
    moods: { energy: 0.7, brightness: 0.8, space: 0.55 },
  },
  {
    label: 'Magnus',
    sheet: 'pulse-song-1',
    style: 'outrun',
    rig: 'outrun',
    moods: { energy: 0.75, brightness: 0.65, space: 0.45 },
  },
  {
    label: 'Brim / Combat',
    sheet: 'forge-1',
    style: 'darksynth',
    rig: 'outrun',
    moods: { energy: 0.92, brightness: 0.75, space: 0.35 },
  },
]

const TEMPO_GLIDE_OPTIONS = [0, 2, 4, 8] as const

const FORM_LABELS: Readonly<Record<FormName, string>> = {
  progressive: 'Progressive',
  'verse-chorus': 'Verse-Chorus',
  'ambient-drift': 'Ambient-Drift',
  'driving-opener': 'Driving-Opener',
}

const STEM_PARTS = ['drums', 'bass', 'chords', 'arp', 'lead'] as const
type StemPart = (typeof STEM_PARTS)[number]

const RIG_OPTIONS: ReadonlyArray<{ id: RigId; label: string; detail: string }> =
  [
    {
      id: 'nightdrive',
      label: 'nightdrive',
      detail: 'gated snare, FM bass & nocturnal hall',
    },
    { id: 'grid', label: 'grid', detail: 'cinematic sub, strings & brass' },
    { id: 'outrun', label: 'outrun', detail: 'classic 80s synthwave' },
  ]

const findSheet = (name: string): SongSheet | undefined =>
  sheets.find((item) => item.name === name) ?? sheets[0]

/** Dedicated audition console for live endless `<Soundtrack>` music. */
export function SoundtrackPlayer(): JSX.Element {
  const startAudio = useStartAudio()
  const [playing, setPlaying] = createSignal(false)
  const [seed, setSeed] = createSignal(42)
  const [volume, setVolume] = createSignal(0)
  const [tempoBars, setTempoBars] = createSignal<number>(4)
  const [switchMode, setSwitchMode] = createSignal<SwitchMode>('phrase')
  const [timbreDna, setTimbreDna] = createSignal(true)
  const [form, setForm] = createSignal<FormName | undefined>(undefined)
  const [mountId, setMountId] = createSignal(1)
  const [sheetName, setSheetName] = createSignal<string>('nightdrive-1')
  const [generated, setGenerated] = createSignal<
    { sheet: SongSheet; library: Library } | undefined
  >(undefined)
  const [style, setStyle] = createSignal<StyleName>('nightdrive')
  const [rigId, setRigId] = createSignal<RigId>('nightdrive')
  const [activePreset, setActivePreset] = createSignal<string>('Night Drive')
  const [moodOverrides, setMoodOverrides] = createSignal<Partial<Moods>>({})
  const [muted, setMuted] = createSignal<ReadonlySet<StemPart>>(new Set())
  const [soloed, setSoloed] = createSignal<ReadonlySet<StemPart>>(new Set())
  const [status, setStatus] = createSignal<SoundtrackStatus>({
    bar: 0,
    activeSheet: 'nightdrive-1',
  })

  // Review & label mining state
  const [selectedTags, setSelectedTags] = createSignal<ReadonlySet<string>>(
    new Set()
  )
  const [note, setNote] = createSignal('')
  const [labelCount, setLabelCount] = createSignal(0)
  const [toast, setToast] = createSignal<string | undefined>(undefined)

  const activeSheet = createMemo(
    () => generated()?.sheet ?? findSheet(sheetName())
  )
  const activeLibrary = createMemo(() => generated()?.library ?? library)
  const activeStyle = createMemo<StyleName | undefined>(() =>
    generated() !== undefined ? undefined : style()
  )
  const activeSheets = createMemo(() => {
    const current = activeSheet()
    return current === undefined ? [] : [current]
  })
  const baseRig = createMemo(() => {
    const id = rigId()
    if (id === 'outrun') return outrun
    if (id === 'nightdrive') return nightdrive
    return grid
  })
  const activeRig = createMemo<Rig>(() => {
    const rig = baseRig()
    const m = muted()
    const s = soloed()
    if (m.size === 0 && s.size === 0) return rig
    const hasSolo = s.size > 0
    const isMuted = (part: StemPart) => (hasSolo ? !s.has(part) : m.has(part))
    const apply = <T extends { channel: { mute: boolean } }>(
      part: StemPart,
      own: T | undefined
    ): T | undefined =>
      own === undefined
        ? undefined
        : { ...own, channel: { ...own.channel, mute: isMuted(part) } }
    return {
      ...rig,
      parts: {
        ...rig.parts,
        drums: apply('drums', rig.parts.drums),
        bass: apply('bass', rig.parts.bass),
        chords: apply('chords', rig.parts.chords),
        arp: apply('arp', rig.parts.arp),
        lead: apply('lead', rig.parts.lead),
      },
    }
  })
  const activeMoods = createMemo(() => {
    const overrides = moodOverrides()
    return Object.keys(overrides).length === 0 ? undefined : overrides
  })

  const maybeInstantReset = () => {
    if (switchMode() !== 'instant') return
    setMountId((n) => n + 1)
    setStatus({ bar: 0, activeSheet: sheetName() })
  }

  const togglePlay = () => {
    void startAudio()
    setPlaying((on) => !on)
  }

  const nextSeed = () => {
    setSeed((current) => ((current * 1664525 + 1013904223) >>> 0) % 100_000)
    maybeInstantReset()
  }

  const generateNewSong = () => {
    void startAudio()
    const freshSeed =
      ((seed() * 1664525 + 1013904223 + Date.now()) >>> 0) % 100_000
    const selectedForm = form()
    const assembled = assembleSongWithMotifs(
      library,
      {
        style: style(),
        ...(selectedForm !== undefined && { form: selectedForm }),
        name: `gen-${freshSeed}`,
      },
      freshSeed
    )
    setSeed(freshSeed)
    setActivePreset('')
    setGenerated(assembled)
    setSheetName(assembled.sheet.name)
    setMountId((n) => n + 1)
    setStatus({ bar: 0, activeSheet: assembled.sheet.name })
    if (!playing()) setPlaying(true)
  }

  const pickForm = (nextForm: FormName | undefined) => {
    setForm(nextForm)
    if (generated() !== undefined) {
      void startAudio()
      const assembled = assembleSongWithMotifs(
        library,
        {
          style: style(),
          ...(nextForm !== undefined && { form: nextForm }),
          name: `gen-${seed()}`,
        },
        seed()
      )
      setGenerated(assembled)
      setSheetName(assembled.sheet.name)
      setMountId((n) => n + 1)
      setStatus({ bar: 0, activeSheet: assembled.sheet.name })
    }
  }

  const applyPreset = (preset: PlacePreset) => {
    void startAudio()
    const wasGenerated = generated() !== undefined
    setGenerated(undefined)
    setActivePreset(preset.label)
    setSheetName(preset.sheet)
    setStyle(preset.style)
    setRigId(preset.rig)
    setMoodOverrides({ ...preset.moods })
    if (wasGenerated) {
      setMountId((n) => n + 1)
      setStatus({ bar: 0, activeSheet: preset.sheet })
    } else {
      maybeInstantReset()
    }
  }

  const pickSheet = (name: string) => {
    void startAudio()
    const wasGenerated = generated() !== undefined
    setGenerated(undefined)
    setActivePreset('')
    setSheetName(name)
    if (wasGenerated) {
      setMountId((n) => n + 1)
      setStatus({ bar: 0, activeSheet: name })
    } else {
      maybeInstantReset()
    }
  }

  const pickStyle = (name: StyleName) => {
    void startAudio()
    setActivePreset('')
    setStyle(name)
    if (generated() !== undefined) {
      const selectedForm = form()
      const assembled = assembleSongWithMotifs(
        library,
        {
          style: name,
          ...(selectedForm !== undefined && { form: selectedForm }),
          name: `gen-${seed()}`,
        },
        seed()
      )
      setGenerated(assembled)
      setSheetName(assembled.sheet.name)
      setMountId((n) => n + 1)
      setStatus({ bar: 0, activeSheet: assembled.sheet.name })
      return
    }
    maybeInstantReset()
  }

  const setMood = (mood: Mood, value: number) => {
    setActivePreset('')
    setMoodOverrides((prev) => ({ ...prev, [mood]: value }))
  }

  const resetMoods = () => {
    setActivePreset('')
    setMoodOverrides({})
  }

  const toggleMute = (part: StemPart) => {
    setMuted((prev) => {
      const next = new Set(prev)
      if (next.has(part)) next.delete(part)
      else next.add(part)
      return next
    })
  }

  const toggleSolo = (part: StemPart) => {
    setSoloed((prev) => {
      const next = new Set(prev)
      if (next.has(part)) next.delete(part)
      else next.add(part)
      return next
    })
  }

  const clearStems = () => {
    setMuted(new Set<StemPart>())
    setSoloed(new Set<StemPart>())
  }

  const toggleTag = (tag: string) => {
    setSelectedTags((prev) => {
      const next = new Set(prev)
      if (next.has(tag)) next.delete(tag)
      else next.add(tag)
      return next
    })
  }

  let toastTimer: ReturnType<typeof setTimeout> | undefined
  const flashToast = (message: string) => {
    if (toastTimer !== undefined) clearTimeout(toastTimer)
    setToast(message)
    toastTimer = setTimeout(() => setToast(undefined), 2800)
  }

  const saveLabel = async (verdict: Verdict) => {
    const trimmedNote = note().trim()
    const payload = {
      id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      at: new Date().toISOString(),
      reviewer: 'human' as const,
      verdict,
      tags: [...selectedTags()],
      sheet: sheetName(),
      style: style(),
      rig: rigId(),
      seed: seed(),
      bar: status().bar,
      moods: moodOverrides(),
      ...(trimmedNote.length > 0 && { note: trimmedNote }),
    }
    try {
      const response = await fetch('/api/labels', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      if (!response.ok) throw new Error(`HTTP ${response.status}`)
      const data = (await response.json()) as { count?: number }
      setLabelCount(data.count ?? labelCount() + 1)
      setNote('')
      setSelectedTags(new Set<string>())
      const badge =
        verdict === 'star' ? '★ Hit' : verdict === 'up' ? '👍 Good' : '👎 Skip'
      flashToast(`Saved ${badge} · ${payload.sheet} (${payload.style})`)
    } catch {
      flashToast('Could not reach /api/labels (run via studio dev server)')
    }
  }

  onSettled(() => {
    void fetch('/api/labels')
      .then((res) => (res.ok ? res.json() : undefined))
      .then((data: { labels?: unknown[] } | undefined) => {
        if (Array.isArray(data?.labels)) setLabelCount(data.labels.length)
      })
      .catch(() => {})

    const ask = () => void startAudio()
    const onKeyDown = (event: KeyboardEvent) => {
      ask()
      if (event.code !== 'Space' || event.repeat) return
      const target = event.target
      if (
        target instanceof HTMLInputElement ||
        target instanceof HTMLButtonElement
      ) {
        return
      }
      event.preventDefault()
      setPlaying((on) => !on)
    }
    window.addEventListener('pointerdown', ask)
    window.addEventListener('keydown', onKeyDown)
    return () => {
      if (toastTimer !== undefined) clearTimeout(toastTimer)
      window.removeEventListener('pointerdown', ask)
      window.removeEventListener('keydown', onKeyDown)
    }
  })

  return (
    <main class="audition">
      <For each={[mountId()]}>
        {() => (
          <Soundtrack
            rig={activeRig()}
            sheets={activeSheets()}
            targetSheet={activeSheet()}
            style={activeStyle()}
            tempoBars={tempoBars()}
            library={activeLibrary()}
            seed={seed()}
            playing={playing()}
            volume={volume()}
            moods={activeMoods()}
            humanize={{ timing: 0.025, velocity: 0.06 }}
            effects={true}
            breathe={true}
            interlock={true}
            timbreDna={timbreDna()}
            fade={switchMode() === 'instant' ? 0.08 : 0.25}
            onStatus={setStatus}
          />
        )}
      </For>

      <header class="transport">
        <button
          type="button"
          class="play"
          aria-label={playing() ? 'Pause' : 'Play'}
          onClick={togglePlay}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path
              d={playing() ? 'M8 6v12M16 6v12' : 'M9 6l9 6-9 6z'}
              stroke-width={playing() ? 2 : 1}
            />
          </svg>
        </button>

        <div class="transport-title">
          <h1>soundtrack</h1>
          <p class="transport-meta">
            {activeSheet()?.name ?? 'none'} · {activeSheet()?.key ?? ''} ·{' '}
            {activeSheet()?.tempo ?? 0} BPM · {style()} · {rigId()} · Bar{' '}
            {status().bar + 1}
          </p>
          <Show when={status().pendingSheet}>
            {(pending) => (
              <p class="transport-pending">
                Switching to {pending()} at bar {(status().switchBar ?? 0) + 1}…
              </p>
            )}
          </Show>
        </div>

        <div class="transport-controls">
          <button type="button" class="pill active" onClick={generateNewSong}>
            Generate Song
          </button>

          <div class="glide-control">
            <span>Form</span>
            <div class="pill-row wrap">
              <button
                type="button"
                class={{ pill: true, active: form() === undefined }}
                onClick={() => pickForm(undefined)}
              >
                Auto
              </button>
              <For each={FORM_NAMES}>
                {(name) => (
                  <button
                    type="button"
                    class={{ pill: true, active: form() === name }}
                    onClick={() => pickForm(name)}
                  >
                    {FORM_LABELS[name]}
                  </button>
                )}
              </For>
            </div>
          </div>

          <button type="button" class="pill" onClick={nextSeed}>
            Seed <strong>#{seed()}</strong>
          </button>

          <label class="range-control">
            <span>
              Volume{' '}
              <strong>{volume() > 0 ? `+${volume()}` : volume()} dB</strong>
            </span>
            <input
              type="range"
              min={-24}
              max={2}
              step={1}
              value={volume()}
              onInput={(event) => setVolume(Number(event.currentTarget.value))}
            />
          </label>

          <div class="glide-control">
            <span>Switch</span>
            <div class="pill-row">
              <button
                type="button"
                class={{ pill: true, active: switchMode() === 'phrase' }}
                onClick={() => setSwitchMode('phrase')}
              >
                Phrase
              </button>
              <button
                type="button"
                class={{ pill: true, active: switchMode() === 'instant' }}
                onClick={() => setSwitchMode('instant')}
              >
                Instant
              </button>
            </div>
          </div>

          <div class="glide-control">
            <span>Timbral DNA</span>
            <div class="pill-row">
              <button
                type="button"
                class={{ pill: true, active: timbreDna() }}
                onClick={() => setTimbreDna(true)}
              >
                On
              </button>
              <button
                type="button"
                class={{ pill: true, active: !timbreDna() }}
                onClick={() => setTimbreDna(false)}
              >
                Off
              </button>
            </div>
          </div>

          <div class="glide-control">
            <span>Tempo Glide</span>
            <div class="pill-row">
              <For each={TEMPO_GLIDE_OPTIONS}>
                {(bars) => (
                  <button
                    type="button"
                    class={{ pill: true, active: tempoBars() === bars }}
                    onClick={() => setTempoBars(bars)}
                  >
                    {bars}b
                  </button>
                )}
              </For>
            </div>
          </div>
        </div>
      </header>

      <section class="audition-section">
        <h2>Places</h2>
        <div class="preset-grid">
          <For each={PRESETS}>
            {(preset) => (
              <button
                type="button"
                class={{
                  card: true,
                  active: activePreset() === preset.label,
                }}
                onClick={() => applyPreset(preset)}
              >
                <span class="card-title">{preset.label}</span>
                <span class="card-sub">
                  {preset.sheet} · {preset.style} · {preset.rig}
                </span>
              </button>
            )}
          </For>
        </div>
      </section>

      <div class="audition-columns">
        <section class="audition-section">
          <h2>Sheets ({sheets.length})</h2>
          <div class="sheet-grid">
            <For each={sheets}>
              {(item) => (
                <button
                  type="button"
                  class={{
                    card: true,
                    active: sheetName() === item.name,
                  }}
                  onClick={() => pickSheet(item.name)}
                >
                  <span class="card-title">{item.name}</span>
                  <span class="card-sub">
                    {item.key} · {item.tempo} BPM
                  </span>
                </button>
              )}
            </For>
          </div>
        </section>

        <div class="audition-side">
          <section class="audition-section">
            <h2>Style</h2>
            <div class="pill-row wrap">
              <For each={STYLE_NAMES}>
                {(name) => (
                  <button
                    type="button"
                    class={{ pill: true, active: style() === name }}
                    onClick={() => pickStyle(name)}
                  >
                    {name}
                  </button>
                )}
              </For>
            </div>
          </section>

          <section class="audition-section">
            <h2>Rig</h2>
            <div class="rig-grid">
              <For each={RIG_OPTIONS}>
                {(option) => (
                  <button
                    type="button"
                    class={{ card: true, active: rigId() === option.id }}
                    onClick={() => {
                      void startAudio()
                      setActivePreset('')
                      setRigId(option.id)
                    }}
                  >
                    <span class="card-title">{option.label}</span>
                    <span class="card-sub">{option.detail}</span>
                  </button>
                )}
              </For>
            </div>
          </section>

          <section class="audition-section">
            <div class="section-header">
              <h2>Stems</h2>
              <button type="button" class="pill" onClick={clearStems}>
                All On
              </button>
            </div>
            <div class="stem-list">
              <For each={STEM_PARTS}>
                {(part) => (
                  <div class="stem-row">
                    <span class="stem-name">{part}</span>
                    <div class="pill-row">
                      <button
                        type="button"
                        class={{
                          pill: true,
                          compact: true,
                          muted: muted().has(part),
                        }}
                        aria-label={`Mute ${part}`}
                        onClick={() => toggleMute(part)}
                      >
                        M
                      </button>
                      <button
                        type="button"
                        class={{
                          pill: true,
                          compact: true,
                          active: soloed().has(part),
                        }}
                        aria-label={`Solo ${part}`}
                        onClick={() => toggleSolo(part)}
                      >
                        S
                      </button>
                    </div>
                  </div>
                )}
              </For>
            </div>
          </section>

          <section class="audition-section">
            <div class="section-header">
              <h2>Moods</h2>
              <button type="button" class="pill" onClick={resetMoods}>
                Reset to Sheet
              </button>
            </div>
            <div class="mood-list">
              <For each={MOODS}>
                {(mood) => {
                  const value = createMemo(() => moodOverrides()[mood])
                  return (
                    <label class="mood-row">
                      <span class="mood-name">{mood}</span>
                      <input
                        type="range"
                        min={0}
                        max={1}
                        step={0.01}
                        value={value() ?? 0.5}
                        onInput={(event) =>
                          setMood(mood, Number(event.currentTarget.value))
                        }
                      />
                      <span
                        class={{
                          'mood-val': true,
                          overridden: value() !== undefined,
                        }}
                      >
                        {value() !== undefined ? value()?.toFixed(2) : 'sheet'}
                      </span>
                    </label>
                  )
                }}
              </For>
            </div>
          </section>
        </div>
      </div>

      <section class="review-bar">
        <div class="section-header">
          <h2>Review &amp; Label</h2>
          <span class="review-count">
            {labelCount()} {labelCount() === 1 ? 'label' : 'labels'} saved
          </span>
        </div>

        <div class="pill-row wrap">
          <For each={MUSIC_TAGS}>
            {(tag) => (
              <button
                type="button"
                class={{ pill: true, active: selectedTags().has(tag) }}
                onClick={() => toggleTag(tag)}
              >
                {tag}
              </button>
            )}
          </For>
        </div>

        <div class="review-actions">
          <input
            type="text"
            class="review-note"
            placeholder="Optional note (e.g. love the chorus drop)…"
            value={note()}
            onInput={(event) => setNote(event.currentTarget.value)}
          />
          <div class="pill-row">
            <button
              type="button"
              class="pill verdict-star"
              onClick={() => void saveLabel('star')}
            >
              ★ Hit
            </button>
            <button
              type="button"
              class="pill verdict-up"
              onClick={() => void saveLabel('up')}
            >
              👍 Good
            </button>
            <button
              type="button"
              class="pill verdict-down"
              onClick={() => void saveLabel('down')}
            >
              👎 Skip
            </button>
          </div>
        </div>

        <Show when={toast()}>
          {(message) => <p class="review-toast">{message()}</p>}
        </Show>
      </section>
    </main>
  )
}
