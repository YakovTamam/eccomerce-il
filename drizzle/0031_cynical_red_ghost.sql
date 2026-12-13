CREATE TABLE "marketing_assets" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"post_id" uuid,
	"kind" text NOT NULL,
	"url" text NOT NULL,
	"source" text DEFAULT 'manual' NOT NULL,
	"source_ref" text,
	"prompt" text,
	"selected" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "marketing_posts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"campaign" text NOT NULL,
	"date" date NOT NULL,
	"week" integer NOT NULL,
	"channel" text NOT NULL,
	"format" text NOT NULL,
	"goal" text NOT NULL,
	"audience" text DEFAULT '' NOT NULL,
	"title" text NOT NULL,
	"hook" text DEFAULT '' NOT NULL,
	"text" text DEFAULT '' NOT NULL,
	"cta" text DEFAULT '' NOT NULL,
	"metric_name" text DEFAULT '' NOT NULL,
	"metric_target" integer DEFAULT 0 NOT NULL,
	"metric_actual" integer,
	"visual" jsonb DEFAULT '{"type":"","prompts":[]}'::jsonb NOT NULL,
	"notes" text DEFAULT '' NOT NULL,
	"status" text DEFAULT 'draft' NOT NULL,
	"published_url" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "marketing_posts_campaign_slug_uq" UNIQUE("campaign","slug")
);
--> statement-breakpoint
ALTER TABLE "marketing_assets" ADD CONSTRAINT "marketing_assets_post_id_marketing_posts_id_fk" FOREIGN KEY ("post_id") REFERENCES "public"."marketing_posts"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "marketing_assets_post_idx" ON "marketing_assets" USING btree ("post_id");--> statement-breakpoint
CREATE INDEX "marketing_posts_date_idx" ON "marketing_posts" USING btree ("date");