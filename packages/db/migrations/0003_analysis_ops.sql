CREATE TABLE "analysis_ops" (
	"analysis_id" uuid NOT NULL,
	"seq" integer NOT NULL,
	"kind" text NOT NULL,
	"op" jsonb NOT NULL,
	"inverse" jsonb NOT NULL,
	"at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "analysis_ops_analysis_id_seq_pk" PRIMARY KEY("analysis_id","seq"),
	CONSTRAINT "analysis_ops_kind_check" CHECK ("analysis_ops"."kind" in ('do', 'undo', 'redo'))
);
--> statement-breakpoint
ALTER TABLE "analysis_ops" ADD CONSTRAINT "analysis_ops_analysis_id_analyses_id_fk" FOREIGN KEY ("analysis_id") REFERENCES "public"."analyses"("id") ON DELETE cascade ON UPDATE no action;