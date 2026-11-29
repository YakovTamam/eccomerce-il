ALTER TABLE "store_domains" ADD COLUMN "verification_token" text;--> statement-breakpoint
ALTER TABLE "store_domains" ADD COLUMN "last_checked_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "store_domains" ADD COLUMN "last_error" text;--> statement-breakpoint
ALTER TABLE "store_domains" ADD COLUMN "created_at" timestamp with time zone DEFAULT now() NOT NULL;