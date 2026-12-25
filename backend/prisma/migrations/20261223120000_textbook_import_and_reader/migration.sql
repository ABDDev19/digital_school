CREATE TYPE "PdfVerificationStatus" AS ENUM ('PENDING', 'VERIFIED', 'BROKEN');

ALTER TABLE "Book"
  ADD COLUMN "externalSourceId" VARCHAR(200),
  ADD COLUMN "sourcePageUrl" TEXT,
  ADD COLUMN "pdfSourceUrl" TEXT,
  ADD COLUMN "pdfVerificationStatus" "PdfVerificationStatus" NOT NULL DEFAULT 'PENDING',
  ADD COLUMN "pdfVerifiedAt" TIMESTAMP(3),
  ADD COLUMN "pdfHttpStatus" INTEGER,
  ADD COLUMN "pdfContentType" VARCHAR(160),
  ADD COLUMN "pdfFileSizeBytes" INTEGER,
  ADD COLUMN "bookType" VARCHAR(40) NOT NULL DEFAULT 'textbook',
  ADD COLUMN "coverAttribution" VARCHAR(60);

CREATE UNIQUE INDEX "Book_externalSourceId_key" ON "Book"("externalSourceId");

CREATE TABLE "BookReadingProgress" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "bookId" TEXT NOT NULL,
  "lastPage" INTEGER NOT NULL DEFAULT 1,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "BookReadingProgress_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "BookReadingProgress_userId_bookId_key" ON "BookReadingProgress"("userId", "bookId");
CREATE INDEX "BookReadingProgress_userId_updatedAt_idx" ON "BookReadingProgress"("userId", "updatedAt");

ALTER TABLE "BookReadingProgress"
  ADD CONSTRAINT "BookReadingProgress_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT "BookReadingProgress_bookId_fkey" FOREIGN KEY ("bookId") REFERENCES "Book"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "BookBookmark" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "bookId" TEXT NOT NULL,
  "page" INTEGER NOT NULL,
  "label" VARCHAR(180),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "BookBookmark_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "BookBookmark_userId_bookId_page_key" ON "BookBookmark"("userId", "bookId", "page");
CREATE INDEX "BookBookmark_userId_bookId_page_idx" ON "BookBookmark"("userId", "bookId", "page");

ALTER TABLE "BookBookmark"
  ADD CONSTRAINT "BookBookmark_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT "BookBookmark_bookId_fkey" FOREIGN KEY ("bookId") REFERENCES "Book"("id") ON DELETE CASCADE ON UPDATE CASCADE;
