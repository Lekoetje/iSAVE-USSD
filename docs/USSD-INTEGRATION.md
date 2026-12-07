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

## Operator-specific evidence and outstanding adapter work

- **Vodacom Lesotho:** its published USSD API page describes an HTTP/XML integration in which Vodacom calls the customer's URL for menu responses. Its published terms also require an agreement and completed application/testing before service access. Therefore this branch's plain-text `CON`/`END` response is a provider-neutral development format, **not yet the Vodacom production response format**. Obtain the current API PDF/schema and implement the exact XML request/response and authentication contract before connecting it. Published terms describe standard-rated `*120*` and reverse-billed `*134*` categories, with billing and session limits; confirm the current Lesotho commercial terms directly with Vodacom before selecting a tariff.
- **ETL:** no public ETL USSD developer contract was available during this implementation. Request the current EcoCash/ETL USSD application pack, callback schema, authentication, response syntax, timeout and sandbox details. Do not assume the Vodacom format applies to ETL.
- **LCA:** confirm the applicable numbering allocation/authorization and VAS requirements with the Authority. Its numbering page publishes application requirements and forms; the Communications Administrative Rules address authorization and use of numbering resources.

Useful official pages:
- LCA numbering: https://lca.org.ls/numbering/
- LCA legislation: https://lca.org.ls/legislation/
- Vodacom Lesotho USSD API: https://www.vodacommessaging.co.ls/ussdapi.asp
- Vodacom Lesotho USSD API terms: https://www.vodacommessaging.co.ls/terms.asp?rd=USSD+API
- ETL: https://www.etl.co.ls/

## Lesotho financial and privacy controls to confirm

- The Central Bank of Lesotho oversees national payment systems under the Payment Systems Act, 2014. The Act and related regulations are published by the Central Bank. Confirm with the Bank and local counsel whether iSAVE's exact operating model requires registration/licensing or must operate through a licensed bank/payment provider before accepting or holding funds.
- The Payment Systems (Issuers of Electronic Payment Instruments) Regulations, 2017 contain licensing requirements for issuing electronic payment instruments. Do not issue stored value/e-money or represent customer funds as held by iSAVE without the applicable authorization.
- The Lesotho Data Protection Act, 2012 requires reasonable technical and organisational safeguards for personal information. Before collecting MSISDNs, identity details or transaction data, define the data controller/processor roles, privacy notice, purpose, retention, access controls, breach handling and written processor agreements where required.

Official references:
- Central Bank payment systems: https://centralbank.org.ls/payment-systems2/
- Central Bank legislation: https://centralbank.org.ls/legislations/
- Data Protection Act, 2012: https://lesotholii.org/akn/ls/act/2012/5/eng@2022-02-22
