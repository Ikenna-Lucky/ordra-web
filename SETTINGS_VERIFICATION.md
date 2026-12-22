# Settings verification — 21 December 2026

Implementation follow-up: the four delivery/cleanup gaps below now have implementations and isolated tests. See [Settings flows](../ordra-app/SETTINGS_FLOWS.md) for behaviour and configuration. The results below preserve the initial verification findings; cloud storage and real-provider delivery still need live verification after configuration.

Order-test follow-up (22 December 2026): both previously failing cases are resolved. The API correctly rejected an unsupported `note` field; missing revision numbers were not the cause. The corrected tests verify input rejection, persisted quantity/price edits, submission, approval and audit history. The full current integration suite passes all 106 tests across 12 suites. Neon storage also passed its separate live connection check recorded in the Settings flows guide.

Inspected all twelve sections in the signed-in localhost Chrome session. Write tests used a separate PostgreSQL database, `ordra_settings_20261221_qa`, with fictional tenants. No live tenant settings, permissions, support grants or billing records were changed, and no emails were sent.

## Section results

| Section            | Evidence and result                                                                                                                                                                | Remaining limitation                                                                                                                                                                                                  |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Workspace          | Signed-in tenant details and workspace summary load.                                                                                                                               | Browser save/reload of real tenant details was intentionally not performed.                                                                                                                                           |
| Country & currency | Current US/USD profile loads. Existing unit tests cover market settings validation.                                                                                                | Live provider connection and currency changes were not exercised.                                                                                                                                                     |
| Locations          | Existing location loads; blank creation form cannot submit. Isolated database tests pass create, update, read, deactivate and tenant isolation checks.                             | Real tenant records were not changed.                                                                                                                                                                                 |
| Team & permissions | Current administrator cannot disable themselves; empty invite cannot submit. Existing administration integration tests pass.                                                       | Employee invitations only create INVITED membership records; invitation delivery and employee acceptance are incomplete. Invite form also defaults to the administrator role, which deserves a safer explicit choice. |
| Communications     | Empty notifications and dispatch history render; unavailable bulk action is disabled. Preference persistence and user isolation pass in the isolated database.                     | General workspace email dispatch has no registered delivery worker. Onboarding Gmail delivery is a separate implemented flow.                                                                                         |
| Billing            | Beta subscription and empty invoices load. Empty billing data is handled in integration tests.                                                                                     | Paid checkout, gateway callbacks and real invoices were not exercised.                                                                                                                                                |
| Finance setup      | Accounts, bank accounts, taxes and mappings render; mapping save waits for selections. Isolated persistence, account type, currency and tenant isolation checks pass.              | No live tenant finance setup was changed.                                                                                                                                                                             |
| Numbering          | Four reference sequences load. Isolated update persists and decreasing the next number is rejected.                                                                                | Live tenant sequences were not advanced.                                                                                                                                                                              |
| Documents          | Empty templates and generated documents render. Generation is disabled without source records. Template create/update/archive and isolation pass.                                  | Document requests are queued, but no registered document rendering worker was found; generated files are not an end-to-end working flow.                                                                              |
| Data & support     | Export, support consent and retention controls render. Isolated queueing, consent/revocation, retention persistence and validation pass. Existing export integration suite passes. | Retention is configuration only: automatic cleanup is not implemented. Support consent recording does not establish a tested support operator access flow. Production export storage was not verified.                |
| Audit history      | Actual signed-in tenant events display. Isolated settings changes are recorded and tenant separation passes.                                                                       | Full browser filter combinations and pagination were not exercised.                                                                                                                                                   |
| System health      | Live page displays failed/queued job counts and active/disabled members. Isolated summary reads pass.                                                                              | Zero queued jobs does not demonstrate that every job type has a working processor.                                                                                                                                    |

## Corrections made during verification

- Removed developer wording about backend market profiles and document numbering/generation.
- Replaced the malformed email health description with “Emails that could not be sent”.
- Billing treats start/end timestamps that display identically as no scheduled billing period, avoiding a duplicated-looking period.

## Automated evidence

- Existing targeted unit checks: 9 suites, 40 tests passed.
- Existing integration run: 9 suites passed, 1 failed; 80 tests passed, 2 failed.
- Added Settings workflow integration coverage: 8 tests passed using real isolated PostgreSQL persistence.
- The initial sales/purchase order edit failures in `test/location-access.integration.spec.ts` expected HTTP 200 for an unsupported `note` field. Strict input validation correctly returned HTTP 400. This was a test payload error, not a revision-number failure. The corrected cases pass without changes to the API contract or validation.

## Recommended implementation order

1. Finish employee invitation email, acceptance and password setup; make role selection deliberate.
2. Implement general workspace email processing with observable delivery failures and retries.
3. Implement document generation and secure file retrieval.
4. Define and implement retention cleanup, respecting legal holds.
5. Verify paid billing and connected providers in their sandbox environments, then complete remaining real browser save/reload scenarios with disposable accounts.

This is a functional verification record, not a claim that every Settings feature is production-ready. The isolated database remains available for reproducing the checks.
