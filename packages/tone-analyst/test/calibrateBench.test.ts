import { describe, expect, it } from 'vite-plus/test'
import { encodeStereoWav, renderTrackWindow } from '../src/calibrate.js'

describe('calibration & replay bench', () => {
  it('encodes valid 16-bit stereo PCM WAV headers and data', () => {
    const sampleRate = 44100
    const left = new Float32Array([0, 0.5, -0.5, 1, -1])
    const right = new Float32Array([0, -0.5, 0.5, -1, 1])
    const wav = encodeStereoWav(left, right, sampleRate)
    const view = new DataView(wav.buffer, wav.byteOffset, wav.byteLength)

    expect(wav.byteLength).toBe(44 + left.length * 4)
    expect(
      String.fromCharCode(wav[0] ?? 0, wav[1] ?? 0, wav[2] ?? 0, wav[3] ?? 0)
    ).toBe('RIFF')
    expect(
      String.fromCharCode(wav[8] ?? 0, wav[9] ?? 0, wav[10] ?? 0, wav[11] ?? 0)
    ).toBe('WAVE')
    expect(view.getUint16(20, true)).toBe(1) // PCM
    expect(view.getUint16(22, true)).toBe(2) // stereo
    expect(view.getUint32(24, true)).toBe(sampleRate)
    expect(view.getUint16(34, true)).toBe(16) // 16-bit
    expect(view.getUint32(40, true)).toBe(left.length * 4)
  })

  it('renders a real deep-space DJ track window with finite stereo metrics', async () => {
    const result = await renderTrackWindow({
      station: 'deep-space',
      seed: 'radio-91819',
      track: 30,
      bar: 16,
      bars: 2,
      stems: true,
    })

    const { report } = result
    expect(report.station).toBe('deep-space')
    expect(report.track).toBe(30)
    expect(report.hasNaN).toBe(false)
    expect(result.mixL.length).toBeGreaterThan(44100)
    expect(result.mixR.length).toBe(result.mixL.length)
    expect(Number.isFinite(report.loudness)).toBe(true)
    expect(report.loudness).toBeGreaterThan(-60)
    expect(Number.isFinite(report.truePeak)).toBe(true)
    expect(Number.isFinite(report.crestDb)).toBe(true)
    expect(report.subMonoCorr).toBeGreaterThanOrEqual(-1)
    expect(report.subMonoCorr).toBeLessThanOrEqual(1)
    expect(report.stems.length).toBeGreaterThan(0)
    expect(result.stems?.bass).toBeDefined()
  }, 15000)

  it('renders a complete 5-piece band including non-silent drums and realistic air on outrun-arcade', async () => {
    const result = await renderTrackWindow({
      station: 'outrun-arcade',
      seed: 'fullband-test',
      track: 0,
      bar: 16,
      bars: 2,
      stems: true,
    })
    const { report } = result
    const drums = report.stems.find((s) => s.part === 'drums')
    expect(drums).toBeDefined()
    expect(drums?.noteCount).toBeGreaterThan(0)
    expect(drums?.rmsDb ?? -120).toBeGreaterThan(-45)
    expect(result.stems?.drums).toBeDefined()
    expect(report.hasNaN).toBe(false)
    expect(Number.isFinite(report.width)).toBe(true)
    expect(report.spectral4.air).toBeGreaterThan(-40)
    expect(report.truePeak).toBeLessThanOrEqual(-0.5)
  }, 15000)
})
