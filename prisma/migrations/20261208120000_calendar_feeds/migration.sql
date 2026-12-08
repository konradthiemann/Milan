-- CreateTable
CREATE TABLE "CalendarFeed" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "url" TEXT NOT NULL DEFAULT '',
    "position" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "CalendarFeed_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "CalendarFeed_name_key" ON "CalendarFeed"("name");

-- Die drei Kalender für Milan
INSERT INTO "CalendarFeed" ("name", "position") VALUES ('Milan', 1), ('Milan und Liana', 2), ('Familie', 3);
