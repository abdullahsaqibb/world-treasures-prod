# World Treasures — production Cloudinary image import queue

## Purpose
Import real, barcode-matched product pack images directly into **production Cloudinary** and attach the returned Cloudinary asset URL to the correct product without manually opening the admin browser.

**Production only:** GitHub `main`, Vercel `www.worldtreasures.co.za`, Neon `round-river-52997667`. Preserve existing publication status, inventory, prices, checkout, 15 original listings, SEO and storefront design.

## Architecture
- Production table `"CatalogImageImportJob"` (migration: `20261205_catalog_image_import_queue`) stores one row per product/source image. It accepts only `wt26-0001` through `wt26-0120` (the initial 120).
- `POST /api/internal/catalog-images/import` accepts JSON `{"jobId":"<UUID from Neon queue>"}` and performs **only that pre-approved queued job**. The random UUID is a one-use capability for a job; the endpoint cannot create or modify a job.
- `GET /api/internal/catalog-images/import` is restricted to Vercel's existing `CRON_SECRET` Bearer token and processes up to 5 pending jobs as a daily fallback, configured in `vercel.json`. The Vercel team uses Hobby, where cron frequency is daily.
- The server uses existing `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` **only server-side**. Never put these secrets in GitHub, scripts, issue comments, chat, browser or SQL.
- The worker checks the product is unverified and eligible, checks that source barcode matches the exact Open Food Facts image URL, validates a restricted HTTPS host, MIME, image file signature and 8 MB maximum, downloads the file and submits signed bytes to Cloudinary. It then atomically links the Cloudinary URL via `ProductImage`, records `DONE`, and invalidates product catalog paths.
- Existing direct Open Food Facts image records are **replaced** with Cloudinary URLs, retaining the original source URL in alt text so the product page can continue to show CC BY-SA attribution. If no image exists, a new image record is inserted. If a different image already exists, it refuses to override it.
- On failure the job is marked `FAILED` with a reason and does not publish the product. Inspect and repair the cause before requeueing. Cloudinary uploads that fail after remote upload but before database association are recorded in the job's `cloudinaryUrl` when available; reconcile manually before retrying.

## Staging a single validated product image (ChatGPT via Neon connector)
Only stage photos for which the **barcode and packaging match**, and a permitted license exists. Current worker supports genuine Open Food Facts contributor photos under CC BY-SA 3.0.

```sql
INSERT INTO "CatalogImageImportJob"
  ("productId",barcode,"sourceUrl","license")
VALUES
  ('wt26-0040','8593893781412',
   'https://images.openfoodfacts.org/images/products/859/389/378/1412/front_en.20.400.jpg',
   'OFF_CC_BY_SA_3_0')
ON CONFLICT ("productId","sourceUrl") DO NOTHING
RETURNING id,"productId",status;
```

Use the returned UUID to call:

```bash
curl -fsS -X POST 'https://www.worldtreasures.co.za/api/internal/catalog-images/import' \
  -H 'Content-Type: application/json' \
  --data '{"jobId":"REPLACE_WITH_REAL_QUEUED_UUID"}'
```

Run using Vercel Sandbox desktop shell via connected Vercel tool, not the limited web retrieval environment. Don't post any job UUID publicly before executing it. HTTP 200 with `status:"DONE"` confirms the worker finished but still verify in Neon and confirm Cloudinary image HTTP 200.

## Status queries
```sql
SELECT status,count(*) FROM "CatalogImageImportJob" GROUP BY status;
SELECT "productId",status,"cloudinaryUrl",error
FROM "CatalogImageImportJob" ORDER BY "createdAt" DESC LIMIT 30;
SELECT count(*) FROM "Product" p
WHERE EXISTS(SELECT 1 FROM "ProductImage" i WHERE i."productId"=p.id);
```

## Important limitations
- The worker deliberately **does not** scrape arbitrary retailer pages, use unknown-license photos, fabricate packaging, alter images, auto-publish drafts, or change product/variant data.
- Product ID must exist and match the audited source workbook. `wt26-0032`, `wt26-0050` and `wt26-0114` were previously excluded pending review.
- Source-photo permission and visual match remain important: barcode alone can point to older or different editions. Inspect actual package before staging.
- The daily cron is a resilience fallback, not the fast production throughput route. For fast sequential batches of 10, stage jobs and invoke on-demand from the Vercel-connected sandbox.
- Track exact counts and blockers in GitHub issue #28. Do not confuse `DONE` queue jobs (uploads, including migrations of previously imaged products) with increases in the number of products pictured.
