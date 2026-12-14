CREATE TABLE "articles" (
	"id" serial PRIMARY KEY NOT NULL,
	"reference" text NOT NULL,
	"designation" text NOT NULL,
	"famille" text DEFAULT 'profil' NOT NULL,
	"unite" text DEFAULT 'ml' NOT NULL,
	"dimension" text,
	"longueur_standard" numeric(10, 1) DEFAULT '6000.0',
	"poids_par_metre" numeric(12, 4) DEFAULT '0.0000',
	"prix_achat" numeric(14, 3) DEFAULT '0.000' NOT NULL,
	"prix_gros" numeric(14, 3) DEFAULT '0.000' NOT NULL,
	"prix_demi_gros" numeric(14, 3) DEFAULT '0.000' NOT NULL,
	"prix_detail" numeric(14, 3) DEFAULT '0.000' NOT NULL,
	"tva" numeric(5, 2) DEFAULT '19.00' NOT NULL,
	"seuil_min" numeric(14, 3) DEFAULT '0.000' NOT NULL,
	"emplacement" text,
	"actif" boolean DEFAULT true NOT NULL,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "clients" (
	"id" serial PRIMARY KEY NOT NULL,
	"code" text NOT NULL,
	"raison_sociale" text NOT NULL,
	"categorie" text DEFAULT 'menuiserie' NOT NULL,
	"niveau_prix" text DEFAULT 'demi_gros' NOT NULL,
	"matricule_fiscal" text,
	"adresse" text,
	"ville" text DEFAULT 'Djerba',
	"telephone" text,
	"email" text,
	"contact_nom" text,
	"conditions_paiement" integer DEFAULT 30 NOT NULL,
	"plafond_credit" numeric(14, 3) DEFAULT '0.000' NOT NULL,
	"notes" text,
	"actif" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "cut_orders" (
	"id" serial PRIMARY KEY NOT NULL,
	"numero" text NOT NULL,
	"date" date NOT NULL,
	"statut" text DEFAULT 'a_faire' NOT NULL,
	"article_id" integer NOT NULL,
	"warehouse_id" integer NOT NULL,
	"client_id" integer,
	"document_id" integer,
	"longueur_barre" numeric(10, 1) DEFAULT '6000.0' NOT NULL,
	"marge_chute" numeric(6, 2) DEFAULT '10.00' NOT NULL,
	"nombre_barres" integer DEFAULT 0 NOT NULL,
	"operateur" text,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "cut_pieces" (
	"id" serial PRIMARY KEY NOT NULL,
	"cut_order_id" integer NOT NULL,
	"designation" text NOT NULL,
	"longueur" numeric(10, 1) DEFAULT '0.0' NOT NULL,
	"largeur" numeric(10, 1),
	"quantite" integer DEFAULT 1 NOT NULL,
	"poids" numeric(14, 3) DEFAULT '0.000' NOT NULL,
	"ordre" integer DEFAULT 1 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "document_lines" (
	"id" serial PRIMARY KEY NOT NULL,
	"document_id" integer NOT NULL,
	"position" integer DEFAULT 1 NOT NULL,
	"article_id" integer,
	"reference" text,
	"designation" text NOT NULL,
	"unite" text DEFAULT 'pièce' NOT NULL,
	"dimension" text,
	"longueur" numeric(10, 1),
	"largeur" numeric(10, 1),
	"nombre" numeric(12, 3),
	"sur_mesure" boolean DEFAULT false NOT NULL,
	"quantite" numeric(14, 3) DEFAULT '0.000' NOT NULL,
	"poids" numeric(14, 3) DEFAULT '0.000' NOT NULL,
	"prix_unitaire" numeric(14, 3) DEFAULT '0.000' NOT NULL,
	"remise_pct" numeric(6, 2) DEFAULT '0.00' NOT NULL,
	"tva" numeric(5, 2) DEFAULT '19.00' NOT NULL,
	"total_ht" numeric(14, 3) DEFAULT '0.000' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "document_sequences" (
	"id" serial PRIMARY KEY NOT NULL,
	"document_type" text NOT NULL,
	"year" integer NOT NULL,
	"last_number" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "documents" (
	"id" serial PRIMARY KEY NOT NULL,
	"type" text NOT NULL,
	"numero" text NOT NULL,
	"date" date NOT NULL,
	"date_echeance" date,
	"date_validite" date,
	"client_id" integer,
	"supplier_id" integer,
	"warehouse_id" integer,
	"reference_externe" text,
	"statut" text DEFAULT 'brouillon' NOT NULL,
	"source_document_id" integer,
	"remise_globale_pct" numeric(6, 2) DEFAULT '0.00' NOT NULL,
	"total_ht" numeric(14, 3) DEFAULT '0.000' NOT NULL,
	"total_remise" numeric(14, 3) DEFAULT '0.000' NOT NULL,
	"total_tva" numeric(14, 3) DEFAULT '0.000' NOT NULL,
	"timbre" numeric(10, 3) DEFAULT '0.000' NOT NULL,
	"total_ttc" numeric(14, 3) DEFAULT '0.000' NOT NULL,
	"total_paye" numeric(14, 3) DEFAULT '0.000' NOT NULL,
	"total_poids" numeric(14, 3) DEFAULT '0.000' NOT NULL,
	"stock_applied" boolean DEFAULT false NOT NULL,
	"notes" text,
	"conditions" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "inventory_lines" (
	"id" serial PRIMARY KEY NOT NULL,
	"session_id" integer NOT NULL,
	"article_id" integer NOT NULL,
	"quantite_theorique" numeric(14, 3) DEFAULT '0.000' NOT NULL,
	"quantite_physique" numeric(14, 3) DEFAULT '0.000' NOT NULL,
	"ecart" numeric(14, 3) DEFAULT '0.000' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "inventory_sessions" (
	"id" serial PRIMARY KEY NOT NULL,
	"reference" text NOT NULL,
	"warehouse_id" integer NOT NULL,
	"date" date NOT NULL,
	"statut" text DEFAULT 'brouillon' NOT NULL,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "offcuts" (
	"id" serial PRIMARY KEY NOT NULL,
	"article_id" integer NOT NULL,
	"warehouse_id" integer NOT NULL,
	"longueur" numeric(10, 1) DEFAULT '0.0' NOT NULL,
	"largeur" numeric(10, 1),
	"quantite" integer DEFAULT 1 NOT NULL,
	"statut" text DEFAULT 'disponible' NOT NULL,
	"origine" text,
	"cut_order_id" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "payments" (
	"id" serial PRIMARY KEY NOT NULL,
	"date" date NOT NULL,
	"sens" text DEFAULT 'encaissement' NOT NULL,
	"mode" text DEFAULT 'espece' NOT NULL,
	"montant" numeric(14, 3) DEFAULT '0.000' NOT NULL,
	"client_id" integer,
	"supplier_id" integer,
	"document_id" integer,
	"reference" text,
	"echeance" date,
	"statut" text DEFAULT 'encaisse' NOT NULL,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "price_history" (
	"id" serial PRIMARY KEY NOT NULL,
	"article_id" integer NOT NULL,
	"niveau" text DEFAULT 'detail' NOT NULL,
	"ancien_prix" numeric(14, 3) DEFAULT '0.000' NOT NULL,
	"nouveau_prix" numeric(14, 3) DEFAULT '0.000' NOT NULL,
	"motif" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "settings" (
	"id" integer PRIMARY KEY DEFAULT 1 NOT NULL,
	"company_name" text DEFAULT 'Contoir Djerba Aluminium' NOT NULL,
	"legal_form" text DEFAULT 'SARL',
	"address" text DEFAULT 'Zone industrielle, Houmt Souk',
	"city" text DEFAULT 'Djerba',
	"postal_code" text DEFAULT '4180',
	"country" text DEFAULT 'Tunisie',
	"phone" text DEFAULT '+216 75 650 000',
	"email" text DEFAULT 'contact@contoirdjerba.tn',
	"website" text DEFAULT 'www.contoirdjerba.tn',
	"matricule_fiscal" text DEFAULT '1234567/A/M/000',
	"rc" text DEFAULT 'B0123452026',
	"rib" text DEFAULT '08 123 00123456789 45',
	"bank" text DEFAULT 'BIAT — Agence Djerba',
	"tva_default" numeric(5, 2) DEFAULT '19.00' NOT NULL,
	"timbre_fiscal" numeric(10, 3) DEFAULT '1.000' NOT NULL,
	"payment_terms_days" integer DEFAULT 30 NOT NULL,
	"cut_waste_margin" numeric(6, 2) DEFAULT '10.00' NOT NULL,
	"legal_mentions" text DEFAULT 'Facture à régler selon les conditions convenues. Tout retard de paiement entraîne des pénalités de retard conformément à la réglementation en vigueur.',
	"numbering" jsonb DEFAULT '{"devis":{"prefix":"DEV","padding":4},"commande_client":{"prefix":"BC","padding":4},"bl":{"prefix":"BL","padding":4},"facture":{"prefix":"FAC","padding":4},"avoir":{"prefix":"AV","padding":4},"demande_achat":{"prefix":"DA","padding":4},"commande_fournisseur":{"prefix":"CF","padding":4},"reception":{"prefix":"BR","padding":4},"facture_fournisseur":{"prefix":"FF","padding":4}}'::jsonb NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "stock" (
	"id" serial PRIMARY KEY NOT NULL,
	"article_id" integer NOT NULL,
	"warehouse_id" integer NOT NULL,
	"quantite" numeric(14, 3) DEFAULT '0.000' NOT NULL,
	"quantite_reservee" numeric(14, 3) DEFAULT '0.000' NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "stock_movements" (
	"id" serial PRIMARY KEY NOT NULL,
	"date" date NOT NULL,
	"type" text NOT NULL,
	"article_id" integer NOT NULL,
	"warehouse_id" integer NOT NULL,
	"warehouse_dest_id" integer,
	"quantite" numeric(14, 3) DEFAULT '0.000' NOT NULL,
	"prix_unitaire" numeric(14, 3) DEFAULT '0.000' NOT NULL,
	"motif" text,
	"document_ref" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "suppliers" (
	"id" serial PRIMARY KEY NOT NULL,
	"code" text NOT NULL,
	"raison_sociale" text NOT NULL,
	"matricule_fiscal" text,
	"adresse" text,
	"ville" text,
	"telephone" text,
	"email" text,
	"contact_nom" text,
	"delai_livraison" integer DEFAULT 15 NOT NULL,
	"conditions_achat" text DEFAULT 'Paiement à 30 jours fin de mois',
	"notes" text,
	"actif" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "warehouses" (
	"id" serial PRIMARY KEY NOT NULL,
	"code" text NOT NULL,
	"nom" text NOT NULL,
	"type" text DEFAULT 'entrepot' NOT NULL,
	"adresse" text,
	"actif" boolean DEFAULT true NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX "doc_seq_type_year_idx" ON "document_sequences" USING btree ("document_type","year");--> statement-breakpoint
CREATE UNIQUE INDEX "stock_article_warehouse_idx" ON "stock" USING btree ("article_id","warehouse_id");