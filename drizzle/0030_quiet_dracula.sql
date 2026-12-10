ALTER TABLE "chat_messages" ADD COLUMN "resolved_by" text;--> statement-breakpoint
ALTER TABLE "chat_messages" ADD COLUMN "department" text;--> statement-breakpoint
ALTER TABLE "chat_messages" ADD COLUMN "input_tokens" integer;--> statement-breakpoint
ALTER TABLE "chat_messages" ADD COLUMN "output_tokens" integer;--> statement-breakpoint
ALTER TABLE "chat_messages" ADD COLUMN "trigger_snippet" text;--> statement-breakpoint
CREATE INDEX "chat_messages_resolved_idx" ON "chat_messages" USING btree ("store_id","created_at","resolved_by");