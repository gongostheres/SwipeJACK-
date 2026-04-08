import { expect, test, type Page } from "@playwright/test";

test("guest can play a round and see it in history", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Игровой стол" }).click();

  await expect(page.getByRole("heading", { name: "Игровой стол" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Раздать карты", exact: true })).toBeEnabled();
  await page.getByRole("button", { name: "Раздать карты", exact: true }).click();

  await resolveCurrentRound(page);
  await expect(page.getByRole("button", { name: "Новый раунд", exact: true })).toBeVisible();

  await page.getByRole("link", { name: "История" }).last().click();
  await expect(page.getByRole("heading", { name: "История раундов" })).toBeVisible();
  await expect(page.locator("tbody tr").first()).toBeVisible();

  await page.reload();
  await expect(page.locator("tbody tr").first()).toBeVisible();
});

test("double action works and request locks controls", async ({ page }) => {
  await page.goto("/game");
  await expect(page.getByRole("button", { name: "Раздать карты", exact: true })).toBeEnabled();
  await page.getByRole("button", { name: "Раздать карты", exact: true }).click();

  await expect(page.getByRole("button", { name: "Удвоить", exact: true })).toBeEnabled();
  await page.getByRole("button", { name: "Удвоить", exact: true }).click();
  const nextRoundButton = page.getByRole("button", { name: "Новый раунд", exact: true });
  await expect(nextRoundButton).toBeVisible();
  await expect(nextRoundButton).toBeEnabled();

  await nextRoundButton.click();
  await expect(page.getByRole("button", { name: "Ещё карту", exact: true })).toBeEnabled();

  await page.route("**/api/round/hit", async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 350));
    await route.continue();
  });

  const hitButton = page.getByRole("button", { name: "Ещё карту", exact: true });
  await expect(hitButton).toBeEnabled();
  await hitButton.click();
  await expect(hitButton).toBeDisabled();
});

async function resolveCurrentRound(page: Page) {
  const newRoundButton = page.getByRole("button", { name: "Новый раунд", exact: true });

  for (let attempt = 0; attempt < 8; attempt += 1) {
    if ((await newRoundButton.count()) > 0) {
      const isVisible = await newRoundButton.first().isVisible();
      if (isVisible) {
        const isEnabled = await newRoundButton.first().isEnabled({ timeout: 250 });
        if (isEnabled) {
          return;
        }
      }
    }

    const standButton = page.getByRole("button", { name: "Хватит", exact: true });
    if (await standButton.isEnabled()) {
      await standButton.click();
      continue;
    }

    const hitButton = page.getByRole("button", { name: "Ещё карту", exact: true });
    if (await hitButton.isEnabled()) {
      await hitButton.click();
      continue;
    }

    await page.waitForTimeout(250);
  }

  await expect(newRoundButton).toBeVisible();
  await expect(newRoundButton).toBeEnabled();
}
