import { Rng } from '@heygrady/tone-math'
import { describe, expect, it } from 'vite-plus/test'
import {
  DEFAULT_HUMANIZATION,
  HUMANIZATION_PRESETS,
  humanizeBar,
  humanizeStep,
} from '../../src/humanization/presets.js'
import type {
  HumanizationConfig,
  HumanizationContext,
  StepData,
} from '../../src/humanization/types.js'

const getMechanicalPreset = () => {
  const mechanicalPreset = HUMANIZATION_PRESETS.mechanical
  if (!mechanicalPreset) {
    throw new Error('Expected mechanical humanization preset')
  }
  return mechanicalPreset
}

const getNormalPreset = () => {
  const normalPreset = HUMANIZATION_PRESETS.normal
  if (!normalPreset) {
    throw new Error('Expected normal humanization preset')
  }
  return normalPreset
}

describe('DEFAULT_HUMANIZATION', () => {
  it('has expected default values', () => {
    expect(DEFAULT_HUMANIZATION.omitProbability).toBe(0.05)
    expect(DEFAULT_HUMANIZATION.ghostProbability).toBe(0.1)
    expect(DEFAULT_HUMANIZATION.velocityVariance).toBe(0.1)
  })
})

describe('HUMANIZATION_PRESETS', () => {
  it('has mechanical preset with no variation', () => {
    const mech = HUMANIZATION_PRESETS.mechanical
    expect(mech).toBeDefined()
    expect(mech?.omitProbability).toBe(0)
    expect(mech?.ghostProbability).toBe(0)
    expect(mech?.velocityVariance).toBe(0)
  })

  it('has expressive preset with higher variation', () => {
    const expr = HUMANIZATION_PRESETS.expressive
    expect(expr).toBeDefined()
    expect(expr?.omitProbability).toBeGreaterThan(
      DEFAULT_HUMANIZATION.omitProbability
    )
    expect(expr?.ghostProbability).toBeGreaterThan(
      DEFAULT_HUMANIZATION.ghostProbability
    )
  })

  it('has minimal preset with lower variation', () => {
    const min = HUMANIZATION_PRESETS.minimal
    expect(min).toBeDefined()
    expect(min?.omitProbability).toBeLessThan(
      DEFAULT_HUMANIZATION.omitProbability
    )
    expect(min?.ghostProbability).toBeLessThan(
      DEFAULT_HUMANIZATION.ghostProbability
    )
  })

  it('has normal preset matching default', () => {
    const normal = HUMANIZATION_PRESETS.normal
    expect(normal).toBeDefined()
    expect(normal?.omitProbability).toBe(DEFAULT_HUMANIZATION.omitProbability)
    expect(normal?.ghostProbability).toBe(DEFAULT_HUMANIZATION.ghostProbability)
    expect(normal?.velocityVariance).toBe(DEFAULT_HUMANIZATION.velocityVariance)
  })
})

describe('humanizeStep', () => {
  it('can omit a note', () => {
    const rng = new Rng('omit-test')
    const config: HumanizationConfig = {
      omitProbability: 1, // Always omit
      ghostProbability: 0,
      velocityVariance: 0,
    }
    const context: HumanizationContext = {
      isStrongBeat: false,
      previousMidi: null,
      availablePitches: [],
      step: 1,
    }

    const result = humanizeStep(true, 0.8, context, config, rng)
    expect(result.wasOmitted).toBe(true)
    expect(result.velocity).toBeNull()
  })

  it('preserves note with mechanical preset', () => {
    const rng = new Rng('test')
    const context: HumanizationContext = {
      isStrongBeat: true,
      previousMidi: 60,
      availablePitches: [58, 62],
      step: 0,
    }

    const result = humanizeStep(true, 0.8, context, getMechanicalPreset(), rng)
    expect(result.wasOmitted).toBe(false)
    expect(result.velocity).toBe(0.8)
    expect(result.ghostNote).toBeNull()
  })

  it('can add ghost note on empty step', () => {
    const rng = new Rng('ghost-test')
    const config: HumanizationConfig = {
      omitProbability: 0,
      ghostProbability: 1, // Always add ghost
      velocityVariance: 0,
    }
    const context: HumanizationContext = {
      isStrongBeat: false, // Ghost notes only on weak beats
      previousMidi: 60,
      availablePitches: [58, 59, 61, 62],
      step: 1,
    }

    const result = humanizeStep(false, 0, context, config, rng)
    expect(result.ghostNote).not.toBeNull()
  })

  it('does not add ghost note on strong beat', () => {
    const rng = new Rng('ghost-strong-test')
    const config: HumanizationConfig = {
      omitProbability: 0,
      ghostProbability: 1, // Would add ghost if weak beat
      velocityVariance: 0,
    }
    const context: HumanizationContext = {
      isStrongBeat: true, // Strong beat - no ghost
      previousMidi: 60,
      availablePitches: [58, 59, 61, 62],
      step: 0,
    }

    const result = humanizeStep(false, 0, context, config, rng)
    expect(result.ghostNote).toBeNull()
  })

  it('applies velocity variance', () => {
    const rng = new Rng('velocity-test')
    const config: HumanizationConfig = {
      omitProbability: 0,
      ghostProbability: 0,
      velocityVariance: 0.2,
    }
    const context: HumanizationContext = {
      isStrongBeat: true,
      previousMidi: null,
      availablePitches: [],
      step: 0,
    }

    const velocities: number[] = []
    for (let i = 0; i < 100; i++) {
      const result = humanizeStep(true, 0.5, context, config, rng)
      if (result.velocity !== null) {
        velocities.push(result.velocity)
      }
    }

    // Should have variance
    const min = Math.min(...velocities)
    const max = Math.max(...velocities)
    expect(max - min).toBeGreaterThan(0.1)
  })

  it('uses default RNG when none provided', () => {
    const config: HumanizationConfig = {
      omitProbability: 0.5,
      ghostProbability: 0,
      velocityVariance: 0.1,
    }
    const context: HumanizationContext = {
      isStrongBeat: false,
      previousMidi: null,
      availablePitches: [],
      step: 1,
    }

    // Should not throw
    const result = humanizeStep(true, 0.8, context, config)
    expect(result).toBeDefined()
  })
})

describe('humanizeBar', () => {
  it('processes all steps', () => {
    const rng = new Rng('test')
    const steps: StepData[] = Array.from({ length: 16 }, (_, i) => ({
      hasNote: i % 4 === 0,
      pitch: i % 4 === 0 ? 60 : null,
      velocity: 0.8,
    }))

    const result = humanizeBar(steps, [58, 62], getMechanicalPreset(), rng)
    expect(result).toHaveLength(16)
  })

  it('tracks previous pitch for ghost notes', () => {
    const rng = new Rng('track-pitch')
    const steps: StepData[] = [
      { hasNote: true, pitch: 60, velocity: 0.8 },
      { hasNote: false, pitch: null, velocity: 0 },
    ]

    // With high ghost probability and available neighbors
    const config: HumanizationConfig = {
      omitProbability: 0,
      ghostProbability: 1,
      velocityVariance: 0,
    }

    const result = humanizeBar(steps, [58, 59, 61, 62], config, rng)

    // First step should be preserved
    expect(result[0]?.hasNote).toBe(true)
    expect(result[0]?.pitch).toBe(60)

    // Second step is empty but weak beat - might have ghost note
    // (step 1 is weak beat, previous was 60, neighbors available)
    expect(result[1]?.hasNote).toBe(false)
  })

  it('preserves notes with mechanical preset', () => {
    const rng = new Rng('test')
    const steps: StepData[] = [
      { hasNote: true, pitch: 60, velocity: 0.8 },
      { hasNote: false, pitch: null, velocity: 0 },
      { hasNote: true, pitch: 62, velocity: 0.7 },
      { hasNote: false, pitch: null, velocity: 0 },
    ]

    const result = humanizeBar(steps, [], getMechanicalPreset(), rng)

    expect(result[0]?.hasNote).toBe(true)
    expect(result[0]?.velocity).toBe(0.8)
    expect(result[2]?.hasNote).toBe(true)
    expect(result[2]?.velocity).toBe(0.7)
  })

  it('marks omitted notes correctly', () => {
    const config: HumanizationConfig = {
      omitProbability: 1, // Always omit
      ghostProbability: 0,
      velocityVariance: 0,
    }
    const rng = new Rng('omit-bar')
    const steps: StepData[] = [{ hasNote: true, pitch: 60, velocity: 0.8 }]

    const result = humanizeBar(steps, [], config, rng)

    expect(result[0]?.wasOmitted).toBe(true)
    expect(result[0]?.hasNote).toBe(false)
    expect(result[0]?.velocity).toBeNull()
  })

  it('uses default config when none provided', () => {
    const rng = new Rng('default-config')
    const steps: StepData[] = Array.from({ length: 4 }, (_, i) => ({
      hasNote: true,
      pitch: 60 + i,
      velocity: 0.8,
    }))

    // Should not throw
    const result = humanizeBar(steps, [58, 62], undefined, rng)
    expect(result).toHaveLength(4)
  })

  it('handles empty steps array', () => {
    const rng = new Rng('empty')
    const result = humanizeBar([], [], getNormalPreset(), rng)
    expect(result).toHaveLength(0)
  })
})
