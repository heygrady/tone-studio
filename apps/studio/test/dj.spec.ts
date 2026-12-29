/** Verifies DJ dashboard playback continuity across reloads and per-instrument music generation panels. */
import { expect, test } from '@playwright/test'

test('DJ dashboard preserves playback and settings across full page reload', async ({
  page,
}) => {
  const errors: string[] = []
  page.on('pageerror', (err) => errors.push(err.message))
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text())
  })

  await page.goto('/?station=forge-dark&seed=radio-42034&track=22&bars=48')
  await expect(page.getByText(/Track #22 · Forge Dark/)).toBeVisible()

  // Start playback and customize volume & mute.
  await page.getByRole('button', { name: 'Play' }).click()
  await expect(page.getByRole('button', { name: 'Pause' })).toBeVisible()

  const volSlider = page.locator('input[type="range"]').first()
  await volSlider.fill('-8')
  await volSlider.dispatchEvent('input')
  await expect(page.getByText('-8 dB', { exact: false }).first()).toBeVisible()

  await page.getByTitle('Mute arp').click()
  await expect(page.getByTitle('Mute arp')).toHaveClass(/active/)

  // Simulate a release full-page reload (like Vite full-reload / server restart).
  await page.reload()

  // Playback state, track, station, volume, and mute survive the reload.
  await expect(page.getByRole('button', { name: 'Pause' })).toBeVisible()
  await expect(page.getByText(/Track #22 · Forge Dark/)).toBeVisible()
  await expect(volSlider).toHaveValue('-8')
  await expect(page.getByTitle('Mute arp')).toHaveClass(/active/)

  // AudioContext auto-resumes or remains clean with zero page/console errors.
  expect(errors).toEqual([])
})

test('every instrument panel renders its active pattern and music generation state', async ({
  page,
}) => {
  await page.goto('/?station=forge-dark&seed=radio-42034&track=22&bars=48')
  await page.getByRole('button', { name: 'Play' }).click()

  // Wait for Soundtrack onStatus to deliver the live bar plan.
  const genPanels = page.locator('.daw-gen')
  await expect(genPanels.first()).toBeVisible()
  expect(await genPanels.count()).toBeGreaterThanOrEqual(5)

  // At least one instrument has an active 16-step pattern grid & rigging pipeline rendered.
  const stepGrids = page.locator('.daw-pattern-grid')
  await expect(stepGrids.first()).toBeVisible()
  expect(
    await stepGrids.first().locator('.daw-step').count()
  ).toBeGreaterThanOrEqual(16)
  await expect(page.locator('.daw-gen-rigging').first()).toBeVisible()
  await expect(page.locator('.daw-gen-deg-map').first()).toBeVisible()

  // Chords panel exposes the active harmonic progression strip.
  await expect(page.locator('.daw-gen-prog').first()).toBeVisible()

  // Keyboards render scale/chord harmonic guide dots and octave markers.
  expect(await page.locator('.daw-key-guide').count()).toBeGreaterThan(0)
  expect(await page.locator('.daw-key-oct').count()).toBeGreaterThan(0)
})

test('transport console header has zero text overflow or control collisions across desktop widths', async ({
  page,
}) => {
  for (const width of [1440, 1180, 900]) {
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/?station=synthwave-fm&seed=radio-42034&track=1&bars=48')
    const lcd = page.locator('.dj-lcd')
    await expect(lcd).toBeVisible()
    const lcdBox = await lcd.boundingBox()
    if (!lcdBox) throw new Error('missing .dj-lcd box')

    // Verify no child element bleeds past the LCD bounds.
    const specsBox = await page.locator('.dj-lcd-specs').boundingBox()
    if (!specsBox) throw new Error('missing .dj-lcd-specs box')
    expect(specsBox.x + specsBox.width).toBeLessThanOrEqual(
      lcdBox.x + lcdBox.width + 1
    )

    // Verify the deck never causes horizontal page overflow.
    const overflowX = await page.evaluate(
      () =>
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth
    )
    expect(overflowX).toBeLessThanOrEqual(1)
  }
})

test('instrument panels hold zero vertical layout shift during live playback', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 1100 })
  await page.goto('/?station=forge-dark&seed=radio-42034&track=22&bars=48')
  await page.getByRole('button', { name: 'Play' }).click()
  await expect(page.locator('.daw-gen').first()).toBeVisible()
  await page.waitForTimeout(350)

  const measure = () =>
    page.evaluate(() =>
      Array.from(document.querySelectorAll('.daw-panel'), (el) => {
        const rect = el.getBoundingClientRect()
        return {
          y: Math.round(rect.top + window.scrollY),
          h: Math.round(rect.height),
        }
      })
    )

  const baseline = await measure()
  expect(baseline.length).toBeGreaterThanOrEqual(5)

  for (let i = 0; i < 8; i++) {
    await page.waitForTimeout(180)
    const sample = await measure()
    expect(sample).toEqual(baseline)
  }
})
