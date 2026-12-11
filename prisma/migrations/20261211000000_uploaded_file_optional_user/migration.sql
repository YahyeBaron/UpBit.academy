-- Plan 3.5 (H-3): uploads made with an admin-panel login have no student account. Relaxes NOT NULL only.
ALTER TABLE "UploadedFile" ALTER COLUMN "userId" DROP NOT NULL;
