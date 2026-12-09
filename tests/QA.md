# Backend QA

Run from the backend root in WSL:

```sh
docker compose -p donremolo-qa -f docker.qa.yml up --build --abort-on-container-exit --exit-code-from qa
```

The QA project uses its own internal Docker network, ephemeral PostgreSQL storage, fake provider credentials and no published ports. It does not read the application's .env into containers. The real Stripe SDK talks only to the local mock in test mode. The test suite uses real Express HTTP routes, PostgreSQL transactions and SDK webhook signature verification with a synthetic secret. BE-014 verifies buyer-token authorization. BE-015/016 verify background reconciliation with lost webhooks, without client status requests. The worker is disabled only for independent test cases to avoid racing their assertions. No real Stripe transactions or external messages are sent.

Clean up only QA containers with `docker compose -p donremolo-qa -f docker.qa.yml down`.
