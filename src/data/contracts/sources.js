// ============================================================================
// Contracts - sources (the collections this page aggregates from)
// ============================================================================
// This page aims to be an aggregator, not a new canonical directory. Most entries
// are pulled from a few open Cardano sources that are themselves collections (the
// Cardano Foundation monitoring repo, the MeshJS contract library, the
// aiken-lang/awesome-aiken list). It is also open to indexing standalone contracts
// not captured by any of them.
//
// A contract carries two facts on purpose:
//   - `source`  (optional) names which of these collections we aggregated it from.
//               It drives the credit on the contract, the Source filter and the
//               Sources section. A standalone contract omits it and is credited
//               by its repo owner instead.
//   - `repoUrl` links straight to the contract's OWN code, which we never re-host.
// They coincide for catalogs that host their own code (monitoring, MeshJS,
// Anastasia) and diverge for a list like awesome-aiken (source = the list,
// repoUrl = the project's own repo, e.g. Minswap). Add or propose a source here.
//
// Fields:
//   label  (required) the name shown on the page
//   url    (required) the collection itself
//   about  (required) one plain sentence for the Sources section
//   list   (optional) true when the source is a list of other people's
//            repositories. Its contracts are credited to the repository owner,
//            with "via <label>" beside it.
//
// Declaration order is the order of the Source filter and the Sources section,
// NOT a ranking by count.
// ============================================================================

export const SOURCES = {
  monitoring: {
    label: "Cardano Foundation",
    url: "https://github.com/cardano-foundation/cardano-template-and-ecosystem-monitoring",
    about:
      "Common use cases, each in Aiken, Scalus or both, most with off-chain code in several SDKs.",
  },
  meshjs: {
    label: "MeshJS",
    url: "https://github.com/MeshJS/mesh/tree/main/packages/mesh-contract/src",
    about: "The contract library of the Mesh SDK. Each contract comes with its Mesh off-chain code.",
  },
  anastasia: {
    label: "Anastasia Labs",
    url: "https://github.com/Anastasia-Labs",
    about:
      "Aiken contracts for an upgradable multisig and for subscription payments, with Evolution off-chain code.",
  },
  awesomeAiken: {
    label: "awesome-aiken",
    url: "https://github.com/aiken-lang/awesome-aiken",
    about:
      "A list of Aiken projects. The entries here are dApps on that list, each linked to its own repository.",
    list: true,
  },
};

// Valid `source` ids. validation.js checks a contract's `source` against this
// when one is set (a standalone contract may omit it).
export const SOURCE_IDS = Object.keys(SOURCES);
