-- A smaller copy of a product photo for the shop to show. The original upload is kept as it is; the copy is optional
-- (null until one is uploaded and checked), and the shop falls back to the original without one.
ALTER TABLE "media_assets" ADD COLUMN "display_object_key" text;--> statement-breakpoint
ALTER TABLE "media_assets" ADD COLUMN "display_byte_size" integer;
