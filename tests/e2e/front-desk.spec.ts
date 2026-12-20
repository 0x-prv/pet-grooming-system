import { expect, test } from "@playwright/test";
import { column, login } from "./helpers";

test("status board: check in → simulan → tapos → bayad → pickup", async ({ page }) => {
  await login(page, "reception@shop.com");
  await page.goto("/queue");
  const card = (status: string) => column(page, status).locator("article", { hasText: "Mingming" });

  await card("CONFIRMED").locator("button", { hasText: "Check in" }).click();
  await expect(card("CHECKED_IN")).toHaveCount(1);
  await card("CHECKED_IN").locator("button", { hasText: "Simulan" }).click();
  await expect(card("IN_PROGRESS")).toHaveCount(1);
  await card("IN_PROGRESS").locator("button", { hasText: "Tapos na" }).click();
  await expect(card("DONE")).toHaveCount(1);
  // Hindi pa bayad: walang Na-pickup, may Bayaran
  await expect(card("DONE").locator("button", { hasText: "Na-pickup" })).toHaveCount(0);
  await card("DONE").locator("a", { hasText: "Bayaran" }).click();
  await expect(page).toHaveURL(/\/pay$/);

  await page.locator("label").filter({ hasText: /^Cash$/ }).click();
  await page.fill("#tendered", "10");
  await expect(page.locator("#tendered-help")).toContainText("Kulang");
  await page.fill("#tendered", "5000");
  await expect(page.locator("#tendered-help")).toContainText("Sukli");
  await page.click("button:has-text('I-save ang bayad')");
  await expect(page).toHaveURL(/\/receipt/);
  await expect(page.getByText(/No\. \d{6}/).first()).toBeVisible();

  // Na-pickup na dahil naka-check ang "markPickedUp" bilang default
  await page.goto("/queue");
  await expect(column(page, "DONE").locator("article", { hasText: "Mingming" })).toHaveCount(0);
});

test("walk-in booking", async ({ page }) => {
  await login(page, "reception@shop.com");
  await page.goto("/appointments/new?walkin=1");
  await page.fill('input[placeholder="Pangalan, phone, o pangalan ng pet"]', "Maria");
  await page.locator("button", { hasText: "Maria Santos" }).first().click();
  await page.locator("label", { hasText: "Bantay" }).click();
  await page.locator("label", { hasText: "Bath" }).first().click();
  const slot = page.locator("[role=radiogroup] [role=radio]").first();
  await slot.waitFor({ timeout: 10_000 }).catch(() => {});
  test.skip(!(await slot.isVisible()), "Wala nang bakanteng oras ngayong araw");
  await slot.click();
  await page.click("button:has-text('I-check in ang walk-in')");
  await expect(page).toHaveURL(/\/queue\?saved=walkin/, { timeout: 15_000 });
});

test("reports at CSV para sa admin", async ({ page }) => {
  await login(page, "admin@shop.com");
  await page.goto("/reports?p=30d");
  await expect(page.locator("main")).toContainText("Kita");
  const csv = await page.request.get("/api/reports/payments?p=30d");
  expect(csv.status()).toBe(200);
  expect(csv.headers()["content-type"]).toContain("text/csv");
});
