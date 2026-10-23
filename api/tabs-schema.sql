BEGIN;
ALTER TABLE "Users" ADD COLUMN IF NOT EXISTS "Suspended" boolean NOT NULL DEFAULT false;
CREATE TABLE IF NOT EXISTS "Tabs" (
 "Id" uuid PRIMARY KEY, "OwnerId" uuid NOT NULL REFERENCES "Users"("Id"),
 "Song" text NOT NULL, "Revision" integer NOT NULL, "Hidden" boolean NOT NULL DEFAULT false
);
CREATE INDEX IF NOT EXISTS "IX_Tabs_Song" ON "Tabs"("Song");
CREATE TABLE IF NOT EXISTS "TabRevisions" (
 "TabId" uuid NOT NULL REFERENCES "Tabs"("Id") ON DELETE CASCADE,
 "Number" integer NOT NULL, "Title" text NOT NULL, "Tuning" text NOT NULL,
 "Capo" integer NOT NULL CHECK ("Capo" BETWEEN 0 AND 12), "Body" text NOT NULL,
 "Status" text NOT NULL CHECK ("Status" IN ('pending','approved','rejected')),
 "CreatedAt" timestamptz NOT NULL, PRIMARY KEY ("TabId", "Number")
);
CREATE TABLE IF NOT EXISTS "TabReports" (
 "Id" uuid PRIMARY KEY, "TabId" uuid NOT NULL REFERENCES "Tabs"("Id"),
 "ReporterId" uuid NOT NULL REFERENCES "Users"("Id"), "Reason" text NOT NULL,
 "Resolved" boolean NOT NULL DEFAULT false, "CreatedAt" timestamptz NOT NULL
);
CREATE TABLE IF NOT EXISTS "TabAudits" (
 "Id" uuid PRIMARY KEY, "ModeratorId" uuid NOT NULL REFERENCES "Users"("Id"),
 "TabId" uuid NOT NULL REFERENCES "Tabs"("Id"), "Action" text NOT NULL, "CreatedAt" timestamptz NOT NULL
);
CREATE TABLE IF NOT EXISTS "TabRatings" (
 "TabId" uuid NOT NULL REFERENCES "Tabs"("Id") ON DELETE CASCADE,
 "UserId" uuid NOT NULL REFERENCES "Users"("Id") ON DELETE CASCADE,
 "Value" integer NOT NULL CHECK ("Value" BETWEEN 1 AND 5),
 "CreatedAt" timestamptz NOT NULL, PRIMARY KEY ("TabId", "UserId")
);
CREATE INDEX IF NOT EXISTS "IX_TabRatings_TabId" ON "TabRatings"("TabId");
CREATE TABLE IF NOT EXISTS "TabComments" (
 "Id" uuid PRIMARY KEY, "TabId" uuid NOT NULL REFERENCES "Tabs"("Id") ON DELETE CASCADE,
 "AuthorId" uuid NOT NULL REFERENCES "Users"("Id"), "Body" text NOT NULL,
 "Hidden" boolean NOT NULL DEFAULT false, "CreatedAt" timestamptz NOT NULL
);
CREATE INDEX IF NOT EXISTS "IX_TabComments_TabId_CreatedAt" ON "TabComments"("TabId", "CreatedAt");
CREATE TABLE IF NOT EXISTS "TabCommentReports" (
 "Id" uuid PRIMARY KEY, "CommentId" uuid NOT NULL REFERENCES "TabComments"("Id") ON DELETE CASCADE,
 "ReporterId" uuid NOT NULL REFERENCES "Users"("Id"), "Reason" text NOT NULL,
 "Resolved" boolean NOT NULL DEFAULT false, "CreatedAt" timestamptz NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS "UX_TabCommentReports_Open" ON "TabCommentReports"("CommentId", "ReporterId") WHERE NOT "Resolved";
COMMIT;
