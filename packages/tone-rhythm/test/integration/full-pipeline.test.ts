import { Rng } from '@heygrady/tone-math'
import { describe, expect, it } from 'vite-plus/test'
import {
  applySwing,
  bjorklund,
  calculateGateTime,
  calculateGridDensity,
  calculateSyncopation,
  euclideanToRhythmSteps,
  getSynthwaveVelocityCurve,
  gridFromPattern,
  HUMANIZATION_PRESETS,
  humanizeBar,
  isStrongBeat,
  KICK_PATTERNS,
  PatternRegistry,
  rotateRhythm,
  type StepData,
  scaleProbabilityGrid,
  shouldTriggerStep,
} from '../../src/index.js'

describe('Full Pipeline Integration', () => {
  it('generates a swung clave pattern with velocity curve', () => {
    // Scenario: Transform a 5-note euclidean pattern into a swung clave feel

    // Generate base clave pattern (bjorklund(5, 16) = steps at 0, 4, 7, 10, 13)
    const pattern = bjorklund(5, 16)
    const steps = euclideanToRhythmSteps(pattern)

    // Rotate by 2 to shift pattern (becomes 2, 6, 9, 12, 15)
    const rotated = rotateRhythm(steps, 2)

    // Apply swing feel (50% swing)
    const swung = applySwing(rotated, 0.5)

    // Swing should offset off-beat steps forward
    // Step at position 2 is off-beat (not on 0, 4, 8, 12), should be pushed later
    const offBeatStep = swung.find((s) => Math.floor(s.step) === 2)
    expect(offBeatStep).toBeDefined()
    expect(offBeatStep?.step).toBeGreaterThan(2)

    // Syncopation should be non-trivial for a clave pattern
    const syncLevel = calculateSyncopation(swung.map((s) => Math.floor(s.step)))
    expect(syncLevel).toBeGreaterThan(0.2)

    // Strong beats should have longer gates (legato)
    const strongStep = swung.find((s) => s.isStrong)
    const weakStep = swung.find((s) => !s.isStrong)
    expect(strongStep).toBeDefined()
    expect(weakStep).toBeDefined()
    const strongGate = calculateGateTime(Number(strongStep?.duration), 'legato')
    const weakGate = calculateGateTime(Number(weakStep?.duration), 'staccato')
    expect(strongGate).toBeGreaterThan(weakGate)
  })

  it('applies humanization to a bar with velocity variation', () => {
    const rng = new Rng('humanize-test')
    const availablePitches = [60, 62, 64, 65, 67, 69, 71, 72]

    // Create 16 steps with notes on strong beats (0, 4, 8, 12)
    const input: StepData[] = Array.from({ length: 16 }, (_, i) => ({
      hasNote: isStrongBeat(i),
      pitch: isStrongBeat(i) ? 60 + (i % 12) : null,
      velocity: 0.8,
    }))

    // Verify input has 4 notes on strong beats
    const inputNotes = input.filter((s) => s.hasNote).length
    expect(inputNotes).toBe(4)

    // Apply expressive humanization
    const output = humanizeBar(
      input,
      availablePitches,
      HUMANIZATION_PRESETS.expressive,
      rng
    )

    expect(output.length).toBe(16)

    // Humanization should preserve most notes (expressive preset has low omission)
    const notesRemaining = output.filter((s) => s.hasNote).length
    expect(notesRemaining).toBeGreaterThanOrEqual(2)

    // With seeded Rng, velocities should have variation
    const velocities = output
      .filter((s) => s.velocity !== null)
      .map((s) => s.velocity as number)

    // Should have multiple velocity values
    expect(velocities.length).toBeGreaterThan(1)

    // Verify velocity variation exists
    const uniqueVelocities = new Set(velocities)
    expect(uniqueVelocities.size).toBeGreaterThan(1)
  })

  it('scales probability grid while preserving anchors', () => {
    const grid = gridFromPattern('x.5.x.5.x.5.x.5.')

    // Low density
    const low = scaleProbabilityGrid(grid, 0.3)
    expect(low[0]).toBe(1) // Anchor preserved
    expect(low[2]).toBeCloseTo(0.15) // 0.5 * 0.3

    // High density
    const high = scaleProbabilityGrid(grid, 2)
    expect(high[0]).toBe(1) // Anchor preserved
    expect(high[2]).toBe(1) // 0.5 * 2 = 1, clamped
  })

  it('uses pattern registry for feature-based selection', () => {
    const registry = new PatternRegistry()
    registry.register(KICK_PATTERNS)

    // Find sparse pattern
    const sparse = registry.findNearest({
      density: 0.1,
      variation: 0.0,
      syncopation: 0.0,
    })
    expect(sparse).toBeDefined()

    // Find dense pattern
    const dense = registry.findNearest({
      density: 0.5,
      variation: 0.5,
      syncopation: 0.5,
    })
    expect(dense).toBeDefined()

    // Should be different patterns
    expect(sparse?.id).not.toBe(dense?.id)
  })

  it('produces deterministic results with same seed', () => {
    const seed = 'determinism-test'

    // Run 1
    const rng1 = new Rng(seed)
    const grid1 = gridFromPattern('x.5.x.5.')
    const results1: boolean[] = []
    for (let step = 0; step < 8; step++) {
      results1.push(shouldTriggerStep(grid1, step, 1, rng1))
    }

    // Run 2 (same seed)
    const rng2 = new Rng(seed)
    const grid2 = gridFromPattern('x.5.x.5.')
    const results2: boolean[] = []
    for (let step = 0; step < 8; step++) {
      results2.push(shouldTriggerStep(grid2, step, 1, rng2))
    }

    // Should be identical
    expect(results1).toEqual(results2)
  })
})

describe('Cross-Domain Integration', () => {
  it('four-on-floor has strong beats with high velocity', () => {
    // Four-on-floor (kicks on 0, 4, 8, 12) should all be strong beats
    const pattern = bjorklund(4, 16)
    const steps = euclideanToRhythmSteps(pattern)

    expect(steps.length).toBe(4)
    expect(steps[0]?.step).toBe(0)
    expect(steps[1]?.step).toBe(4)
    expect(steps[2]?.step).toBe(8)
    expect(steps[3]?.step).toBe(12)

    // All four-on-floor hits are on strong beats
    expect(steps[0]?.isStrong).toBe(true)
    expect(steps[1]?.isStrong).toBe(true)
    expect(steps[2]?.isStrong).toBe(true)
    expect(steps[3]?.isStrong).toBe(true)

    // Synthwave velocity curve: downbeat (0) has highest velocity
    const downbeatVelocity = getSynthwaveVelocityCurve(0)
    const offbeatVelocity = getSynthwaveVelocityCurve(4)
    expect(downbeatVelocity).toBeGreaterThanOrEqual(offbeatVelocity)
  })

  it('density scaling affects humanization output', () => {
    const rng = new Rng('combo-test')

    // Grid with 4 anchors (x) and 4 probabilistic steps (5 = 50%)
    const grid = gridFromPattern('x.5.5.x.x.5.5.x.')
    const baseDensity = calculateGridDensity(grid)

    // Scale down to 50%
    const scaled = scaleProbabilityGrid(grid, 0.5)
    const scaledDensity = calculateGridDensity(scaled)

    // Density should decrease (anchors preserved, probabilities halved)
    expect(scaledDensity).toBeLessThan(baseDensity)
    expect(scaled[0]).toBe(1) // Anchor preserved
    expect(scaled[2]).toBeCloseTo(0.25) // 0.5 * 0.5 = 0.25

    // Create step data from scaled grid (only anchors have notes)
    const steps: StepData[] = scaled.map((prob) => ({
      hasNote: prob >= 1,
      pitch: prob >= 1 ? 60 : null,
      velocity: prob,
    }))

    // Count anchor notes before humanization
    const notesBefore = steps.filter((s) => s.hasNote).length
    expect(notesBefore).toBe(4) // 4 anchors

    // Humanize with minimal preset (low variation)
    const humanized = humanizeBar(
      steps,
      [58, 62],
      HUMANIZATION_PRESETS.minimal,
      rng
    )

    // Minimal humanization preserves most notes
    const notesAfter = humanized.filter((s) => s.hasNote).length
    expect(notesAfter).toBeGreaterThanOrEqual(3)
  })
})
