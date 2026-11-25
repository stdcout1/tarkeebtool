-- Analyses saved before the tarkīb spec model (schema_version 1: words + phrases + dep→head
-- edges) are not converted: the user asked to delete them (docs/decisions.md, 2026-11-25).
-- Their vocab occurrences point at old segment ids, so they go too; vocab entries stay.
DELETE FROM "vocab_occurrences" WHERE "sentence_id" IN (SELECT "sentence_id" FROM "analyses" WHERE "schema_version" = 1);--> statement-breakpoint
DELETE FROM "analyses" WHERE "schema_version" = 1;
