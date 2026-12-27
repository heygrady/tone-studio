/** Plays the built app in a real browser, and watches the meter at the speakers. */
import { expect, type Page, test } from '@playwright/test'

const SILENT = -48

const level = async (page: Page) =>
  Number(await page.getByRole('meter').getAttribute('aria-valuenow'))
const isHeard = (page: Page) =>
  expect.poll(() => level(page)).toBeGreaterThan(-30)
const isSilent = (page: Page) =>
  expect.poll(() => level(page), { timeout: 5000 }).toBe(SILENT)
const key = (page: Page, note: string) => page.getByLabel(note, { exact: true })

declare global {
  interface Window {
    audioContexts: AudioContext[]
  }
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    window.audioContexts = []
    window.AudioContext = class extends AudioContext {
      constructor(options?: AudioContextOptions) {
        super(options)
        window.audioContexts.push(this)
      }
    }
  })
  await page.goto('/')
  await page.getByRole('button', { name: 'Rack' }).click()
  await expect(page.getByRole('slider')).toHaveCount(4)
  expect(await level(page)).toBe(SILENT)
})

test('a computer key sounds for as long as it is held', async ({ page }) => {
  await page.keyboard.down('a')
  await isHeard(page)
  await expect(key(page, 'C2')).toHaveClass(/hand/)

  await page.keyboard.up('a')
  await expect(key(page, 'C2')).not.toHaveClass(/hand/)
  await isSilent(page)
})

test('Z and X move the computer keys by an octave', async ({ page }) => {
  await page.keyboard.press('x')
  await page.keyboard.down('a')
  await expect(key(page, 'C3')).toHaveClass(/hand/)
  // A key ends the note that it began.
  await page.keyboard.press('z')
  await page.keyboard.up('a')
  await isSilent(page)
})

test('the mouse plays, slides to the next key and lets go outside', async ({
  page,
}) => {
  const [from, to] = [
    await key(page, 'E2').boundingBox(),
    await key(page, 'F2').boundingBox(),
  ]
  if (!from || !to) throw new Error('the keys are not on the screen')
  const y = from.y + from.height * 0.9

  await page.mouse.move(from.x + from.width / 2, y)
  await page.mouse.down()
  await isHeard(page)
  await page.mouse.move(to.x + to.width / 2, y)
  await expect(key(page, 'F2')).toHaveClass(/hand/)
  await expect(key(page, 'E2')).not.toHaveClass(/hand/)

  await page.mouse.move(to.x, 10)
  await page.mouse.up()
  await expect(page.locator('.hand')).toHaveCount(0)
  await isSilent(page)
})

test('a held key ends when the window loses the keyboard', async ({ page }) => {
  await page.keyboard.down('a')
  await isHeard(page)
  await page.evaluate(() => window.dispatchEvent(new Event('blur')))

  await isSilent(page)
})

test('is as loud as before after audio was interrupted', async ({ page }) => {
  const heldLevel = async () => {
    await page.keyboard.down('a')
    // Past the start of the note, where it stays the same.
    await page.waitForTimeout(1000)
    const held = await level(page)
    await page.keyboard.up('a')
    await isSilent(page)
    return held
  }
  await page.keyboard.press('Shift')
  const before = await heldLevel()

  // What a phone call does, four times.
  await page.evaluate(async () => {
    const running = window.audioContexts.filter((c) => c.state === 'running')
    for (const context of [running, running, running, running].flat()) {
      await context.suspend()
      await new Promise((resolve) => setTimeout(resolve, 100))
      await context.resume()
      await new Promise((resolve) => setTimeout(resolve, 100))
    }
  })
  // The two waves of the bass drift, which is worth up to 3 dB. If every value
  // were there five times, it would be more than 10.
  expect(Math.abs((await heldLevel()) - before)).toBeLessThanOrEqual(4)
})

test('the clip plays, and is silent after stop', async ({ page }) => {
  await page.getByRole('button', { name: 'Play' }).click()
  await isHeard(page)
  await expect(page.locator('.clip')).toHaveCount(1)

  await page.keyboard.press('Space')
  await expect(page.getByRole('button', { name: 'Play' })).toBeVisible()
  await expect(page.locator('.clip')).toHaveCount(0)
  await isSilent(page)
})

test('a knob turns with the mouse and with the keyboard', async ({ page }) => {
  const knob = page.getByRole('slider', { name: 'tone' })
  await expect(knob).toHaveAttribute('aria-valuenow', '0.55')

  await knob.hover()
  await page.mouse.down()
  await page.mouse.move(640, 0)
  await page.mouse.up()
  await expect(knob).toHaveAttribute('aria-valuenow', '1')

  await knob.press('ArrowDown')
  await expect(knob).toHaveAttribute('aria-valuenow', '0.95')
  await knob.dblclick()
  await expect(knob).toHaveAttribute('aria-valuenow', '0.55')
})
