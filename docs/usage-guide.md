# StockPilot usage guide

Use the root [README](../README.md) for installation, configuration, database setup, run/test commands and troubleshooting.

1. On first launch create your manager account. Open Settings to add staff or another manager. Each person should use their own account; only managers can change access.
2. Open Inventory → Add product. Enter a unique SKU, name, category, price, opening quantity and reorder threshold. Edit the product to associate suppliers. Discontinue an unused product to preserve its historical records.
3. Review Low stock or Out of stock. Use Adjust stock for corrections and enter the reason. Stock movements shows quantities, actor and references. Negative adjustments cannot exceed stock on hand.
4. Create a customer, then Sales orders → Create order. Choose the customer, products and quantities; confirm once. The detail page is your confirmation. Insufficient stock leaves the entire order unchanged. Managers may cancel a confirmed order once to restore stock.
5. Create a supplier and associate products. Create a purchase order using that supplier's associated products. A pending purchase does not increase stock. On delivery, choose Receive goods to receive the whole order. Cancel undelivered pending orders when appropriate.
6. Use Overview for sales totals and top products. Reports accepts inclusive UTC dates and provides inventory movements and sales summaries. Print from the browser or export CSV. Values use current product prices; sales exclude currently cancelled orders.
7. Combine inventory category, supplier, price and stock filters, or order customer, date, amount and status filters. Choose 10/25/50 rows per page. Export includes every filtered match, not just the current page.
8. Managers can download a backup. Store it privately because it contains contact data and password hashes. To restore, select the unmodified file and type RESTORE. Validation runs first; a safety copy of the previous database is saved before replacement. Everyone signs in again after successful restore.
9. Review Audit log for important changes and exports. Change your password in Settings; doing so signs out all your sessions. Sign out when finished.

The UI is responsive; on a narrow screen use the navigation toggle and scroll wide tables horizontally. Form errors describe what to correct. Reopen the relevant form and submit corrected values. There is no payment, shipping, multi-warehouse or partial receipt workflow.
