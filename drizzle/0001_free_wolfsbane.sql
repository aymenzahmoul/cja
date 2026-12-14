CREATE TABLE "cash_sessions" (
	"id" serial PRIMARY KEY NOT NULL,
	"date" date NOT NULL,
	"user_id" integer,
	"fond_caisse" numeric(14, 3) DEFAULT '0.000' NOT NULL,
	"total_entrees" numeric(14, 3) DEFAULT '0.000' NOT NULL,
	"total_sorties" numeric(14, 3) DEFAULT '0.000' NOT NULL,
	"solde_compte" numeric(14, 3) DEFAULT '0.000' NOT NULL,
	"statut" text DEFAULT 'ouverte' NOT NULL,
	"notes" text,
	"closed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" serial PRIMARY KEY NOT NULL,
	"nom" text NOT NULL,
	"email" text NOT NULL,
	"password_hash" text NOT NULL,
	"role" text DEFAULT 'vendeur' NOT NULL,
	"telephone" text,
	"initials" text,
	"actif" boolean DEFAULT true NOT NULL,
	"dernier_acces" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "articles" ADD COLUMN "code_barres" text;--> statement-breakpoint
ALTER TABLE "articles" ADD COLUMN "marque" text;--> statement-breakpoint
ALTER TABLE "articles" ADD COLUMN "image_url" text;