import { it, expect } from "vitest";
import { dashboardGroups, effectiveStatus } from "@/server/services/dashboard";

it("groups pickups and returns by the Jakarta date and shows overdue before cron", () => {
  const now = new Date("2026-12-12T17:05:00Z");
  const base = {
    pickupAt: new Date("2026-12-12T17:00:00Z"),
    dueAt: new Date("2026-12-13T16:59:00Z"),
  };
  const pickup = { ...base, status: "APPROVED" as const };
  const nextDay = { ...pickup, pickupAt: new Date("2026-12-13T17:00:00Z") };
  const returnedToday = { ...base, status: "CHECKED_OUT" as const };
  const overdue = { ...returnedToday, dueAt: new Date(now.getTime() - 1) };
  const pending = { ...base, status: "PENDING" as const };
  expect(
    dashboardGroups([pickup, nextDay, returnedToday, overdue, pending], now),
  ).toEqual({
    pickups: [pickup],
    returns: [returnedToday, overdue],
    overdue: [overdue],
    pending: [pending],
  });
  expect(effectiveStatus({ ...overdue, status: "RETURNED" }, now)).toBe(
    "RETURNED",
  );
  expect(effectiveStatus({ ...overdue, dueAt: now }, now)).toBe("CHECKED_OUT");
});
