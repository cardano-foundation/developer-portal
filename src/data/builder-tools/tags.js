// ============================================================================
// Builder Tools taxonomy
// ============================================================================
// A tool has ONE primary `category` plus `properties` drawn from two facets:
// Language and Interface. A category names the job a developer gets done with
// the tool. Anything true of tools in several categories is a property.
// ============================================================================

// Primary categories (each tool has exactly one). The /tools page lists them
// in this order.
export const Categories = {
  "smart-contracts": {
    label: "Smart Contracts",
    description: "Languages, compilers and generators whose output is on-chain code.",
  },
  sdk: {
    label: "SDKs",
    description: "Libraries that build transactions and bring their own way to reach the chain.",
  },
  library: {
    label: "Serialization & Protocol Libraries",
    description: "Lower-level libraries for encoding, addresses and the node's protocols. You bring the chain access.",
  },
  wallet: {
    label: "Wallets & Signing",
    description: "Connect an app to users' wallets, embed or run a wallet, or sign with keys and hardware.",
  },
  // --------------------------------------------------------------------------
  // Chain access is a stack. Pick the layer a tool operates at:
  //   api      a third party runs it ........ you get a URL or a key
  //   indexer  you host its copy of the data . it trusts a node or relays for the chain
  //   node     validates the chain itself .... a node implementation
  //   node-interface  works with such a node . keeps no copy of the chain to query
  // A node implementation that also serves a data API stays in `node` and takes
  // the interface properties. A data node trusts the relays it syncs from and
  // produces no blocks, so it goes in `indexer`.
  // --------------------------------------------------------------------------
  api: {
    label: "Hosted APIs & Providers",
    description: "Services a third party runs. You get a URL or a key and run nothing.",
  },
  indexer: {
    label: "Indexers & Data",
    description: "Indexers, data nodes and pipelines you host. They follow the chain from a node or relays you trust and store, stream or serve its data.",
  },
  node: {
    label: "Node Clients",
    description: "Implementations of the Cardano node. Each one syncs with the network and validates the chain itself.",
    // Shown after the description on /tools: `lead` as plain text, then `label` as the link.
    link: {
      lead: "Most of them publish results in the",
      label: "node diversity conformance tests",
      url: "https://pragma-org.github.io/node-diversity-conformance/",
    },
    // Listed A to Z and without maintainer picks, so no client is put first.
    alphabetical: true,
  },
  "node-interface": {
    label: "Node Interfaces",
    description: "Programs that work with a node you run: they expose it, bootstrap it or open a layer 2 next to it.",
  },
  // Built for AI agents first. A tool from another category that also ships
  // an MCP server or agent skills keeps its category and takes the `agentic`
  // property.
  ai: {
    label: "AI & Agent Tools",
    description: "Tools whose main job is to give an AI agent Cardano knowledge, chain data or payments.",
  },
  "dev-env": {
    label: "Devnets, Testing & Debugging",
    description: "Local networks, emulators, test wallets, debuggers, decoders and editor extensions.",
  },
  operations: {
    label: "Operator Tools",
    description: "For running a stake pool, a node or a DRep role in production.",
  },
  oracle: {
    label: "Oracles & Data Feeds",
    description: "On-chain price feeds and external data sources for smart contracts.",
  },
  bridge: {
    label: "Bridges",
    description: "Networks and services that move messages or tokens between Cardano and other chains.",
  },
  payments: {
    label: "Payments & Stablecoins",
    description: "APIs and services for issuing stablecoins, moving money between bank accounts and the chain, and accepting payments.",
  },
};

// Properties, facet 1: Language (the language you write to use the tool).
export const LanguageProperties = {
  typescript: { label: "TypeScript / JavaScript" },
  python: { label: "Python" },
  rust: { label: "Rust" },
  haskell: { label: "Haskell" },
  java: { label: "Java" },
  net: { label: ".NET" },
  golang: { label: "Go" },
  scala: { label: "Scala" },
  c: { label: "C" },
  purescript: { label: "PureScript" },
  elm: { label: "Elm" },
  php: { label: "PHP" },
  swift: { label: "Swift" },
};

// Properties, facet 2: Interface (the surface you call or operate).
export const InterfaceProperties = {
  // Commands you run or script. Not a compiler and not a daemon.
  cli: { label: "CLI" },
  rest: { label: "REST" },
  graphql: { label: "GraphQL" },
  // Querying the database is a documented access path.
  sql: { label: "SQL" },
  grpc: { label: "UTxO RPC (gRPC)" },
  websocket: { label: "WebSocket" },
  webhooks: { label: "Webhooks" },
  // Ships an MCP server, agent skills or a documented mode for agents.
  agentic: { label: "AI agents" },
  // The tool's own docs describe an API that follows the Blockfrost API's
  // paths and responses. It does not promise every endpoint.
  blockfrost: { label: "Blockfrost-compatible" },
};

export const Properties = { ...LanguageProperties, ...InterfaceProperties };

// Backwards-compat union (lookup by name regardless of facet).
export const Tags = { ...Categories, ...Properties };

export const CategoryList = Object.keys(Categories);
export const PropertyList = Object.keys(Properties);
export const LanguageList = Object.keys(LanguageProperties);
export const InterfaceList = Object.keys(InterfaceProperties);
