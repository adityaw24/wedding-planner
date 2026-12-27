CREATE TABLE "invitation_links" (
	"wedding_id" uuid PRIMARY KEY NOT NULL,
	"url" text NOT NULL,
	"sealed_key" text NOT NULL,
	"synced_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "guests" ADD COLUMN "invitation_id" uuid;--> statement-breakpoint
ALTER TABLE "guests" ADD COLUMN "rsvp_count" integer;--> statement-breakpoint
ALTER TABLE "guests" ADD COLUMN "checked_in_count" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "invitation_links" ADD CONSTRAINT "invitation_links_wedding_id_weddings_id_fk" FOREIGN KEY ("wedding_id") REFERENCES "public"."weddings"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "guests_invitation_idx" ON "guests" USING btree ("wedding_id","invitation_id");