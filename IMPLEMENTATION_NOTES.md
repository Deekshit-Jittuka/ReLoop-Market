# Reloop-Market organization marketplace update

## What changed
- New registrations create an `ORGANIZATION` account instead of forcing a Supplier or Buyer choice.
- Existing Supplier and Buyer accounts can also use the combined organization workspace.
- Organization accounts can create, edit, publish, pause, and manage their own material listings.
- Organization accounts can browse and request materials listed by other organizations.
- Incoming requests, outgoing requests, exchanges, reports, and listing management are available from one combined dashboard.
- Marketplace search excludes the signed-in account's own listings.
- The backend independently rejects a request for a listing owned by the requesting account, so bypassing the UI does not bypass the rule.
- Existing supplier/buyer accounts and seeded demo users remain compatible.

## Validation performed
- All frontend `.js` and `.jsx` files parsed successfully with Babel's parser.
- A full Vite build could not be completed in this environment because the uploaded `node_modules` archive lacks the Linux Rollup optional binary.
- Backend Maven tests/build could not be run because Maven is not installed in this environment.

## Run locally
Follow the existing setup instructions in `README.md`. Install frontend dependencies with `npm install`; run the Spring Boot backend with the existing MySQL/JWT configuration; then start Vite with `npm run dev`.

## Additional safeguards and navigation
- Marketplace search excludes listings belonging to the signed-in user's organization, not only listings owned by the exact user account.
- Request creation enforces the same-organization prohibition server-side using case-insensitive organization-name comparison, in addition to the existing exact-account ownership check.
- Request and exchange party DTOs no longer serialize phone numbers. Phone remains available to the account owner through the private profile endpoint.
- Added a shared Back button to public and dashboard layouts, including a fallback destination when a page is opened directly.

## Important production identity note
The current schema stores organization names as profile text rather than a canonical organization entity. Matching is therefore case-insensitive but cannot detect spelling variants, subsidiaries, or unverified claims. A production deployment should add a verified organization table and membership relationship before relying on this as legal-entity identity.
