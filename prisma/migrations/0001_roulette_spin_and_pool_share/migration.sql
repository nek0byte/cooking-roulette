-- AlterTable
ALTER TABLE "RoulettePool" ADD COLUMN     "isPublic" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "shareCode" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "RoulettePool_shareCode_key" ON "RoulettePool"("shareCode");

-- CreateIndex
CREATE INDEX "RouletteSpin_recipeId_idx" ON "RouletteSpin"("recipeId");

-- CreateIndex
CREATE INDEX "RouletteSpin_poolId_spunAt_idx" ON "RouletteSpin"("poolId", "spunAt" DESC);

-- AddForeignKey
ALTER TABLE "RouletteSpin" ADD CONSTRAINT "RouletteSpin_recipeId_fkey" FOREIGN KEY ("recipeId") REFERENCES "Recipe"("id") ON DELETE CASCADE ON UPDATE CASCADE;
