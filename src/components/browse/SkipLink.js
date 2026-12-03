import React from "react";

import styles from "./directory.module.css";

// Shown only while it has keyboard focus: jumps past the filters to the
// element with `targetId`, which must be focusable.
export default function SkipLink({ targetId }) {
  return (
    <a
      href={`#${targetId}`}
      className={styles.skipLink}
      onClick={(e) => {
        e.preventDefault();
        document.getElementById(targetId)?.focus();
      }}
    >
      Skip to results
    </a>
  );
}
