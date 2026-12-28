CREATE TYPE "public"."gift_recipient" AS ENUM('bride', 'groom');--> statement-breakpoint
CREATE TYPE "public"."gift_status" AS ENUM('planned', 'bought', 'packed');--> statement-breakpoint
CREATE TABLE "gifts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"wedding_id" uuid NOT NULL,
	"name" text NOT NULL,
	"recipient" "gift_recipient" NOT NULL,
	"status" "gift_status" DEFAULT 'planned' NOT NULL,
	"price" bigint,
	"url" text,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "gifts_price_check" CHECK ("gifts"."price" >= 0)
);
--> statement-breakpoint
CREATE TABLE "rundown_items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"wedding_id" uuid NOT NULL,
	"start_time" text NOT NULL,
	"end_time" text,
	"title" text NOT NULL,
	"person_in_charge" text,
	"location" text,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "weddings" ADD COLUMN "rundown_token" text;--> statement-breakpoint
ALTER TABLE "gifts" ADD CONSTRAINT "gifts_wedding_id_weddings_id_fk" FOREIGN KEY ("wedding_id") REFERENCES "public"."weddings"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rundown_items" ADD CONSTRAINT "rundown_items_wedding_id_weddings_id_fk" FOREIGN KEY ("wedding_id") REFERENCES "public"."weddings"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "gifts_wedding_idx" ON "gifts" USING btree ("wedding_id");--> statement-breakpoint
CREATE INDEX "rundown_items_wedding_idx" ON "rundown_items" USING btree ("wedding_id");--> statement-breakpoint
ALTER TABLE "weddings" ADD CONSTRAINT "weddings_rundown_token_unique" UNIQUE("rundown_token");