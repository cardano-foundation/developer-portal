// ============================================================================
// Contracts - catalog (component-facing surface)
// ============================================================================
// Shapes the raw contract entries for the page and re-exports the taxonomy.
// adapt() fills the defaults and reads the name each contract's link shows.
// ============================================================================

import {
  SortedContracts as RawSortedContracts,
  OnchainLangs,
  OffchainLangs,
  Categories,
  Kinds,
  OnchainList,
  OffchainList,
  CategoryList,
  KindList,
  DEFAULT_KIND,
} from "@site/src/data/contracts";
import { SOURCES } from "./sources";

export { OnchainLangs, OffchainLangs, Categories, Kinds, OnchainList, OffchainList, CategoryList, KindList };

// A standalone contract (no `source`) files under this id in the Source filter
// and the Sources section.
const STANDALONE = "standalone";

export const Sources = {
  ...SOURCES,
  [STANDALONE]: {
    label: "Other",
    url: null,
    about: "Contracts listed on their own, outside the collections above.",
  },
};

export const SourceList = Object.keys(Sources);

// The name of the GitHub repository, taken straight from the repoUrl.
// validation.js checks that every repoUrl has one.
function repoNameFor(url) {
  return new URL(url).pathname.split("/").filter(Boolean)[1];
}

function adapt(contract) {
  const source = contract.source || STANDALONE;
  // Every contract's link shows its repository's name. A list the contract
  // was found on is named beside it.
  return {
    ...contract,
    source,
    kind: contract.kind || DEFAULT_KIND,
    repoName: repoNameFor(contract.repoUrl),
    via: contract.source && SOURCES[source].list ? SOURCES[source].label : null,
  };
}

export const SortedContracts = RawSortedContracts.map(adapt);
