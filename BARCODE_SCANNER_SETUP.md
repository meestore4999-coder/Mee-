# MEE Barcode Scanner Workflow

## Supported scanner mode

MEE uses the standard USB / wireless HID keyboard-wedge mode. The scanner types the barcode as keystrokes and sends **Enter** as its suffix/terminator.

## Cashier workflow

1. Sign in to MEE and keep the application open in the browser.
2. Scan a registered product barcode from any page. The application resolves the exact active product and its source store.
3. The Billing workspace opens automatically and adds the scanned item to a new/current bill.
4. Repeat scans of the same product increase its quantity by one.
5. A Bartan & Hardware product scanned by a Super Admin is routed to Mahesh Electrical Central Billing while its Bartan source-store ID is retained for stock deduction and reporting.
6. Electrical products open Electrical billing. Clothes products open Clothes Store billing. Store Admin users are restricted by their assigned-store access.

## Important behaviour

- If the same barcode is assigned to products in multiple accessible stores and the active store does not uniquely resolve it, MEE reports the duplicate rather than selecting the wrong product.
- If a bill already contains products for a different, incompatible store, MEE does not mix those products. Save or clear the current bill before scanning the other store's product.
- An unknown or inactive barcode is reported; it does not create a manual product line.
- After **Save Draft Bill** or **Generate Final Tax Invoice** succeeds, the Create Bill dialog closes automatically. Validation, stock, or database errors keep it open so the cashier can correct the issue.

## Scanner configuration

Set the scanner to USB HID / keyboard mode, enable the Enter suffix, and disable any prefix if possible. No special serial-port driver or browser extension is required for keyboard-wedge scanners.
