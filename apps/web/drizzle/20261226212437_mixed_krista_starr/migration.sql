ALTER TABLE "document_version" ADD COLUMN "name" text;--> statement-breakpoint
ALTER TABLE "document_version" ADD COLUMN "mime_type" text;--> statement-breakpoint
UPDATE "document_version" AS version SET "name" = document."name", "mime_type" = document."mime_type" FROM "document" WHERE document."id" = version."document_id";--> statement-breakpoint
UPDATE "document_version" SET "name" = 'Legacy version ' || "version" WHERE "name" IS NULL;--> statement-breakpoint
ALTER TABLE "document_version" ALTER COLUMN "name" SET NOT NULL;--> statement-breakpoint
INSERT INTO "document_version" ("id", "document_id", "version", "name", "mime_type", "storage_key", "size", "checksum", "created_by_id") SELECT gen_random_uuid()::text, document."id", 1, document."name", document."mime_type", document."storage_key", document."size", document."checksum", document."uploaded_by_id" FROM "document" WHERE NOT EXISTS (SELECT 1 FROM "document_version" WHERE "document_version"."document_id" = document."id");