// ============================================================================
// Contracts taxonomy
// ============================================================================
// A contract is filtered by its kind (exactly one), its use-case category
// (exactly one), the on-chain language(s) it is written in, and the off-chain
// language(s) that drive it. On-chain and off-chain are multi-valued; a single
// use case often ships several implementations.
// ============================================================================

// On-chain validator language (a contract may ship more than one).
export const OnchainLangs = {
  aiken: { label: "Aiken" },
  scalus: { label: "Scalus" },
};

// Off-chain transaction-building language / SDK (a contract may ship several).
export const OffchainLangs = {
  meshjs: { label: "MeshJS" },
  evolution: { label: "Evolution" },
  pycardano: { label: "PyCardano" },
  ccl: { label: "CCL Java" },
  blaze: { label: "Blaze" },
  scalus: { label: "Scalus" },
  tx3: { label: "Tx3" },
};

// What the code is (exactly one per contract). An example is written to be
// read and copied. A dApp entry is the published contract code of a running
// application, there to study. `badge` marks one such entry in the list.
export const Kinds = {
  example: { label: "Examples" },
  dapp: { label: "dApps", badge: "dApp" },
};

export const DEFAULT_KIND = "example";

// Use-case category (exactly one per contract). The description is the line
// under the category heading on the page.
export const Categories = {
  basics: {
    label: "Basics",
    description: "First contracts to read: lock and unlock, a transfer, a wallet.",
  },
  payments: {
    label: "Payments",
    description: "Hold, split, schedule and release funds between parties.",
  },
  tokens: {
    label: "Tokens & NFTs",
    description: "Mint, sell and manage native tokens and NFTs.",
  },
  defi: {
    label: "DeFi",
    description: "Swaps, pools, auctions, bets and crowdfunding.",
  },
  identity: {
    label: "Identity",
    description: "Tie an on-chain action to an identity or an existing login.",
  },
  privacy: {
    label: "Privacy",
    description: "Private payments on a public ledger.",
  },
  data: {
    label: "Data",
    description: "Commit data on-chain and prove who owns it or that it is unchanged.",
  },
  access: {
    label: "Access & upgrades",
    description: "Control who can spend, and create or replace contracts.",
  },
  governance: {
    label: "Governance",
    description: "Stake tokens, propose, vote and carry out the result.",
  },
};

export const OnchainList = Object.keys(OnchainLangs);
export const OffchainList = Object.keys(OffchainLangs);
export const CategoryList = Object.keys(Categories);
export const KindList = Object.keys(Kinds);
