CREATE TABLE "revoked_sessions" (
	"signature" text PRIMARY KEY NOT NULL,
	"revoked_at" timestamp with time zone DEFAULT now() NOT NULL
);
