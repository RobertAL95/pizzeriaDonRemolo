# Don Remolo QA
Run `npm install`, `npx playwright install chromium`, then `npm run test:qa`.
The suite starts a separate frontend on port 3100 and intercepts REST, WebSocket, checkout and WhatsApp. It never uses the existing backend, real credentials, or real recipients.
HTML: playwright-report/index.html. JSON: test-results/results.json.
PAY-008 verifies receipt restoration after reload via a fresh backend status check. The longer timeout accommodates cold Next.js compilation.
These tests cover frontend behavior with mocked provider responses, not PostgreSQL transactions, genuine Stripe signatures, expiry jobs, or real payment rejection. Backend cases PAY-003/004/007/010/012 require a separate integration suite. Do not treat passing this suite as production certification.
