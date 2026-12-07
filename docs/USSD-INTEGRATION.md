# iSAVE USSD integration and launch checklist

## Current state

The Netlify function provides a safe, provider-neutral menu flow. It is **not a live USSD service** until ETL or Vodacom provisions the short code and configures its gateway to call the deployed HTTPS callback. The handler deliberately does not collect PINs, accept deposits, expose balances, or move money.

## Required Netlify configuration

Add `USSD_GATEWAY_TOKEN` as a secret environment variable with **Functions** scope. Agree the authentication mechanism and header name with the operator before launch. The current adapter accepts either:

- `Authorization: Bearer <shared-token>`
- `x-ussd-token: <shared-token>`

Do not put this token in browser code, Git, query strings, or logs. Redeploy after setting it. Until configured, the endpoint fails closed and returns a temporary-unavailable message.

Callback URL after deployment:

`https://<your-site-domain>/.netlify/functions/ussd`

## Gateway contract currently supported

- GET query parameters.
- POST JSON.
- POST `application/x-www-form-urlencoded`.
- POST multipart form data.
- Common session identifiers: `sessionId`, `session_id`, `sessionID`, `SESSIONID`, `transactionId`, `requestId`.
- Menu input: `text`, `ussdString`, `ussd_string`, `input`, `userInput`.
- Response: plain text beginning with `CON ` to continue or `END ` to terminate.

**Important:** These are generic formats, not a claim that ETL or Vodacom uses this exact request/response contract. Obtain the operator's current integration specification and adapt the transport/response formatter to it before testing.

## Operator and regulatory launch gates

1. Decide whether to launch on ETL, Vodacom, or both. Each operator needs its own onboarding and acceptance testing.
2. Obtain the operator's current USSD application pack, callback schema, authentication/signature requirements, timeout, retry, character/length limits, charging model, and sandbox details.
3. Confirm short-code allocation/authorization and applicable Value Added Service requirements with the Lesotho Communications Authority (LCA) and the operator. Do not advertise or use an unassigned code.
4. Confirm the legal model with the Central Bank of Lesotho and qualified local counsel. If iSAVE receives, safeguards, pools, lends, or transfers customer funds, do not enable those functions until the required licensed financial institution/provider and approvals are in place.
5. Complete customer terms, privacy notice, consent, complaint/support process, fees disclosure, record retention, security controls, reconciliation, and incident response.
6. Test on the operator sandbox and then real SIMs: new session, continuation, invalid input, timeout, duplicate callback, disconnect, both languages, and concurrent sessions.
7. Obtain written operator acceptance and authorization before public launch.

## Not yet implemented

- Persistent user registration and account authentication.
- PIN setup/recovery, KYC/AML checks, and account authorization.
- Savings ledger, balances, deposits, withdrawals, receipts, reversals, and reconciliation.
- Payment-provider integration and idempotency controls.
- Operator-specific XML/JSON response formatting, signatures, IP allowlists, and callback verification beyond the shared-token adapter.

Do not represent these services as available until the above are implemented, independently tested, and approved.
