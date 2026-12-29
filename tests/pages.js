// One page of each kind. The smoke check opens all of them. When a new kind
// of page ships, add its route here.
module.exports = {
  home: "/",
  tools: "/tools/",
  templates: "/templates/",
  contracts: "/contracts/",
  x402: "/x402/",
  "programmable-tokens": "/programmable-tokens/",
  "query-the-chain": "/docs/developers/curriculum/start-building/query-the-chain/",
  "onboarding-off-chain": "/docs/developers/onboarding/tutorial/off-chain/",
};

// Phone, the narrowest desktop layout in common use, and a wide desktop.
module.exports.WIDTHS = [375, 1024, 1440];
