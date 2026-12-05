# MEE Central Billing — implementation notes

## Billing model
- Mahesh Electronics & Electronics is the central billing store.
- Central billing catalog includes active products from the Electrical store and Mahesh Bartan & Hardware Store.
- Every invoice remains owned by the Electrical billing store, while each invoice item stores its actual `source_store_id`.
- Final/draft inventory movements and draft stock reservations are applied to the source store that owns the product.
- Mahesh Clothes Store remains independent and uses the existing `create_mee_invoice` workflow.
- Direct final invoice creation against the Bartan store is blocked; Bartan final bills must be issued through the Electrical central billing workflow.
- Store admins are not allowed to use the central billing catalog or central invoice RPC. Super Admin can use the central workflow.

## Store data inspected
- Mahesh Electronics & Electronics: 123 active products.
- Mahesh Bartan & Hardware Store: 382 active products.
- Mahesh Clothes Store: 0 active products.
- Total central billing catalog: 505 products.
- Existing invoice rows: 22, all drafts at the time of verification. Existing invoice-item source attribution backfilled with 0 missing source IDs and 0 source-store mismatches.

## Supabase
Project: `amofujybwfyjesbuiesc` (Mee Store account).
Migrations applied: `20261205122457` through `20261205124023` for central billing schema, store access, invoice guards, source attribution, catalog correction, item RLS, and store sales summary.
No existing products, invoices, customers, or stock quantities were merged or moved between stores.

## Verification notes
- Super Admin central catalog RPC returned 505 products.
- Store-admin access to central catalog was rejected by the central billing authorization check.
- Direct Bartan final billing was rejected with: `Bartan Store final bills must be issued from Mahesh Electrical Central Billing`.
- Invoice-item source backfill check: 0 missing source IDs; 0 mismatches against existing invoice store IDs.
- Source-store sales summary currently returns no finalized sales because all 22 existing invoices were drafts at verification time.
- TypeScript transpilation passed for changed TS/TSX files. Full `tsc --noEmit` and Next build were not completed because npm dependency installation timed out and type packages were unavailable in the workspace.
