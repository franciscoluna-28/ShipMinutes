ALTER TABLE "reports" ADD COLUMN "commits_scanned" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "reports" ADD COLUMN "files_touched" integer DEFAULT 0 NOT NULL;