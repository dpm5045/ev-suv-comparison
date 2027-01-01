import { test, expect, type Page } from '@playwright/test'

const ready = async (page: Page, url: string) => {
  await page.goto(url)
  await page.waitForLoadState('networkidle')
}
const noOverflow = async (page: Page) =>
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0)
const go = (page: Page, name: string) => page.locator('.bg-foot').getByRole('link', { name }).click()

for (const [device, size] of [['desktop', { width: 1280, height: 900 }], ['phone', { width: 375, height: 812 }]] as const) {
  for (const condition of ['preowned', 'new']) {
    test(`walks all six steps from Speed Dating (${condition}, ${device})`, async ({ page }) => {
      const errors: string[] = []
      page.on('pageerror', (e) => errors.push(e.message))
      await page.setViewportSize(size)
      await ready(page, `/?condition=${condition}&budget=all&pref1=range&pref2=storage`)
      await page.locator('.sd-next').click()
      await expect(page).toHaveURL(new RegExp(`/buying-guide\\?condition=${condition}`))
      await expect(page.locator('article.bg-card')).toHaveCount(3)
      await noOverflow(page)
      for (const [next, heading] of [
        ['Next: your life', 'Will it fit your life?'],
        ['Next: charging', 'Can you charge it?'],
        ['Next: real cost', 'What will it really cost?'],
        ['See the one', /the one|It’s the|it’s the/],
        ['Go get it', /Go get your|Not so fast/],
      ] as const) {
        await go(page, next)
        await expect(page.locator('h1')).toHaveText(heading)
        await expect(page.locator('h1')).toBeFocused()
        await noOverflow(page)
      }
      await page.goBack()
      await expect(page).toHaveURL(/step=5/)
      expect(errors).toEqual([])
    })
  }
}

test('answers change the verdict and survive a reload', async ({ page }) => {
  await ready(page, '/buying-guide?step=2')
  await page.getByRole('group', { name: 'How many people, most days?' }).getByRole('button', { name: '7' }).click()
  await expect(page.locator('.bg-seat-row').filter({ hasText: /Full|Too few/ })).toHaveCount(3)
  await page.reload()
  await expect(page.getByRole('button', { name: '7', exact: true })).toHaveAttribute('aria-pressed', 'true')
})

test('lease: only new cars, and only the shopper’s own quotes settle it', async ({ page }) => {
  await ready(page, '/buying-guide?condition=new&budget=all&step=4')
  await page.getByRole('button', { name: 'Lease' }).click()
  await expect(page.locator('.bg-cost').first()).toContainText('No quote yet')
  for (const label of [/Lease, monthly$/, /Due at signing$/, /Insurance, monthly$/]) {
    const inputs = page.getByLabel(label)
    await expect(inputs).toHaveCount(3)
    for (let i = 0; i < 3; i++) await inputs.nth(i).fill('100')
  }
  await expect(page.locator('.bg-cost').filter({ hasText: 'Fits' })).toHaveCount(3)
  await ready(page, '/buying-guide?condition=preowned&step=4')
  await expect(page.getByRole('button', { name: 'Lease' })).toHaveCount(0)
})

test('swapping a car and a broken link', async ({ page }) => {
  await ready(page, '/buying-guide?cars=not-a-car&step=99')
  await expect(page.locator('article.bg-card')).toHaveCount(3)
  const swap = page.getByLabel('Swap for another match').first()
  const other = await swap.locator('option:not([disabled])').last().getAttribute('value')
  await swap.selectOption(other!)
  await expect(page.locator('article.bg-card').first().locator('.vehicle-badge')).toHaveText(other!)
  await expect(page).toHaveURL(/cars=/)
})

test('checklist ticks are saved, and it copies', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await ready(page, '/buying-guide?step=6')
  await page.getByRole('checkbox').first().check()
  await page.reload()
  await expect(page.getByRole('checkbox').first()).toBeChecked()
  await page.getByRole('button', { name: 'Copy the checklist' }).click()
  await expect(page.getByRole('status')).toContainText('Copied')
  expect(await page.evaluate(() => navigator.clipboard.readText())).toMatch(/\[x\][\s\S]*\[ \]/)
  await page.getByRole('button', { name: 'Start over' }).click()
  await expect(page.locator('article.bg-card')).toHaveCount(3)
})

for (const width of [320, 780, 1024]) {
  test(`the menu and the comparison table fit a ${width}px screen`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    await ready(page, '/buying-guide?condition=new&budget=all&step=5')
    await noOverflow(page)
  })
}
