-- AlterTable
ALTER TABLE "components" ADD COLUMN     "css" TEXT NOT NULL DEFAULT 'tailwind',
ADD COLUMN     "library" TEXT NOT NULL DEFAULT 'none';

