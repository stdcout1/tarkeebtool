-- Registry rename: role/harf_radd and class/harf_radd (حرف ردع) become harf_rada. The old slug
-- read as الردّ; the term is الردع. Rewrites the IDs wherever stored documents carry them.
UPDATE "analyses" SET "graph" = replace(replace("graph"::text, 'role/harf_radd', 'role/harf_rada'), 'class/harf_radd', 'class/harf_rada')::jsonb WHERE "graph"::text LIKE '%harf_radd%';--> statement-breakpoint
UPDATE "starting_analyses" SET "graph" = replace(replace("graph"::text, 'role/harf_radd', 'role/harf_rada'), 'class/harf_radd', 'class/harf_rada')::jsonb WHERE "graph"::text LIKE '%harf_radd%';--> statement-breakpoint
UPDATE "analysis_ops" SET "op" = replace(replace("op"::text, 'role/harf_radd', 'role/harf_rada'), 'class/harf_radd', 'class/harf_rada')::jsonb, "inverse" = replace(replace("inverse"::text, 'role/harf_radd', 'role/harf_rada'), 'class/harf_radd', 'class/harf_rada')::jsonb WHERE "op"::text LIKE '%harf_radd%' OR "inverse"::text LIKE '%harf_radd%';--> statement-breakpoint
UPDATE "user_terms" SET "parent" = 'class/harf_rada' WHERE "parent" = 'class/harf_radd';
