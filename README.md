# n8n-nodes-karma-domains

n8n community node for the [Karma.Domains Public API](https://api.karma.domains/docs) (`https://api.karma.domains/v1`) — search domain reports across auctions / expired / backorder / buy-now bases, run live SEO checkers, manage batch tasks and webhook subscriptions.

## Install

- Self-hosted n8n: **Settings → Community Nodes → Install** → `n8n-nodes-karma-domains` (or `npm install n8n-nodes-karma-domains` inside your custom nodes dir, e.g. `~/.n8n/custom`, then restart n8n).
- n8n Cloud: install the verified package from Community Nodes.

## Credentials

Create **Karma.Domains API** credentials:

- **API Key** — Pro key from Karma.Domains → Profile → Settings (sent as `Authorization: Bearer <api_key>`)
- **Base URL** — `https://api.karma.domains` (change only for staging/self-hosted)

The credential test calls `GET /v1/user`.

## Node: Karma.Domains

| Resource | Operations |
|---|---|
| Report | Search (`POST /v1/reports/search`, JSON filter body), Get by Domain, Get Full Report, List Favorites |
| Domain Checker | Run Checker — 16 live checkers (`GET /v1/domains/checker/<checker>?domain=`), 1 credit per non-cached call |
| Task | List / Get / Create / Restart / Delete (`/v1/tasks/*`) |
| User | Get Profile (`GET /v1/user`), List Saved Filters (`GET /v1/user/saved-filters`) |
| Webhook | Create / List / Get / Delete / Ping (`/v1/webhooks/*`) |

## Trigger: Karma.Domains Trigger

1. In n8n, copy the trigger's **Webhook URL**.
2. Register it with the Karma.Domains node (Resource: Webhook → Create) or `POST /v1/webhooks` with `{ "url": "<webhook URL>", "kind": "reports" | "filter" | "user", ... }`. The response returns the signing secret `whsec_...` **once**.
3. Paste the secret into the trigger's **Signing Secret**. The trigger verifies the `webhook-signature` header (Standard Webhooks: `v1,` + base64 HMAC-SHA256 over `webhook-id.webhook-timestamp.body`) and rejects invalid deliveries with 401.

## API limits to know

- 60 requests/min per API key; max **1 in-flight request** per account — run nodes sequentially or enable retry-on-fail (HTTP 429 carries `Retry-After`).
- Row quota 10,000 list rows/day; `page × page_size ≤ 1000` (HTTP 422 beyond).
- Live checkers: 200 non-cached calls/day. Quotas/rate limits are exposed via `X-Quota-*` and `X-RateLimit-*` response headers.
- Agent (x402) accounts pay credits per call; insufficient balance → HTTP 402.

## Development

```bash
npm install
npm run build   # tsc + copy icons to dist
npm run lint
```

Test against a local n8n:

```bash
mkdir -p ~/.n8n/custom && cd ~/.n8n/custom && npm install /path/to/karma-domains-n8n-node
# restart n8n
```

## License

MIT © Karma.Domains
