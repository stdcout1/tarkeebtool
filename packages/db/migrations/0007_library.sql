CREATE TABLE "reading_positions" (
	"user_id" uuid NOT NULL,
	"book_id" uuid NOT NULL,
	"position" integer NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "reading_positions_user_id_book_id_pk" PRIMARY KEY("user_id","book_id"),
	CONSTRAINT "reading_positions_position_positive" CHECK ("reading_positions"."position" >= 1)
);
--> statement-breakpoint
ALTER TABLE "books" ADD COLUMN "short_title" text;--> statement-breakpoint
ALTER TABLE "books" ADD COLUMN "author" text;--> statement-breakpoint
ALTER TABLE "books" ADD COLUMN "sort_order" integer DEFAULT 100 NOT NULL;--> statement-breakpoint
ALTER TABLE "books" ADD COLUMN "contents" jsonb;--> statement-breakpoint
ALTER TABLE "reading_positions" ADD CONSTRAINT "reading_positions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reading_positions" ADD CONSTRAINT "reading_positions_book_id_books_id_fk" FOREIGN KEY ("book_id") REFERENCES "public"."books"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
-- Added by hand: each learner's latest-edited analysis in a book becomes where they are in it.
INSERT INTO "reading_positions" ("user_id", "book_id", "position", "updated_at")
SELECT DISTINCT ON (a."user_id", s."book_id") a."user_id", s."book_id", s."position", a."updated_at"
FROM "analyses" a JOIN "sentences" s ON s."id" = a."sentence_id"
ORDER BY a."user_id", s."book_id", a."updated_at" DESC;
