import React from "react";

import styles from "./SortSelect.module.css";

// The sort control of a directory page. `options` is [{ id, label }].
export default function SortSelect({ options, value, onChange }) {
  return (
    <label className={styles.sortLabel}>
      <span className={styles.sortLabelText}>Sort</span>
      <select
        className={styles.sortSelect}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      >
        {options.map((opt) => (
          <option key={opt.id} value={opt.id}>
            {opt.label}
          </option>
        ))}
      </select>
    </label>
  );
}
