ALTER TABLE "payment_accounts" ALTER COLUMN "terminal_number" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "payment_accounts" ALTER COLUMN "api_name_encrypted" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "payment_accounts" ADD COLUMN "public_ref" text;--> statement-breakpoint
UPDATE "payment_accounts" SET "public_ref" = coalesce("terminal_number", '');--> statement-breakpoint
ALTER TABLE "payment_accounts" ALTER COLUMN "public_ref" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "payment_accounts" ADD COLUMN "credentials_encrypted" text;