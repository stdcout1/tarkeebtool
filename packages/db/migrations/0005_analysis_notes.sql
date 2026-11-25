CREATE TABLE "analysis_notes" (
	"sentence_id" uuid NOT NULL,
	"node_id" text NOT NULL,
	"text" text DEFAULT '' NOT NULL,
	"highlight" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "analysis_notes_sentence_id_node_id_pk" PRIMARY KEY("sentence_id","node_id")
);
--> statement-breakpoint
ALTER TABLE "analysis_notes" ADD CONSTRAINT "analysis_notes_sentence_id_sentences_id_fk" FOREIGN KEY ("sentence_id") REFERENCES "public"."sentences"("id") ON DELETE cascade ON UPDATE no action;