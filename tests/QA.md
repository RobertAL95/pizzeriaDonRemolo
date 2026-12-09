# Backend QA

Run from the backend root in WSL:

```sh
docker compose -p donremolo-qa -f docker.qa.yml up --build --abort-on-container-exit --exit-code-from qa
```

The QA project uses its own internal Docker network, ephemeral PostgreSQL storage, fake provider credentials and no published ports. It does not read the application's .env into containers. The real Stripe SDK talks only to the local mock in test mode. The test suite uses real Express HTTP routes, PostgreSQL transactions and SDK webhook signature verification with a synthetic secret. BE-014 is a known security regression expected to fail until buyer authorization is implemented. BE-002 tests delivery of an expiration webhook, not recovery of a lost expiration webhook without client return. No real Stripe transactions or external messages are sent.

Clean up only QA containers with `docker compose -p donremolo-qa -f docker.qa.yml down`.
