import React from "react";

import browse from "./browser.module.css";
import styles from "./directory.module.css";

// What a directory page shows when nothing matches, with a way back for each
// thing that narrowed the list. `noun` is one item, such as "tool".
export default function EmptyState({ noun, searchName, activeFilters, onClearSearch, onClearFilters }) {
  return (
    <div className={browse.empty}>
      <p>
        {searchName
          ? `No ${noun} matches "${searchName}"${activeFilters > 0 ? " with these filters" : ""}.`
          : `No ${noun} matches these filters.`}
      </p>
      <div className={styles.emptyActions}>
        {searchName && (
          <button type="button" className="button button--outline button--primary" onClick={onClearSearch}>
            Clear search
          </button>
        )}
        {activeFilters > 0 && (
          <button type="button" className="button button--outline button--primary" onClick={onClearFilters}>
            Clear filters
          </button>
        )}
      </div>
    </div>
  );
}
