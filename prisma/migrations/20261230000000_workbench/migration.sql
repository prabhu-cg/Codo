-- CreateEnum
CREATE TYPE "VersionSource" AS ENUM ('GENERATED', 'REFINED', 'EDITED');

-- AlterTable
ALTER TABLE "generations" ADD COLUMN     "componentId" UUID;

-- CreateTable
CREATE TABLE "components" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "projectId" UUID,
    "name" TEXT NOT NULL,
    "language" TEXT NOT NULL,
    "prompt" TEXT NOT NULL,
    "currentNumber" INTEGER NOT NULL DEFAULT 1,
    "revision" INTEGER NOT NULL DEFAULT 0,
    "draft" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "components_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "component_versions" (
    "id" UUID NOT NULL,
    "componentId" UUID NOT NULL,
    "number" INTEGER NOT NULL,
    "source" "VersionSource" NOT NULL,
    "label" TEXT NOT NULL,
    "spec" JSONB NOT NULL,
    "code" TEXT NOT NULL,
    "readme" TEXT NOT NULL,
    "values" JSONB NOT NULL,
    "requirements" JSONB NOT NULL,
    "handEdited" BOOLEAN NOT NULL DEFAULT false,
    "baseNumber" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "component_versions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "components_userId_updatedAt_idx" ON "components"("userId", "updatedAt");

-- CreateIndex
CREATE INDEX "components_projectId_idx" ON "components"("projectId");

-- CreateIndex
CREATE UNIQUE INDEX "component_versions_componentId_number_key" ON "component_versions"("componentId", "number");

-- CreateIndex
CREATE INDEX "generations_componentId_idx" ON "generations"("componentId");

-- AddForeignKey
ALTER TABLE "generations" ADD CONSTRAINT "generations_componentId_fkey" FOREIGN KEY ("componentId") REFERENCES "components"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "components" ADD CONSTRAINT "components_userId_fkey" FOREIGN KEY ("userId") REFERENCES "profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "components" ADD CONSTRAINT "components_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "projects"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "component_versions" ADD CONSTRAINT "component_versions_componentId_fkey" FOREIGN KEY ("componentId") REFERENCES "components"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- Only the server reaches these tables; block the Supabase Data API.
ALTER TABLE "components" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "component_versions" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON "components", "component_versions" FROM anon, authenticated;
