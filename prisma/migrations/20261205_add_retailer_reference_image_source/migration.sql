ALTER TABLE "CatalogImageImportJob" DROP CONSTRAINT "CatalogImageImportJob_license";
ALTER TABLE "CatalogImageImportJob" ADD CONSTRAINT "CatalogImageImportJob_license" CHECK (license IN ('OFF_CC_BY_SA_3_0','RETAILER_REFERENCE'));
