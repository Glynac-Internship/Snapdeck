import { readFile } from 'node:fs/promises'
import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'

async function importImage(page: Page) {
  const pixels = await page.evaluate(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 200
    canvas.height = 120
    const context = canvas.getContext('2d')!
    context.fillStyle = '#ff0000'
    context.fillRect(0, 0, 200, 120)
    return canvas.toDataURL().split(',')[1]
  })
  await page.locator('input[type=file]').setInputFiles({
    name: 'original.png', mimeType: 'image/png', buffer: Buffer.from(pixels, 'base64'),
  })
  await expect(page.getByLabel('Edited artwork')).toBeVisible()
}

function centerPixel(page: Page, name = 'Edited artwork') {
  return page.getByLabel(name).evaluate((node) => {
    const canvas = node as HTMLCanvasElement
    return Array.from(canvas.getContext('2d')!.getImageData(100, 60, 1, 1).data)
  })
}

test('saves and reloads editable layers and the original image', async ({ page }) => {
  await page.goto('/')
  await importImage(page)
  await expect.poll(() => centerPixel(page)).toEqual([255, 0, 0, 255])
  await page.getByRole('button', { name: 'Grayscale' }).click()
  const gray = await centerPixel(page)
  expect(gray[0]).toBe(gray[1])
  expect(gray[1]).toBe(gray[2])
  await page.getByRole('button', { name: 'Undo', exact: true }).click()
  await expect.poll(() => centerPixel(page)).toEqual([255, 0, 0, 255])
  await page.getByRole('button', { name: 'Redo', exact: true }).click()
  await expect.poll(() => centerPixel(page)).toEqual(gray)
  await page.getByRole('button', { name: 'Projects', exact: true }).click()
  await page.getByLabel('Project name').fill('Photo edits')
  await page.getByRole('button', { name: 'Save locally' }).click()
  await expect(page.getByRole('dialog')).toBeHidden()
  await page.reload()
  await page.getByRole('button', { name: 'Projects', exact: true }).click()
  await page.getByRole('button', { name: 'Photo edits', exact: true }).click()
  await expect.poll(() => centerPixel(page)).toEqual(gray)
  await page.getByRole('button', { name: 'Before / After' }).click()
  await expect.poll(() => centerPixel(page, 'Original artwork')).toEqual([255, 0, 0, 255])
})

test('edits layers, navigates history, and encodes each export format', async ({ page }) => {
  await page.goto('/')
  await importImage(page)
  await page.getByRole('button', { name: 'Layers', exact: true }).click()
  await page.getByRole('button', { name: 'Add shape' }).click()
  await page.getByRole('button', { name: 'Scale selected layer' }).press('ArrowRight')
  await expect(page.getByLabel('Scale X (%)')).toHaveValue('105')
  await page.getByLabel('Opacity (%)').fill('50')
  await page.getByLabel('Blend mode').selectOption('multiply')
  await page.getByRole('button', { name: 'Apply properties' }).click()
  await page.getByRole('button', { name: 'Lower' }).click()
  await page.getByRole('button', { name: 'History', exact: true }).click()
  await page.getByRole('button', { name: 'Import image' }).click()
  await expect(page.getByRole('button', { name: 'Import image' })).toHaveAttribute('aria-current', 'step')
  await page.getByRole('button', { name: 'Layers', exact: true }).click()
  await page.getByRole('button', { name: 'original.png', exact: true }).click()
  await page.getByRole('button', { name: 'Transform', exact: true }).click()
  await page.getByRole('button', { name: 'Rotate right' }).click()
  await page.getByRole('button', { name: 'Undo', exact: true }).click()

  for (const [format, extension, signature] of [
    ['png', 'png', '89504e470d0a1a0a'], ['jpeg', 'jpg', 'ffd8ff'], ['webp', 'webp', '52494646'],
  ]) {
    await page.getByRole('button', { name: 'Export', exact: true }).click()
    const dialog = page.getByRole('dialog')
    await dialog.getByLabel('Format').selectOption(format)
    await dialog.getByLabel('Width').fill('100')
    await dialog.getByLabel('Height').fill('60')
    const pending = page.waitForEvent('download')
    await dialog.getByRole('button', { name: 'Download' }).click()
    const download = await pending
    expect(download.suggestedFilename()).toBe(`snapdeck.${extension}`)
    const contents = await readFile((await download.path())!)
    expect(contents.toString('hex').startsWith(signature)).toBe(true)
    if (format === 'webp') expect(contents.toString('ascii', 8, 12)).toBe('WEBP')
    const size = await page.evaluate(async ({ bytes, format }) => {
      const bitmap = await createImageBitmap(new Blob([new Uint8Array(bytes)], { type: `image/${format}` }))
      const dimensions = [bitmap.width, bitmap.height]
      bitmap.close()
      return dimensions
    }, { bytes: [...contents], format })
    expect(size).toEqual([100, 60])
  }
})

test('persists the theme on mobile and reports invalid image files', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await page.goto('/')
  await page.getByRole('button', { name: 'Use dark theme' }).click()
  await page.reload()
  await expect(page.getByRole('button', { name: 'Use light theme' })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375)
  await page.locator('input[type=file]').setInputFiles({
    name: 'broken.png', mimeType: 'image/png', buffer: Buffer.from('broken'),
  })
  await expect(page.getByRole('alert')).toContainText('could not be opened')
})
