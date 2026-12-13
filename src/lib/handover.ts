import type { UnitCondition } from "@/generated/prisma/enums";

export const conditions = ["GOOD", "MINOR_DAMAGE", "DAMAGED", "LOST"] as const;
export const conditionNames: Record<UnitCondition, string> = {
  GOOD: "Baik", MINOR_DAMAGE: "Rusak ringan", DAMAGED: "Rusak", LOST: "Hilang",
};
