-- AlterTable
ALTER TABLE "Event" ADD COLUMN     "backdropUrl" TEXT,
ADD COLUMN     "castNames" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "externalId" TEXT,
ADD COLUMN     "genres" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "listed" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "posterUrl" TEXT,
ADD COLUMN     "rating" DOUBLE PRECISION,
ADD COLUMN     "releaseDate" TIMESTAMP(3),
ADD COLUMN     "source" TEXT NOT NULL DEFAULT 'FAIRSEAT',
ADD COLUMN     "syncedAt" TIMESTAMP(3);

-- CreateIndex
CREATE UNIQUE INDEX "Event_externalId_key" ON "Event"("externalId");

