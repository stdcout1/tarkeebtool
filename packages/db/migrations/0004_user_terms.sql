CREATE TABLE "user_terms" (
	"id" text PRIMARY KEY NOT NULL,
	"kind" text NOT NULL,
	"ar" text NOT NULL,
	"en" text,
	"family" text,
	"case" text,
	"parents" text[] DEFAULT '{}'::text[] NOT NULL,
	"parent" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "user_terms_kind_check" CHECK ("user_terms"."kind" in ('role', 'cx', 'class')),
	CONSTRAINT "user_terms_id_check" CHECK ("user_terms"."id" ~ '^user/(role|cx|class)/[a-z0-9_]+$'),
	CONSTRAINT "user_terms_id_kind" CHECK (split_part("user_terms"."id", '/', 2) = "user_terms"."kind")
);
