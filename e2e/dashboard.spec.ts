import { expect, test } from "@playwright/test";

test("the queue lists every claim and opens one", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("row")).toHaveCount(26);
  await page.getByRole("link", { name: "CLM-1001" }).click();
  await expect(
    page.getByText("Meridian Air cancellation notice"),
  ).toBeVisible();
  await expect(page.getByText("UnderCover Premium")).toBeVisible();
});

test("an open claim shows the agent's steps as they happen", async ({
  page,
  request,
}) => {
  await page.goto("/#/claims/CLM-1002");
  await expect(page.getByText("Nothing yet")).toBeVisible();
  await request.post("/api/claims/CLM-1002/steps", {
    data: { kind: "tool", title: "Read the claim", detail: "Suitcase lost" },
  });
  await expect(page.getByText("Read the claim")).toBeVisible();
});

test("a handler signs off a payment over the limit", async ({
  page,
  request,
}) => {
  const claim = "/api/claims/CLM-1003";
  await request.post(`${claim}/start`, { data: { thread_id: "e2e" } });
  await request.post(`${claim}/decision`, {
    data: {
      decision: "approve",
      payout: 1200,
      section: "Section 7. Emergency Medical",
      reason: "A test decision.",
    },
  });
  await page.goto("/#/claims/CLM-1003");
  await page.getByRole("combobox", { name: "Handler" }).click();
  await page.getByRole("option", { name: "Dana Whitfield" }).click();
  await page.getByRole("button", { name: "Sign off and pay" }).click();
  await expect(page.getByText("Signed off by Dana Whitfield")).toBeVisible();
  await expect(page.getByText("Paid $1,200.00")).toBeVisible();
  await expect(page.getByText("Decided", { exact: true })).toBeVisible();
});

test("the instructions are read only", async ({ page }) => {
  await page.goto("/#/instructions");
  await expect(
    page.getByRole("heading", { name: "How to work a claim" }),
  ).toBeVisible();
  await expect(page.getByRole("textbox")).toHaveCount(0);
});

test("resetting puts the queue back after a confirmation", async ({
  page,
  request,
}) => {
  await page.goto("/");
  const busy = "/api/claims/CLM-1004";
  await request.post(`${busy}/start`, { data: { thread_id: "e2e" } });
  const confirm = async (name: string) => {
    await page.getByRole("button", { name }).click();
    await page.getByRole("alertdialog").getByRole("button", { name }).click();
  };
  await confirm("Reset all claims");
  await expect(page.getByRole("alert")).toContainText(
    "CLM-1004 is in progress",
  );

  await request.post(`${busy}/release`);
  await confirm("Reset all sign-offs");
  await expect(page.getByText("Waiting for sign-off")).toBeVisible();
  await confirm("Reset all claims");
  await expect(page.getByText("Waiting", { exact: true })).toHaveCount(25);
});

test("the models screen says how to make scores", async ({ page }) => {
  await page.goto("/#/models");
  await expect(page.getByText("No scores yet")).toBeVisible();
});
