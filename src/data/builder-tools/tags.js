// ============================================================================
// Builder Tools taxonomy
// ============================================================================
// A tool has ONE primary `category` plus `properties` drawn from two facets:
// Language and Interface. A category names the job a developer gets done with
// the tool. Anything true of tools in several categories is a property.
// ============================================================================

// Primary categories (each tool has exactly one). `prominent: true` leads the
// "Browse tools by category" section; the rest sit in the lower band.
export const Categories = {
  "smart-contracts": {
    label: "Smart Contracts",
    description: "Languages, compilers and generators whose output is on-chain code.",
    prominent: true,
  },
  sdk: {
    label: "SDKs",
    description: "Libraries that build transactions and bring their own way to reach the chain.",
    prominent: true,
  },
  library: {
    label: "Serialization & Protocol Libraries",
    description: "Lower-level libraries for encoding, addresses and the node's protocols. You bring the chain access.",
    prominent: false,
  },
  wallet: {
    label: "Wallets & Signing",
    description: "Connect an app to users' wallets, embed or run a wallet, or sign with keys and hardware.",
    prominent: true,
  },
  // --------------------------------------------------------------------------
  // Chain access is a stack. Pick the layer a tool operates at:
  //   api      a third party runs it ........ you get a URL or a key
  //   indexer  you host a store ............. ingests chain data and serves it back
  //   node     the node, or a front to it ... no store of its own
  // --------------------------------------------------------------------------
  api: {
    label: "Hosted APIs & Providers",
    description: "Services a third party runs. You get a URL or a key and run nothing.",
    prominent: true,
  },
  indexer: {
    label: "Indexers & Data",
    description: "Software you host that ingests chain data and stores, streams or serves it.",
    prominent: true,
  },
  node: {
    label: "Nodes & Node Interfaces",
    description: "A Cardano or layer-2 node, or a program that exposes or bootstraps your own node.",
    prominent: true,
  },
  ai: {
    label: "AI & Agent Tools",
    description: "Tools whose main job is to give an AI agent Cardano knowledge, chain data or payments.",
    prominent: true,
  },
  "dev-env": {
    label: "Devnets, Testing & Debugging",
    description: "Local networks, emulators, test wallets, debuggers, decoders and editor extensions.",
    prominent: false,
  },
  operations: {
    label: "Operator Tools",
    description: "For running a stake pool, a node or a DRep role in production.",
    prominent: false,
  },
  oracle: {
    label: "Oracles",
    description: "Networks that publish outside data, such as prices, on-chain for smart contracts to read.",
    prominent: false,
  },
  bridge: {
    label: "Bridges",
    description: "Networks and services that move messages or tokens between Cardano and other chains.",
    prominent: false,
  },
  payments: {
    label: "Payments & Stablecoins",
    description: "APIs and services for issuing stablecoins, moving money between bank accounts and the chain, and accepting payments.",
    prominent: false,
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
