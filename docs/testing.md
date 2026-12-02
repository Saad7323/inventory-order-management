# Requirements and verification

The IDs match the submitted midsemester SRS. Setup and test commands are maintained only in the root [README](../README.md). `npm run test:evidence` produces real TAP output, browser output and an execution manifest under `output/final-evidence/`; CI uploads these with screenshots/traces. A nonzero suite result fails the command and CI. Never reuse a passing log after changing the demonstrated code.

## Requirement traceability

| Requirement | Implementation | Verification source / behavior |
| --- | --- | --- |
| FR-01 Catalogue | src/inventory.js | inventory.test.js: add, edit, discontinue; services: rejected writes |
| FR-02 Movements | src/inventory.js | services: opening balances, signed adjustments; FINAL-04/05 |
| FR-03 Alerts | src/queries.js, src/ui.js, views/index.ejs | server: combined low-stock filter; browser: inventory controls |
| FR-04 Sales | src/orders.js | orders.test.js: confirmation, insufficient stock, duplicate lines; FINAL-04 |
| FR-05 Cancellation | src/orders.js | services: double restore, discontinued products, rollback; server cancellation; browser customer/order flow |
| FR-06 Analytics | src/queries.js | services: date boundaries and sales trends; browser sales total |
| FR-07 Reports | src/queries.js | services: opening/closing reconstruction and date boundaries; server report rendering |
| FR-08 CSV | src/queries.js, src/server.js | services: formula/quote escaping; server: export across pages; browser download |
| FR-09 Customers | src/contacts.js | services: contact edits preserve history; browser customer workflow |
| FR-10 Suppliers | src/contacts.js | services: association validation; browser supplier/purchase flow |
| FR-11 Purchases | src/purchasing.js | services: receipt, cancellation, duplicate rejection; FINAL-05 |
| FR-12 Authentication | src/auth.js | server: setup, logout, throttling; services: hashing; FINAL-07 |
| FR-13 Permissions | src/auth.js, src/server.js | server: staff forbidden routes and session revocation; browser staff restrictions |
| FR-14 Search | src/queries.js | server: combined filters; FINAL-02 |
| FR-15 Pagination | src/queries.js | server: page clamping and filtered export; FINAL-09 |
| FR-16 Recovery | src/backup.js | services: roundtrip and invalid backups; server/browser restore; FINAL-03/06 |
| FR-17 Audit | src/audit.js | services: roundtrip and rejected writes; FINAL-05 rollback |
| NFR-01 Integrity | transaction-owning domain modules | failed order/cancellation/receipt tests; FINAL-04/05 |
| NFR-02 Security | src/auth.js, src/validation.js | hashing, RBAC, CSRF, throttling, CSV tests; FINAL-01/07/08 |
| NFR-03 Usability | views/, public/ | browser responsive layout, forms/navigation; no human evaluation claimed |
| NFR-04 Maintainability | src/, test/, e2e/ | module separation reviewed; regression suites; CI configuration |
| NFR-05 Portability | package-lock.json, .env.example | Node 24 local execution; CI defines Ubuntu/Chromium verification |
| NFR-06 Recoverability | src/backup.js | corrupt snapshot rejection and actual safety-file recovery, FINAL-03/06 |
| NFR-07 Bounded lists | src/queries.js | FINAL-09: 10,000 products, 50-row page, 5-second smoke ceiling |

## Executable case index

Every named test below contains its own fixtures/preconditions, steps/inputs and expected assertions. TAP logs provide actual pass/fail and diagnostics under the same names. Existing cases are retained as regression coverage. This index is repository evidence for preparing the final testing deliverables, not a claim that the final PDF/XLSX package has been produced.

| Case | Runnable file | Test name |
| --- | --- | --- |
| T01 | `test/final-system.test.js` | FINAL-04 competing HTTP sales cannot oversell the last unit |
| T02 | `test/final-system.test.js` | FINAL-05 a failed multi-line receipt rolls back stock, lifecycle and audit writes |
| T03 | `test/final-system.test.js` | FINAL-06 disk restore saves recoverable safety copy and refuses an unwritable destination |
| T04 | `test/final-system.test.js` | FINAL-07 password changes revoke every session and expired sessions cannot mutate data |
| T05 | `test/final-system.test.js` | FINAL-08 malformed forms, missing CSRF and unknown records return controlled errors |
| T06 | `test/final-system.test.js` | FINAL-09 ten-thousand-product pagination is bounded and preserves filtered results |
| T07 | `test/final-validation.test.js` | FINAL-01 numeric and text validation rejects structured and blank values |
| T08 | `test/final-validation.test.js` | FINAL-02 unusual sort names and inverted price ranges are handled safely |
| T09 | `test/final-validation.test.js` | FINAL-03 restore rejects empty orders and invalid monetary precision without changing live data |
| T10 | `test/inventory.test.js` | adding a product stores its inventory details |
| T11 | `test/inventory.test.js` | restocking increases stock and records a movement |
| T12 | `test/inventory.test.js` | products can be edited without changing stock and then deactivated |
| T13 | `test/orders.test.js` | confirmed orders decrease stock and record movements |
| T14 | `test/orders.test.js` | insufficient stock rejects the entire order without changing inventory |
| T15 | `test/orders.test.js` | duplicate product lines are combined before stock validation |
| T16 | `test/server.test.js` | first run requires setup; setup cannot be repeated and passwords are hashed |
| T17 | `test/server.test.js` | web order flow confirms an order and updates the rendered inventory |
| T18 | `test/server.test.js` | insufficient stock returns a clear error with no partial order or customer |
| T19 | `test/server.test.js` | manager screens and all form pages render, including populated detail views |
| T20 | `test/server.test.js` | staff permissions are enforced on the server, with working sales and customer flows |
| T21 | `test/server.test.js` | CSRF is enforced, logout revokes access, and untrusted form IDs cannot redirect mutations |
| T22 | `test/server.test.js` | cancellation restores stock once through HTTP and excludes cancelled sales |
| T23 | `test/server.test.js` | inventory filters combine criteria and CSV exports all matches beyond the current page |
| T24 | `test/server.test.js` | backup download and restore revoke sessions and restore data; failed restore leaves data intact |
| T25 | `test/server.test.js` | disabling an account revokes its session and a manager cannot remove their own access |
| T26 | `test/server.test.js` | invalid sign-ins are throttled and no user hash is exposed in settings |
| T27 | `test/services.test.js` | opening balances and signed adjustments reconcile exactly with on-hand quantities |
| T28 | `test/services.test.js` | cancellation handles duplicate lines and discontinued products without double-restoring |
| T29 | `test/services.test.js` | failed cancellation rolls back earlier line restores and the order state |
| T30 | `test/services.test.js` | purchase creation reserves no inventory and receiving adds every quantity once |
| T31 | `test/services.test.js` | cancelled purchase orders cannot be received and never change stock |
| T32 | `test/services.test.js` | invalid supplier associations and repeated purchase lines reject the whole purchase |
| T33 | `test/services.test.js` | customer edits preserve linked history and historical order names and prices |
| T34 | `test/services.test.js` | report date boundaries are inclusive; cancelled orders are excluded from net sales |
| T35 | `test/services.test.js` | inventory reports reconstruct opening and closing stock including zero-stock products |
| T36 | `test/services.test.js` | CSV escapes delimiters, multiline text, quotes and spreadsheet formulas |
| T37 | `test/services.test.js` | backup roundtrip retains associations, users, orders, purchases and audit entries |
| T38 | `test/services.test.js` | restore validates checksum, schema, foreign keys, ledger and manager presence before mutation |
| T39 | `test/services.test.js` | legacy migration is non-destructive and idempotent |
| T40 | `test/services.test.js` | password hashing uses unique salts and rejects incorrect or oversized passwords |
| T41 | `test/services.test.js` | rejected product and contact writes leave no partial record or audit event |
| T42 | `test/services.test.js` | sales trends retain zero-sale days and aggregate long ranges without changing revenue |

Browser cases in `e2e/workflows.spec.js` cover (B01) setup/inventory/navigation, (B02) customers/sales/cancellation/analytics, (B03) supplier purchasing/exports/restore/permissions, and (B04) mobile navigation/form overflow. They run sequentially against a disposable database; the full browser file is the system scenario. Screenshots are under `output/screenshots/`. No production data is used.

## Coverage and defects

Unit tests cover validation, CSV and password primitives. Integration tests cover database transactions and HTTP permissions. Browser tests cover complete system flows and mobile usability. Existing tests are rerun for regression. FINAL-01/02/03/08 cover boundaries and invalid input; FINAL-05/06 cover errors/recovery; FINAL-04/09 cover concurrent requests and bounded-list performance. Human acceptance testing has not been performed and must be recorded separately if the group performs it.

Corrected defects: permissive numeric/text coercion (FINAL-01), inherited sort keys and reversed ranges (FINAL-02), backup domain-validation gaps (FINAL-03). Retests are in the TAP log. The implementation limitations in `docs/end-semester.md` remain disclosed; no production-scale performance or external user-study claim is made.
