const { test, expect } = require('@playwright/test');

const login = async (page, username, password) => {
  await page.goto('/login');
  await page.getByLabel('Username').fill(username);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await page.waitForURL((url) => !url.pathname.endsWith('/login'));
};

test('admin can log in and run a scan', async ({ page }) => {
  await login(page, 'admin', 'admin123');
  await expect(page.getByRole('heading', { name: 'Inventory Dashboard' })).toBeVisible();

  await page.getByRole('link', { name: 'Scan & Audit' }).click();
  await page.getByRole('button', { name: /Start audit session/ }).click();
  await expect(page).toHaveURL(/\/scan\/\d+/);

  const scan = page.getByPlaceholder('Scan QR / barcode here...');
  await scan.fill('COM-DL-0001');
  await scan.press('Enter');
  await expect(page.getByTestId('scan-result')).toHaveAttribute('data-result', /MATCHED|MISMATCH_LOC|DUPLICATE/);

  await scan.fill(`UNKNOWN-${Date.now()}`);
  await scan.press('Enter');
  await expect(page.getByTestId('scan-result')).toHaveAttribute('data-result', 'UNKNOWN');
});

test('plain user cannot open /scan', async ({ page }) => {
  await login(page, 'user', 'user123');
  await page.goto('/scan');
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole('link', { name: 'Scan & Audit' })).toHaveCount(0);
});

test('admin views workstation bundle and quick action modals on CPU detail', async ({ page }) => {
  await login(page, 'admin', 'admin123');
  await page.goto('/assets/1');
  await expect(page.getByRole('heading', { name: /Workstation Devices & Peripherals/i })).toBeVisible();

  // Quick ticket modal
  await page.getByRole('button', { name: /\+ Ticket \/ Issue Notes/i }).first().click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.getByRole('button', { name: /Cancel/i }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);

  // Quick replace modal
  await page.getByRole('button', { name: /⇄ Replace Device/i }).first().click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.getByRole('button', { name: /Cancel/i }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
});
