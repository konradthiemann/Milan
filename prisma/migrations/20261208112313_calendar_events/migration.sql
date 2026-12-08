-- CreateEnum
CREATE TYPE "EventKind" AS ENUM ('APPOINTMENT', 'PLAYDATE_HOME', 'PLAYDATE_AWAY', 'SPORT', 'HOLIDAY');

-- CreateEnum
CREATE TYPE "EventSource" AS ENUM ('MANUAL', 'ICS', 'API');

-- AlterTable
ALTER TABLE "Entry" ADD COLUMN     "eventId" TEXT;

-- CreateTable
CREATE TABLE "CalendarEvent" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "day" TEXT NOT NULL,
    "endDay" TEXT NOT NULL,
    "start" TEXT,
    "end" TEXT,
    "allDay" BOOLEAN NOT NULL DEFAULT false,
    "kind" "EventKind" NOT NULL DEFAULT 'APPOINTMENT',
    "kindLocked" BOOLEAN NOT NULL DEFAULT false,
    "source" "EventSource" NOT NULL DEFAULT 'MANUAL',
    "externalId" TEXT,
    "calendar" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CalendarEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SyncState" (
    "key" TEXT NOT NULL,
    "lastRunAt" TIMESTAMP(3) NOT NULL,
    "ok" BOOLEAN NOT NULL,
    "message" TEXT,

    CONSTRAINT "SyncState_pkey" PRIMARY KEY ("key")
);

-- CreateIndex
CREATE INDEX "CalendarEvent_day_idx" ON "CalendarEvent"("day");

-- CreateIndex
CREATE INDEX "CalendarEvent_endDay_idx" ON "CalendarEvent"("endDay");

-- CreateIndex
CREATE UNIQUE INDEX "CalendarEvent_source_externalId_key" ON "CalendarEvent"("source", "externalId");

-- AddForeignKey
ALTER TABLE "Entry" ADD CONSTRAINT "Entry_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "CalendarEvent"("id") ON DELETE SET NULL ON UPDATE CASCADE;
