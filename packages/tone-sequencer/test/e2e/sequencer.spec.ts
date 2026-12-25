import { expect, test } from '@playwright/test'
import type { SequencerHarnessWindow, TriggerEvent } from './shared/types.js'

test.describe('Sequencer Integration', () => {
  test.beforeEach(async ({ page }) => {
    page.on('console', (msg) => console.log(msg.text()))
    page.on('pageerror', (err) => console.log(`Page Error: ${err.message}`))
    await page.goto('/')
    await page.waitForFunction(
      () => (window as unknown as SequencerHarnessWindow).testControls
    )
    await page.evaluate(() =>
      (window as unknown as SequencerHarnessWindow).testControls.startAudio()
    )
    await page.waitForTimeout(100)
  })

  test('smoke: schedules events and applies transformer', async ({ page }) => {
    // Reset triggers and emit fresh events
    await page.evaluate(() =>
      (window as unknown as SequencerHarnessWindow).testControls.reset()
    )
    await page.evaluate(() =>
      (window as unknown as SequencerHarnessWindow).testControls.emit()
    )

    // Wait for both notes. They play a quarter of a second apart.
    const played = (note: number, velocity: number) =>
      page.waitForFunction(
        ([note, velocity]) =>
          (window as unknown as SequencerHarnessWindow).testControls
            .getTriggered()
            .some(
              (event) =>
                event.type === 'attackRelease' &&
                event.note === note &&
                event.velocity === velocity
            ),
        [note, velocity] as const,
        { timeout: 10_000 }
      )
    await played(60, 0.8)
    await played(64, 0.6)

    // Enable DoubleVelocity effect
    await page.evaluate(() =>
      (window as unknown as SequencerHarnessWindow).testControls.enableEffect()
    )
    await page.evaluate(() =>
      (window as unknown as SequencerHarnessWindow).testControls.emit()
    )
    await page.waitForFunction(() =>
      (window as unknown as SequencerHarnessWindow).testControls
        .getTriggered()
        .some((event) => event.velocity === 1)
    )

    const triggeredAfterEffect = await page.evaluate(() =>
      (window as unknown as SequencerHarnessWindow).testControls.getTriggered()
    )
    const hasDoubled = triggeredAfterEffect.some(
      (event: TriggerEvent) => event.velocity === 1
    )
    expect(hasDoubled).toBe(true)
  })
})
