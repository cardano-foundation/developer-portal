import React, { useCallback } from "react";
import { useHistory, useLocation } from "@docusaurus/router";

import styles from "./styles.module.css";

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
    (e) => {
      const next = new URLSearchParams(location.search);
      if (e.target.value === DEFAULT_SORT) {
        next.delete(SortQueryStringKey);
      } else {
        next.set(SortQueryStringKey, e.target.value);
      }
      history.replace({ ...location, search: next.toString() });
    },
    [location, history]
  );

  return (
    <label className={styles.sortLabel}>
      <span className={styles.sortLabelText}>Sort</span>
      <select
        className={styles.sortSelect}
        value={current}
        onChange={handleChange}
      >
        {SORT_OPTIONS.map((opt) => (
          <option key={opt.id} value={opt.id}>
            {opt.label}
          </option>
        ))}
      </select>
    </label>
  );
}
