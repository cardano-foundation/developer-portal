# x402 Express Starter

The minimal starting point for agentic commerce on Cardano: a **seller** (an
API that charges 2 tADA per request via x402) and a **buyer** (an agent that
pays for it), talking through a facilitator on **Cardano preprod**. Around
60 lines each — read them, then replace the example route with your idea.

```text
buyer ── GET /api/message ──────────────► seller
buyer ◄─ 402 + payment requirements ───── seller
buyer:   builds + signs a Cardano tx (pays amount + network fee)
buyer ── GET + PAYMENT-SIGNATURE ───────► seller ──► facilitator /verify + /settle ──► chain
buyer ◄─ 200 + resource + receipt ─────── seller
```

## Quickstart

1. **Install**: `npm install` (Node 20.9+)
2. **Wallet**: `npm run wallet` — copy the `MNEMONIC=` line into `.env`
   (start from `cp .env.example .env`), fund the printed address at the
   [preprod faucet](https://docs.cardano.org/cardano-testnets/tools/faucet).
3. **Provider**: an API key for a Blockfrost-compatible API on preprod →
   `BLOCKFROST_API_KEY` in `.env`. [Demeter](https://demeter.run/) has a
   free tier: create a Blockfrost port on cardano-preprod at
   [console.demeter.run](https://console.demeter.run/) and copy the API key
   from the port's page. To keep the project free,
   [enroll it](https://demeter.run/free-tier). Set `SELLER_ADDRESS` to any
   preprod address you control (the wallet script's address works).
4. **Facilitator**: already set to the hosted one in `.env.example` (see below).
5. **Run**: `npm run demo` — starts the seller, the buyer pays it, the
   terminal shows the receipt and an explorer link. Expect 20–60 seconds for
   on-chain confirmation.

`npm run seller` and `npm run buyer` run the two halves separately.

## Facilitator

The facilitator verifies and settles payments so neither seller nor buyer
needs chain infrastructure beyond a hosted provider. It holds no keys and no funds.

- **Hosted (default)**: the Cardano Foundation runs one on preprod at
  `https://x402.preprod.cardanofoundation.org`.
- **Local / offline**: `npm run facilitator` — this repo includes a minimal
  one (`src/facilitator.ts`, ~100 lines) built on `@x402/cardano`'s own
  facilitator scheme; it needs only your `BLOCKFROST_API_KEY`. Set
  `FACILITATOR_URL=http://localhost:4022` and run it in a second terminal
  (or let `npm run demo` talk to whichever facilitator the env points at).
  It binds `127.0.0.1`, so only your machine can reach it; set
  `FACILITATOR_HOST=0.0.0.0` only to share one with your team deliberately
  (every request spends your provider quota). The buyer and the local
  facilitator share the key's rate limit. On a free-tier key this did not
  settle in testing: the provider answered 429 during settle, the buyer got
  HTTP 402 and nothing was broadcast. On the free tier, stay with the
  hosted facilitator.

## What it can do with your funds

The seller holds no keys: it only receives payments at `SELLER_ADDRESS`.
The buyer holds a wallet. Each `npm run buyer` (or `npm run demo`) signs
and pays for one request, from the wallet whose `MNEMONIC` is in `.env`,
capped at 5 tADA per payment by `maxAmountPerPayment`. Nothing pays
unless you run it. To revoke the buyer, move the funds out and delete the
mnemonic; rotate the API key in your provider's console.

## Troubleshooting

| Symptom | Cause / fix |
| --- | --- |
| Seller answers HTTP 500 and its console logs "no supported payment kinds" | The facilitator isn't reachable at `FACILITATOR_URL` — check the URL, or run one locally (`npm run facilitator` in a second terminal) |
| Buyer prints `Payment failed: HTTP 402` after about a minute | The payment is probably on chain but its block came after the facilitator stopped waiting (`settlement_pending`). Check the buyer's address on <https://preprod.cardanoscan.io> before running it again, or it pays twice |
| Buyer prints `Payment failed: HTTP 402` right away | The payment was rejected before submission — the reason is in the `error` field of the 402's `PAYMENT-REQUIRED` header; with a local facilitator, also in its log output |
| Buyer fails with "Funding wallet has no UTXOs available" | Wallet not funded yet, or faucet still pending — check the address on <https://preprod.cardanoscan.io> |
| `verify` fails with HTTP 200 and `isValid: false` | Normal shape for a rejected payment — read `invalidReason`; it is not a transport error |
| Amount errors on tiny prices | Pure-lovelace prices must clear the ~1 ADA min-UTxO; keep lovelace routes at 1 tADA or more |
| Spend-control rejection | lovelace is not USD-pegged; the buyer allows it via `allowedAssets`, capped at 5 tADA per payment — keep that block if you change assets, and raise the cap if you raise the price |
| Buyer stops without a receipt (timeout, dropped connection) | The payment may still settle. Check the buyer's address on <https://preprod.cardanoscan.io> before running it again, or it pays twice |
| Long waits after payment | 1 confirmation ≈ 20–60s on preprod; that is the chain, not a bug |

## Package versions

The x402 packages (`@x402/express` for the seller, `@x402/fetch` for the
buyer, `@x402/cardano` for the Cardano scheme) come straight from npm,
pinned exactly at **2.26.0**, and `@evolution-sdk/evolution` exactly at
**0.5.14**. Exact pins keep installs reproducible while the x402 release
train ships often. To bump: check `npm view @x402/cardano version`, update
the four `@x402/*` versions in `package.json`, rerun `npm install`, and run
the demo again.

## Building with a coding agent

Cardano Dev Skills gives a coding agent skills and docs for the whole
Cardano toolchain, refreshed weekly, so it works from current facts. The
setup guide is on the developer portal:
<https://developers.cardano.org/docs/developers/curriculum/start-building/ai-assisted-development/>

The x402 overview for Cardano is at <https://developers.cardano.org/x402>,
with a plain-text version for coding agents at
<https://developers.cardano.org/x402/agent.md>.

## Going to production

- `NETWORK`, the API key and the provider host switch to their mainnet forms,
  and cent-level prices belong in a stablecoin, since the ~1 ADA
  min-UTxO floor is real money there.
- Use a facilitator you run or trust, over HTTPS. The seller acts on
  its verification answers.
- Give the facilitator scheme a durable `settlementStore`, so replay
  protection survives restarts and spans replicas (the default is
  in-memory).
- The default single confirmation is right for small payments. Raise
  `extra.confirmationPolicy.l1Confirmations` on a route as its
  amounts grow.
- The seller stays keyless (an address is all it holds). Move the
  buyer's mnemonic from `.env` to a secret store and keep its
  per-payment cap (`maxAmountPerPayment`) set.
- The paid handler runs after the payment is verified but before it
  settles, and again on each paid retry. Make its side effects (database
  writes, paid API calls) safe to repeat, or defer them until settlement.
- Put rate limits or authentication in front of the seller and the
  facilitator's `/verify` and `/settle`: each call spends your provider
  quota. Log errors on the server rather than returning them to callers.
- Preprod is written into the code, not only the env. A case-insensitive
  search for `preprod` in `src/` finds every place to change.

## Going further

- The full protocol tour (browser wallet, USDM route, Masumi escrow, a
  visual step-by-step UI): [x402-cardano-demo](https://github.com/cardano-foundation/x402-cardano-demo)
- The Cardano scheme specification: [scheme_exact_cardano.md](https://github.com/x402-foundation/x402/blob/main/specs/schemes/exact/scheme_exact_cardano.md)
- What x402 is: <https://www.x402.org> · Masumi (agent identity, discovery,
  escrow on Cardano): <https://www.masumi.network/x402>
