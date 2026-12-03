# Contract library: a curated aggregator

The Contracts tab at
[developers.cardano.org/templates/contracts](https://developers.cardano.org/templates/contracts) is a
best attempt at a **aggregator**, and not necessarily a new canonical directory. Each entry is one codebase for a smart-contract use
case (escrow, vesting, an AMM...). We mirror a few open Cardano sources that are themselves collections,
and we are also open to indexing standalone contracts not captured by any of them.

The page lists use cases. Entries with the same `title` in the same `category` show as one use case with
one box per codebase, and each box links to that codebase.

## The model: `source` vs `repoUrl`

Every entry carries up to two provenance facts:

- **`source`** (optional) names which collection we aggregated the entry from. It drives the credit on
  the entry, the Source filter and the Sources section at the end of the page. The sources are a small,
  curated set (see `sources.js`). A standalone contract not from a listed source omits it, is credited
  by its own repo owner and counts under "Other".
- **`repoUrl`** (required) links to the contract's OWN code, which we never re-host.

For self-hosting catalogs (monitoring, MeshJS, Anastasia) `source` and `repoUrl` point at the same place.
For a list like awesome-aiken they diverge: the source is the list, but the `repoUrl` is the project's own
repo (Minswap, SundaeSwap, Jpg Store...). That divergence, plus the standalone case, is why they are
separate fields. We point at the established repository. A source that is a list sets `list: true` in
`sources.js`, and its entries are credited to the repo owner with "via &lt;source&gt;" beside it.

## Where the data lives

- `src/data/contracts/contracts.js`, the catalog: one entry per codebase (field reference in its header).
- `src/data/contracts/sources.js`, the sources: the collections we aggregate from (`SOURCES`, `SOURCE_IDS`).
- `src/data/contracts/tags.js`, the taxonomy: `Kinds`, `Categories` (each with the line shown under its
  heading), `OnchainLangs`, `OffchainLangs`.
- `src/data/contracts/validation.js`, build-time fail-fast checks (a valid `source` when set, a GitHub `repoUrl`).
- `src/data/contracts/catalog.js`, the component-facing adapter.
- `src/data/contracts.js`, the entry point: validates every entry at build and exports the sorted list.
- `src/pages/templates/contracts.js`, the `/templates/contracts` page.

Data flow: `contracts.js` (entries) -> `contracts.js` entry point (validate + sort) -> `catalog.js` (adapter)
-> page. `sources.js` and `tags.js` are the two source-of-truth lookups, imported by validation and the catalog.

## Examples and dApps

`kind` says what the code is. An entry without one is an **example**: code written to be read and copied.
Set `kind: "dapp"` for the published contract code of a running application, which is there to study.
The page has a Kind filter, lists examples first and marks the others "dApp".

## What the on-chain / off-chain chips mean

- **On-chain** is the language the validator is written in (Aiken, Scalus).
- **Off-chain** is the SDK that builds and submits the transactions (MeshJS, Evolution, PyCardano,
  CCL Java, Blaze, Scalus). Each value is a named SDK, not a bare language: MeshJS, Evolution, and Blaze are all
  TypeScript, so tag the SDK a contract actually uses, not the language.

A chip means an implementation in that language exists at the linked source. It is not a claim that the
implementation currently passes its tests; for that, see the upstream repo's own status. Entries pulled
from the awesome-aiken list reference the on-chain Aiken side, so they carry no off-chain chip.

## Adding a contract

1. **Add the entry.** Append to `src/data/contracts/contracts.js` (field reference in the header there).
2. **Set its `repoUrl`.** The single canonical GitHub link to where this codebase lives. A different
   codebase of the same use case is its own entry, not a second link.
3. **Set its `source`, or omit it.** If the contract comes from a listed collection, set `source` to a
   `SOURCES` id from `sources.js` (`monitoring`, `anastasia`, `awesomeAiken`, `meshjs`); it is then credited
   to that source and counts toward it. For a standalone contract not from a listed source, leave
   `source` off; it is credited to its repo owner and counts under "Other". The build fails only if
   `source` is set to an unknown id.
4. **Set its `kind` if it is a dApp's own code.** Leave it off for an example.
5. **Extend the taxonomy if needed.** If your `category`, on-chain, or off-chain language is not already in
   `tags.js`, add it there first. Validation lists the allowed values if you miss this.
6. **Validate.** Run `yarn build`. The fail-fast check catches missing or invalid fields and points at the
   problem. Then eyeball `/templates/contracts`.

Each entry is identified by its `repoUrl` (every entry links to a distinct repo), so there is no id to
manage. To list the same use case from two sources, add two entries with the same `title`, `category` and
`kind` and different repos (e.g. an escrow from the Cardano Foundation collection and one from MeshJS); the
page shows them as one use case with two boxes, under the first entry's description.

## Adding a source

Sources are the few collections this page aggregates from (the Sources section at the end of the page).
To add one, add an entry to `SOURCES` in `src/data/contracts/sources.js` with a `label`, a `url` and an
`about` sentence that says what the collection is, then tag contracts with that source id. Keep the set small and
curated. To get a contract listed you can land it in one of those sources upstream (for example, open a PR
on [awesome-aiken](https://github.com/aiken-lang/awesome-aiken)), propose a new source, or add it directly
as a standalone entry (no `source`).
