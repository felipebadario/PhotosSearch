CREATE TABLE "brand_profiles" (
	"organization_id" text PRIMARY KEY NOT NULL,
	"logo" text,
	"tagline" text,
	"instagram" text,
	"whatsapp" text,
	"website" text,
	"email" text,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "collection_pages" (
	"collection_id" text PRIMARY KEY NOT NULL,
	"organization_id" text NOT NULL,
	"welcome" text,
	"location" text,
	"accent" text DEFAULT 'indigo' NOT NULL,
	"gallery_password" text,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "brand_profiles" ADD CONSTRAINT "brand_profiles_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "collection_pages" ADD CONSTRAINT "collection_pages_collection_id_collections_id_fk" FOREIGN KEY ("collection_id") REFERENCES "public"."collections"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "collection_pages" ADD CONSTRAINT "collection_pages_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "collection_pages_org_idx" ON "collection_pages" USING btree ("organization_id");