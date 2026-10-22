-- Apply once to the configured PostgreSQL database before starting the API.
-- No startup schema mutation; review later schema changes as migrations.
BEGIN;
CREATE TABLE IF NOT EXISTS "Users" (
  "Id" uuid PRIMARY KEY,
  "GoogleSubject" varchar(255) NOT NULL UNIQUE,
  "DisplayName" varchar(100) NOT NULL,
  "CreatedAt" timestamptz NOT NULL
);
CREATE TABLE IF NOT EXISTS "Favorites" (
  "UserId" uuid NOT NULL REFERENCES "Users"("Id") ON DELETE CASCADE,
  "Kind" varchar(10) NOT NULL CHECK ("Kind" IN ('song','tuning')),
  "Target" varchar(200) NOT NULL,
  "CreatedAt" timestamptz NOT NULL,
  PRIMARY KEY ("UserId", "Kind", "Target")
);
COMMIT;
