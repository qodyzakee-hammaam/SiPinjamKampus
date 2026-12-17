import { expect, test } from "@playwright/test";

test("the production policy enforces strict self-only upload and framing rules", async ({
  page,
}) => {
  const response = await page.goto("/");
  const policy = response?.headers()["content-security-policy"];
  test.skip(!policy, "Production build only");
  expect(policy).toContain("frame-ancestors 'none'");
  expect(policy).toContain("connect-src 'self'");
  expect(policy).toContain("object-src 'none'");
});
