CREATE TABLE IF NOT EXISTS "CatalogSourceBarcode" (
 "productId" text PRIMARY KEY REFERENCES "Product"(id),
 barcode text NOT NULL,
 "sourceName" text NOT NULL,
 "sourceSku" text,
 "supplierName" text,
 "createdAt" timestamptz DEFAULT now()
);
