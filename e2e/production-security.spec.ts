import { expect, test } from "@playwright/test";

test("the production policy allows browser requests to the Blob upload API", async ({
  page,
}) => {
  await page.route("https://vercel.com/api/blob/?pathname=test.png", (route) =>
    route.fulfill({
      headers: { "Access-Control-Allow-Origin": "*" },
      body: "ok",
    }),
  );
  const response = await page.goto("/");
  const policy = response?.headers()["content-security-policy"];
  test.skip(!policy, "Production build only");
  expect(policy).toContain("frame-ancestors 'none'");
  await expect(
    page.evaluate(async () => {
      const response = await fetch(
        "https://vercel.com/api/blob/?pathname=test.png",
      );
      return response.text();
    }),
  ).resolves.toBe("ok");
});
