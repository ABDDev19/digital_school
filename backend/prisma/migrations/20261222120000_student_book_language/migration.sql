ALTER TABLE "User" ADD COLUMN "bookLanguage" "Language";

UPDATE "User"
SET "bookLanguage" = "preferredLanguage",
    "preferredLanguage" = 'EN'
WHERE "role" = 'STUDENT'
  AND "preferredLanguage" IN ('FA', 'PS');
