CREATE TYPE "document_access_level" AS ENUM('organization', 'restricted');--> statement-breakpoint
CREATE TYPE "document_share_permission" AS ENUM('viewer', 'editor');--> statement-breakpoint
CREATE TABLE "document_share" (
	"id" text PRIMARY KEY,
	"document_id" text NOT NULL,
	"user_id" text NOT NULL,
	"permission" "document_share_permission" DEFAULT 'viewer'::"document_share_permission" NOT NULL,
	"shared_by_id" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "document" ADD COLUMN "access_level" "document_access_level" DEFAULT 'organization'::"document_access_level" NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "document_share_document_user_uidx" ON "document_share" ("document_id","user_id");--> statement-breakpoint
CREATE INDEX "document_share_user_idx" ON "document_share" ("user_id");--> statement-breakpoint
ALTER TABLE "document_share" ADD CONSTRAINT "document_share_document_id_document_id_fkey" FOREIGN KEY ("document_id") REFERENCES "document"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "document_share" ADD CONSTRAINT "document_share_user_id_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "document_share" ADD CONSTRAINT "document_share_shared_by_id_user_id_fkey" FOREIGN KEY ("shared_by_id") REFERENCES "user"("id") ON DELETE RESTRICT;