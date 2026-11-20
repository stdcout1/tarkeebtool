CREATE TABLE "analyses" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"sentence_id" uuid NOT NULL,
	"graph" jsonb NOT NULL,
	"schema_version" integer NOT NULL,
	"status" text DEFAULT 'not_started' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "analyses_sentence_id_unique" UNIQUE("sentence_id"),
	CONSTRAINT "analyses_status_check" CHECK ("analyses"."status" in ('not_started', 'in_progress', 'complete'))
);
--> statement-breakpoint
CREATE TABLE "books" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"title" text NOT NULL,
	"title_ar" text,
	"source" text,
	"license" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "books_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "sentences" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"book_id" uuid NOT NULL,
	"position" integer NOT NULL,
	"text" text NOT NULL,
	"reference" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "sentences_book_position_unique" UNIQUE("book_id","position"),
	CONSTRAINT "sentences_position_positive" CHECK ("sentences"."position" >= 1)
);
--> statement-breakpoint
CREATE TABLE "vocab_isms" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"singular" text NOT NULL,
	"sound_plurals" text[] DEFAULT '{}'::text[] NOT NULL,
	"broken_plurals" text[] DEFAULT '{}'::text[] NOT NULL,
	"english" text DEFAULT '' NOT NULL,
	"root" text[] DEFAULT '{}'::text[] NOT NULL,
	"note" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "vocab_occurrences" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"sentence_id" uuid NOT NULL,
	"segment_id" text NOT NULL,
	"ism_id" uuid,
	"verb_id" uuid,
	"particle_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "vocab_occurrences_exactly_one_entry" CHECK (num_nonnulls("vocab_occurrences"."ism_id", "vocab_occurrences"."verb_id", "vocab_occurrences"."particle_id") = 1)
);
--> statement-breakpoint
CREATE TABLE "vocab_particles" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"particle" text NOT NULL,
	"meaning" text NOT NULL,
	"note" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "vocab_verbs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"past" text NOT NULL,
	"present" text NOT NULL,
	"masdars" text[] DEFAULT '{}'::text[] NOT NULL,
	"form_kind" text NOT NULL,
	"simple_pattern" smallint,
	"complex_form" smallint,
	"english" text DEFAULT '' NOT NULL,
	"root" text[] DEFAULT '{}'::text[] NOT NULL,
	"note" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "vocab_verbs_form_kind_check" CHECK ("vocab_verbs"."form_kind" in ('simple', 'complex')),
	CONSTRAINT "vocab_verbs_simple_pattern_range" CHECK ("vocab_verbs"."simple_pattern" between 1 and 6),
	CONSTRAINT "vocab_verbs_complex_form_range" CHECK ("vocab_verbs"."complex_form" between 2 and 10),
	CONSTRAINT "vocab_verbs_form_consistency" CHECK (("vocab_verbs"."form_kind" = 'simple' and "vocab_verbs"."simple_pattern" is not null and "vocab_verbs"."complex_form" is null)
       or ("vocab_verbs"."form_kind" = 'complex' and "vocab_verbs"."complex_form" is not null and "vocab_verbs"."simple_pattern" is null))
);
--> statement-breakpoint
ALTER TABLE "analyses" ADD CONSTRAINT "analyses_sentence_id_sentences_id_fk" FOREIGN KEY ("sentence_id") REFERENCES "public"."sentences"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sentences" ADD CONSTRAINT "sentences_book_id_books_id_fk" FOREIGN KEY ("book_id") REFERENCES "public"."books"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vocab_occurrences" ADD CONSTRAINT "vocab_occurrences_sentence_id_sentences_id_fk" FOREIGN KEY ("sentence_id") REFERENCES "public"."sentences"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vocab_occurrences" ADD CONSTRAINT "vocab_occurrences_ism_id_vocab_isms_id_fk" FOREIGN KEY ("ism_id") REFERENCES "public"."vocab_isms"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vocab_occurrences" ADD CONSTRAINT "vocab_occurrences_verb_id_vocab_verbs_id_fk" FOREIGN KEY ("verb_id") REFERENCES "public"."vocab_verbs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "vocab_occurrences" ADD CONSTRAINT "vocab_occurrences_particle_id_vocab_particles_id_fk" FOREIGN KEY ("particle_id") REFERENCES "public"."vocab_particles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "vocab_occurrences_sentence_idx" ON "vocab_occurrences" USING btree ("sentence_id");--> statement-breakpoint
CREATE INDEX "vocab_occurrences_ism_idx" ON "vocab_occurrences" USING btree ("ism_id");--> statement-breakpoint
CREATE INDEX "vocab_occurrences_verb_idx" ON "vocab_occurrences" USING btree ("verb_id");--> statement-breakpoint
CREATE INDEX "vocab_occurrences_particle_idx" ON "vocab_occurrences" USING btree ("particle_id");