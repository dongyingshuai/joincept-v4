BEGIN;

-- AlterTable
ALTER TABLE "Post" ADD COLUMN     "paperId" TEXT;

-- CreateTable
CREATE TABLE "Paper" (
    "id" TEXT NOT NULL,
    "doi" TEXT,
    "source" TEXT NOT NULL,
    "sourceId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "journal" TEXT,
    "publishedOn" TEXT,
    "acquiredAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Paper_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PaperAuthor" (
    "id" TEXT NOT NULL,
    "paperId" TEXT NOT NULL,
    "position" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "affiliation" TEXT,

    CONSTRAINT "PaperAuthor_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Paper_doi_key" ON "Paper"("doi");

-- CreateIndex
CREATE INDEX "Paper_title_idx" ON "Paper"("title");

-- CreateIndex
CREATE UNIQUE INDEX "Paper_source_sourceId_key" ON "Paper"("source", "sourceId");

-- CreateIndex
CREATE INDEX "PaperAuthor_name_idx" ON "PaperAuthor"("name");

-- CreateIndex
CREATE UNIQUE INDEX "PaperAuthor_paperId_position_key" ON "PaperAuthor"("paperId", "position");

-- CreateIndex
CREATE UNIQUE INDEX "PaperAuthor_id_paperId_key" ON "PaperAuthor"("id", "paperId");

-- AddForeignKey
ALTER TABLE "Post" ADD CONSTRAINT "Post_paperId_fkey" FOREIGN KEY ("paperId") REFERENCES "Paper"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PaperAuthor" ADD CONSTRAINT "PaperAuthor_paperId_fkey" FOREIGN KEY ("paperId") REFERENCES "Paper"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "Paper" ADD CONSTRAINT paper_doi_canonical CHECK ("doi" IS NULL OR "doi" = lower(btrim("doi")));

COMMIT;
