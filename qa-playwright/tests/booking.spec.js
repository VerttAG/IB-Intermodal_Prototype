const { test, expect } = require('@playwright/test')

// Books a real demo journey, reads it back through its data link and cancels it.
// Each run leaves one cancelled booking in the store.

async function chooseAddress(page, label, address) {
  await page.getByLabel(label, { exact: true }).pressSequentially(address, { delay: 20 })
  await page.getByRole('option').first().click()
  await expect(page.getByLabel(label, { exact: true })).not.toHaveValue(address)
}

// Tomorrow at 10:00, so that the result does not depend on when the deployment happens.
async function chooseTomorrowMorning(page) {
  const day = await page.evaluate(() => new Date(Date.now() + 864e5).getDate())
  await page.locator('#date').click()
  const calendar = page.getByRole('dialog', { name: 'Choose a date' })
  if (day === 1) await calendar.getByRole('button', { name: 'Next month' }).click()
  await calendar.getByRole('button', { name: String(day), exact: true }).click()
  await expect(page.locator('#date')).toHaveText('Tomorrow')
  await page.locator('#time').fill('10:00')
}

test('a journey can be booked, read through its data link and cancelled', async ({ page }) => {
  await page.goto('/')
  if (process.env.DEMO_PASSWORD) {
    await page.getByLabel('Password').fill(process.env.DEMO_PASSWORD)
    await page.getByRole('button', { name: 'Open demo' }).click()
  }

  await page.getByRole('button', { name: 'Let’s go' }).click()
  await chooseAddress(page, 'From', 'Dorfstrasse 1 Wettswil')
  await chooseAddress(page, 'To', 'Bundesplatz 3 Bern')
  await chooseTomorrowMorning(page)
  await page.getByRole('button', { name: 'Search', exact: true }).click()

  await expect(page.getByRole('heading', { name: 'Your connections' })).toBeVisible({ timeout: 35000 })
  await page.locator('.card.trip[role="button"]').first().click()
  await page.getByRole('button', { name: 'Continue', exact: true }).click()   // trip details
  await page.getByRole('button', { name: 'Continue', exact: true }).click()   // login with email

  await page.getByRole('radio').first().check()
  const payButton = page.getByRole('button', { name: /^Pay / })
  const amount = (await payButton.innerText()).replace('Pay', '').trim()
  await payButton.click()

  await expect(page.getByRole('heading', { name: 'Your trip was booked' })).toBeVisible({ timeout: 35000 })
  const bookingId = (await page.getByText(/BK-\d{6}/).first().innerText()).match(/BK-\d{6}/)[0]
  const dataLink = `/api/bookings?id=${bookingId}`

  const booked = await page.request.get(dataLink)
  expect(booked.status()).toBe(200)
  const { booking } = await booked.json()
  expect(booking.booking_id).toBe(bookingId)
  expect(booking.status).not.toBe('cancelled')
  expect(amount).toContain(booking.total_chf.toFixed(2))   // charged what the button said

  await page.getByRole('button', { name: 'Cancel journey' }).click()
  await page.getByRole('alertdialog').getByRole('button', { name: 'Cancel journey' }).click()
  await expect(page.getByRole('heading', { name: 'Your trip was cancelled' })).toBeVisible()
  expect((await (await page.request.get(dataLink)).json()).booking.status).toBe('cancelled')
})
