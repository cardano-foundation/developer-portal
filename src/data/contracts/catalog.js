// ============================================================================
// Contracts - catalog (component-facing surface)
// ============================================================================
// Shapes the raw contract entries for the page and re-exports the taxonomy.
// adapt() fills the defaults and resolves who a contract is credited to.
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
    about: "Contracts listed on their own, credited to the repository owner.",
  },
};

export const SourceList = Object.keys(Sources);

// The owner of a GitHub repository, taken straight from the repoUrl (no
// display-name overrides; none are needed yet).
function makerLabelFor(url) {
  try {
    return new URL(url).pathname.split("/").filter(Boolean)[0] || "unknown";
  } catch (e) {
    return "unknown";
  }
}

function adapt(contract) {
  const source = contract.source || STANDALONE;
  // A collection that hosts its own code is the credit. A contract from a
  // list, or a standalone one, is credited to the repository owner, and a
  // list is named beside it.
  const hostsItsCode = Boolean(contract.source) && !SOURCES[source].list;
  return {
    ...contract,
    source,
    kind: contract.kind || DEFAULT_KIND,
    credit: hostsItsCode ? SOURCES[source].label : makerLabelFor(contract.repoUrl),
    via: contract.source && SOURCES[source].list ? SOURCES[source].label : null,
  };
}

export const SortedContracts = RawSortedContracts.map(adapt);
