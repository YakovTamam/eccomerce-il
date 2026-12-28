CREATE TABLE "demo_rooms" (
	"code" text PRIMARY KEY NOT NULL,
	"state" jsonb,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
