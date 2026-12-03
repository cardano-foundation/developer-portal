import React, { useState } from "react";
import clsx from "clsx";

import browse from "./browser.module.css";
import styles from "./directory.module.css";

// The filter groups of a directory page. Below the desktop width they fold
// behind one button so the results are not pushed down a screen.
export default function FilterPanel({ id, activeFilters, onClear, children }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        className={clsx("button button--outline button--primary button--block", styles.filtersToggle)}
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((prev) => !prev)}
      >
        {activeFilters > 0 ? `Filters (${activeFilters})` : "Filters"}
      </button>
      <div id={id} className={clsx(styles.filters, open && styles.filtersOpen)}>
        {activeFilters > 0 && (
          <button
            type="button"
            onClick={onClear}
            className={clsx(browse.clearButton, styles.clear)}
          >
            Clear filters
          </button>
        )}
        {children}
      </div>
    </>
  );
}
