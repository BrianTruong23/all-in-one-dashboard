import { test, expect } from "@playwright/test";

test("welcome page offers Google sign-in and both dashboard designs", async ({
  page,
}) => {
  await page.goto("/");
  await expect(
    page.getByRole("button", { name: "Continue with Google" }),
  ).toBeVisible();
  await page.getByRole("button", { name: /Old dashboard/ }).click();
  await expect(
    page.getByRole("button", { name: /Old dashboard/ }),
  ).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("link", { name: "Preview new" }).click();
  await expect(
    page.getByRole("heading", { name: "Good morning, Thang" }),
  ).toBeVisible();
});

test("new directory preserves all original categories", async ({ page }) => {
  await page.goto("/dashboard/new");
  await page.getByRole("button", { name: "Directory", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Directory", exact: true }),
  ).toBeVisible();
  await expect(page.locator(".directory-card>button")).toHaveCount(28);
  await page.getByRole("button", { name: "Accounting", exact: false }).click();
  await expect(
    page.getByRole("heading", { name: "Accounting", exact: true }),
  ).toBeVisible();
  await expect(page.getByRole("link", { name: /QuickBooks/ })).toBeVisible();
});

test("links added in the new design appear in the old dashboard", async ({
  page,
}) => {
  await page.goto("/dashboard/new");
  await page.getByRole("button", { name: "Add", exact: true }).click();
  await page.getByLabel("Title", { exact: true }).fill("Shared workspace test");
  await page
    .getByLabel("Website", { exact: true })
    .fill("https://example.com/work");
  await page.getByLabel("Category", { exact: true }).selectOption("Operations");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByRole("dialog")).not.toBeVisible();
  await page.goto("/dashboard/old");
  await page.getByRole("button", { name: /Operations/ }).click();
  await expect(
    page.getByRole("link", { name: /Shared workspace test/ }),
  ).toHaveAttribute("href", "https://example.com/work");
});

test("tasks are completed, shared between designs, and deletable", async ({
  page,
}) => {
  await page.goto("/dashboard/new");
  await page.getByRole("button", { name: "Add task" }).click();
  await page.getByLabel("Title", { exact: true }).fill("Finish the dashboard");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  const task = page.getByRole("checkbox", {
    name: "Complete Finish the dashboard",
  });
  await task.check();
  await expect(task).toBeChecked();
  await page.goto("/dashboard/old");
  await expect(
    page.getByRole("checkbox", { name: "Complete Finish the dashboard" }),
  ).toBeChecked();
  await page
    .getByRole("button", { name: "Delete Finish the dashboard" })
    .click();
  await expect(
    page.getByText("Finish the dashboard", { exact: true }),
  ).toHaveCount(0);
});

test("daily notes save and can be found with workspace search", async ({
  page,
}) => {
  await page.goto("/dashboard/new");
  const input = page.getByRole("textbox", {
    name: "Daily note, press Enter to save",
  });
  await expect(input).toBeEnabled();
  await input.fill("Remember the quarterly planning session");
  await input.press("Enter");
  await expect(
    page.getByText("Remember the quarterly planning session", { exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Search", exact: true }).click();
  await page
    .getByRole("textbox", { name: "Search all workspace items" })
    .fill("quarterly planning");
  await page.getByRole("button", { name: "Notes", exact: true }).click();
  await expect(page.locator(".search-results")).toContainText(
    "Remember the quarterly planning session",
  );
});

test("planner navigates weeks and returns to today", async ({ page }) => {
  await page.goto("/dashboard/new");
  await page.getByRole("button", { name: "Planner", exact: true }).click();
  await expect(page.locator(".week-strip button.active")).toContainText("23");
  await page.getByRole("button", { name: "Next week" }).click();
  await expect(page.locator(".week-strip button.active")).toContainText("30");
  await page
    .locator(".planner-controls")
    .getByRole("button", { name: "Today", exact: true })
    .click();
  await expect(page.locator(".week-strip button.active")).toContainText("23");
});

test("old calendar month navigation and note input work", async ({ page }) => {
  await page.goto("/dashboard/old");
  await page.getByRole("button", { name: "Next month" }).click();
  await expect(page.locator(".calendar-header")).toContainText("January 2027");
  await page.getByRole("button", { name: "Today", exact: true }).click();
  const note = page.getByRole("textbox", {
    name: "New note or task, press Enter to save",
  });
  await expect(note).toBeEnabled();
  await note.fill("Classic dashboard task");
  await note.press("Enter");
  await expect(
    page.getByRole("checkbox", { name: "Complete Classic dashboard task" }),
  ).toBeVisible();
});

for (const path of ["/", "/dashboard/old", "/dashboard/new"]) {
  test(`mobile viewport has no horizontal overflow: ${path}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);
    expect(errors).toEqual([]);
  });
}

test("desktop previews render without runtime exceptions", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  for (const path of ["/", "/dashboard/new", "/dashboard/old"]) {
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    expect(errors).toEqual([]);
  }
});
