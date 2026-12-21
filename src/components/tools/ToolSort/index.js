import React, { useCallback } from "react";
import { useHistory, useLocation } from "@docusaurus/router";

import SortSelect from "@site/src/components/browse/SortSelect";

export const SortQueryStringKey = "sort";

// "Most active" is intentionally omitted: tools have no on-chain tx data.
export const SORT_IDS = {
  CATEGORY: "category",
  NEWEST: "newest",
  ALPHABETICAL: "alphabetical",
};

// By category leads: the list is grouped under the category headings, with
// maintainer picks first in each. The other two orders are one flat list.
export const DEFAULT_SORT = SORT_IDS.CATEGORY;

export const SORT_OPTIONS = [
  { id: SORT_IDS.CATEGORY, label: "By category" },
  { id: SORT_IDS.NEWEST, label: "Newest" },
  { id: SORT_IDS.ALPHABETICAL, label: "A to Z" },
];

// An unknown value, including the retired "featured", falls back to the
// default, which also puts maintainer picks first.
export function readSortOption(search) {
  const value = new URLSearchParams(search).get(SortQueryStringKey);
  if (!value) return DEFAULT_SORT;
  return SORT_OPTIONS.some((o) => o.id === value) ? value : DEFAULT_SORT;
}

export default function ToolSort() {
  const location = useLocation();
  const history = useHistory();
  const current = readSortOption(location.search);

  const handleChange = useCallback(
    (value) => {
      const next = new URLSearchParams(location.search);
      if (value === DEFAULT_SORT) {
        next.delete(SortQueryStringKey);
      } else {
        next.set(SortQueryStringKey, value);
      }
      history.replace({ ...location, search: next.toString() });
    },
    [location, history]
  );

  return <SortSelect options={SORT_OPTIONS} value={current} onChange={handleChange} />;
}
