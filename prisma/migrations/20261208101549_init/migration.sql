-- CreateEnum
CREATE TYPE "EntrySource" AS ENUM ('MANUAL', 'TIMER', 'STOPWATCH');

-- CreateEnum
CREATE TYPE "EntryContext" AS ENUM ('NORMAL', 'PLAYDATE_HOME', 'AT_FRIENDS', 'JOINT', 'SPORT_EVENT');

-- CreateEnum
CREATE TYPE "Actor" AS ENUM ('CHILD', 'PARENT');

-- CreateEnum
CREATE TYPE "SlotKind" AS ENUM ('SCHOOL', 'SLEEP');

-- CreateEnum
CREATE TYPE "DayMarkKind" AS ENUM ('SICK', 'MEDIA_PAUSE', 'NO_SCHOOL');

-- CreateTable
CREATE TABLE "Account" (
    "id" INTEGER NOT NULL DEFAULT 1,
    "childName" TEXT NOT NULL,
    "username" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "parentPasswordHash" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Account_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Settings" (
    "id" INTEGER NOT NULL DEFAULT 1,
    "weeklyScreenMin" INTEGER NOT NULL DEFAULT 300,
    "dailyScreenMin" INTEGER NOT NULL DEFAULT 60,
    "playdateHomeMin" INTEGER NOT NULL DEFAULT 30,
    "atFriendsMin" INTEGER NOT NULL DEFAULT 60,
    "jointDayExtraMin" INTEGER NOT NULL DEFAULT 30,
    "audioBreakAfterMin" INTEGER NOT NULL DEFAULT 60,
    "audioBreakMin" INTEGER NOT NULL DEFAULT 15,
    "afterSchoolBlockMin" INTEGER NOT NULL DEFAULT 60,
    "beforeBedBlockMin" INTEGER NOT NULL DEFAULT 60,
    "afterWakeBlockMin" INTEGER NOT NULL DEFAULT 30,
    "weeklySportGoalMin" INTEGER NOT NULL DEFAULT 210,
    "weeklyReadingGoalMin" INTEGER NOT NULL DEFAULT 150,
    "missedGoalPenaltyMin" INTEGER NOT NULL DEFAULT 60,
    "trackingStartWeek" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Settings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Entry" (
    "id" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "day" TEXT NOT NULL,
    "startedAt" TIMESTAMP(3) NOT NULL,
    "minutes" INTEGER NOT NULL,
    "context" "EntryContext" NOT NULL DEFAULT 'NORMAL',
    "source" "EntrySource" NOT NULL DEFAULT 'MANUAL',
    "note" TEXT,
    "createdBy" "Actor" NOT NULL DEFAULT 'CHILD',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Entry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ActiveSession" (
    "id" INTEGER NOT NULL DEFAULT 1,
    "category" TEXT NOT NULL,
    "mode" "EntrySource" NOT NULL,
    "context" "EntryContext" NOT NULL DEFAULT 'NORMAL',
    "targetMinutes" INTEGER,
    "startedAt" TIMESTAMP(3) NOT NULL,
    "pausedAt" TIMESTAMP(3),
    "pausedMs" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "ActiveSession_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ScheduleSlot" (
    "id" TEXT NOT NULL,
    "weekday" INTEGER NOT NULL,
    "kind" "SlotKind" NOT NULL,
    "start" TEXT NOT NULL,
    "end" TEXT NOT NULL,

    CONSTRAINT "ScheduleSlot_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DayMark" (
    "id" TEXT NOT NULL,
    "day" TEXT NOT NULL,
    "kind" "DayMarkKind" NOT NULL,
    "note" TEXT,

    CONSTRAINT "DayMark_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Penalty" (
    "id" TEXT NOT NULL,
    "weekStart" TEXT NOT NULL,
    "minutes" INTEGER NOT NULL,
    "reason" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Penalty_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DiaryEntry" (
    "id" TEXT NOT NULL,
    "day" TEXT NOT NULL,
    "text" TEXT NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DiaryEntry_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Account_username_key" ON "Account"("username");

-- CreateIndex
CREATE INDEX "Entry_day_idx" ON "Entry"("day");

-- CreateIndex
CREATE INDEX "ScheduleSlot_weekday_idx" ON "ScheduleSlot"("weekday");

-- CreateIndex
CREATE UNIQUE INDEX "DayMark_day_kind_key" ON "DayMark"("day", "kind");

-- CreateIndex
CREATE INDEX "Penalty_weekStart_idx" ON "Penalty"("weekStart");

-- CreateIndex
CREATE UNIQUE INDEX "DiaryEntry_day_key" ON "DiaryEntry"("day");
