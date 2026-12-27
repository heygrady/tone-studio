import type { Sound } from '@heygrady/tone-session'

/** A stereo WAV file with 16 bits, which every program can play. */
export function toWav({ left, right }: Sound, sampleRate: number): Uint8Array {
  const bytesPerFrame = 4
  const size = left.length * bytesPerFrame
  const file = Buffer.alloc(44 + size)
  file.write('RIFF', 0, 'ascii')
  file.writeUInt32LE(36 + size, 4)
  file.write('WAVEfmt ', 8, 'ascii')
  file.writeUInt32LE(16, 16)
  file.writeUInt16LE(1, 20)
  file.writeUInt16LE(2, 22)
  file.writeUInt32LE(sampleRate, 24)
  file.writeUInt32LE(sampleRate * bytesPerFrame, 28)
  file.writeUInt16LE(bytesPerFrame, 32)
  file.writeUInt16LE(16, 34)
  file.write('data', 36, 'ascii')
  file.writeUInt32LE(size, 40)

  const samples = new Int16Array(file.buffer, file.byteOffset + 44, size / 2)
  for (const [side, channel] of [left, right].entries()) {
    channel.forEach((sample, i) => {
      samples[i * 2 + side] = Math.max(-1, Math.min(1, sample)) * 32_767
    })
  }
  return file
}
