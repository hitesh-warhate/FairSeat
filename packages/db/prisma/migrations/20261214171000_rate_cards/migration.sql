-- CreateTable
CREATE TABLE "RateCard" (
    "id" TEXT NOT NULL,
    "organizerId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "publishedAt" TIMESTAMP(3) NOT NULL,
    "tiers" JSONB NOT NULL,

    CONSTRAINT "RateCard_pkey" PRIMARY KEY ("id")
);

