ALTER TABLE "CatalogImageImportJob" DROP CONSTRAINT "CatalogImageImportJob_scope";
ALTER TABLE "CatalogImageImportJob" ADD CONSTRAINT "CatalogImageImportJob_scope" CHECK ("productId" ~ '^wt26-[0-9]{4}$');
