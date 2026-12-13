CREATE TABLE "HandoverLine" (
    "handoverId" TEXT NOT NULL REFERENCES "Handover"("id") ON UPDATE CASCADE,
    "itemId" TEXT NOT NULL REFERENCES "Item"("id") ON UPDATE CASCADE,
    "itemName" TEXT NOT NULL,
    "condition" "UnitCondition" NOT NULL,
    "quantity" INTEGER NOT NULL CHECK ("quantity" > 0),
    PRIMARY KEY ("handoverId", "itemId", "condition")
);
