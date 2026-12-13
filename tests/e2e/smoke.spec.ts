import { expect, test } from "@playwright/test";

test.describe("Legal360 Public Pages & Navigation", () => {
  test("renders minimal legal landing page and navigates to public pages", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(
      page.getByRole("heading", { name: /Manage Legal Cases/i })
    ).toBeVisible();

    await page.getByRole("link", { name: "Features" }).first().click();
    await expect(page).toHaveURL(/\/features/);

    await page.getByRole("link", { name: "How It Works" }).first().click();
    await expect(page).toHaveURL(/\/how-it-works/);

    await page.getByRole("link", { name: "About" }).first().click();
    await expect(page).toHaveURL(/\/about/);

    await page.getByRole("link", { name: "Contact" }).first().click();
    await expect(page).toHaveURL(/\/contact/);
  });

  test("redirects unauthenticated visitors away from protected portals", async ({
    page,
  }) => {
    await page.goto("/advocate/dashboard");
    await expect(page).toHaveURL(/\/sign-in/);
  });
});
