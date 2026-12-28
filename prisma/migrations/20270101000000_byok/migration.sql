-- AlterTable
ALTER TABLE "generations" ADD COLUMN     "costUsd" DOUBLE PRECISION,
ADD COLUMN     "durationMs" INTEGER,
ADD COLUMN     "mode" "AiMode" NOT NULL DEFAULT 'MANAGED',
ADD COLUMN     "provider" TEXT;

-- AlterTable
ALTER TABLE "profiles" ADD COLUMN     "defaultProvider" TEXT;

-- CreateTable
CREATE TABLE "provider_connections" (
    "userId" UUID NOT NULL,
    "provider" TEXT NOT NULL,
    "model" TEXT NOT NULL,
    "ciphertext" TEXT NOT NULL,
    "iv" TEXT NOT NULL,
    "tag" TEXT NOT NULL,
    "keyVersion" INTEGER NOT NULL,
    "last4" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'connected',
    "checkedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "provider_connections_pkey" PRIMARY KEY ("userId","provider")
);

-- AddForeignKey
ALTER TABLE "provider_connections" ADD CONSTRAINT "provider_connections_userId_fkey" FOREIGN KEY ("userId") REFERENCES "profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- Every generation so far used managed Groq.
UPDATE "generations" SET "provider" = 'groq' WHERE "model" IS NOT NULL;

-- Only the server reaches this table; block the Supabase Data API.
ALTER TABLE "provider_connections" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON "provider_connections" FROM anon, authenticated;
