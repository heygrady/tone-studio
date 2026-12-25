import { describe, expect, it, vi } from 'vite-plus/test'
import { TransportService } from '../../src/transport/TransportService.js'

type TransportParam = ConstructorParameters<typeof TransportService>[0]

describe('TransportService Safety', () => {
  it('should not throw if transport.on is missing', () => {
    const mockTransport = {} as unknown as TransportParam

    expect(() => {
      new TransportService(mockTransport)
    }).not.toThrow()
  })

  it('should not throw if transport.off is missing during dispose', () => {
    const mockTransport = {
      on: vi.fn(),
      clear: vi.fn(),
    } as unknown as TransportParam

    const service = new TransportService(mockTransport)

    expect(() => {
      service.dispose()
    }).not.toThrow()
  })
})
