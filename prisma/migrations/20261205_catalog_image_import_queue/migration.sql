CREATE TABLE IF NOT EXISTS "CatalogImageImportJob" (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 "productId" text NOT NULL REFERENCES "Product"(id),
 barcode text NOT NULL,
 "sourceUrl" text NOT NULL,
 "license" text NOT NULL,
 status text NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING','PROCESSING','DONE','FAILED')),
 attempts integer NOT NULL DEFAULT 0,
 "cloudinaryUrl" text,
 error text,
 "createdAt" timestamptz NOT NULL DEFAULT now(),
 "updatedAt" timestamptz NOT NULL DEFAULT now(),
 CONSTRAINT "CatalogImageImportJob_source_unique" UNIQUE ("productId","sourceUrl"),
 CONSTRAINT "CatalogImageImportJob_license" CHECK (license IN ('OFF_CC_BY_SA_3_0')),
 CONSTRAINT "CatalogImageImportJob_scope" CHECK ("productId" ~ '^wt26-0(0[0-9][0-9]|1[01][0-9]|120)$')
);
CREATE INDEX IF NOT EXISTS "CatalogImageImportJob_status_createdAt_idx" ON "CatalogImageImportJob" (status,"createdAt");