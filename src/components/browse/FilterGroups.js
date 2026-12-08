import React, { useState } from "react";
import clsx from "clsx";

import browse from "./browser.module.css";
import styles from "./directory.module.css";

// A label this long takes a full row of the two-column facet grid.
const WIDE_LABEL = 8;

// One row: the control, its label and how many items the option would leave.
// `unit(count)` names what is counted, for screen readers.
function Option({ type, name, label, count, unit, checked, onChange, wide }) {
  const disabled = count === 0 && !checked;
  return (
    <li className={clsx(wide && styles.optionWide)}>
      <label className={clsx(browse.checkRow, styles.option, disabled && styles.optionDisabled)}>
        <input type={type} name={name} checked={checked} disabled={disabled} onChange={onChange} />
        <span className={styles.optionLabel}>{label}</span>
        <span className={styles.optionCount}>
          {count}
          <span className={styles.srOnly}> {unit(count)}</span>
        </span>
      </label>
    </li>
  );
}

// One choice, with "All" first. Always open: it is the list's table of
// contents. `options` is [{ id, label, count }].
export function RadioGroup({ legend, name, options, allCount, value, onChange, unit }) {
  return (
    <div className={browse.filterSection}>
      <fieldset className={styles.fieldset}>
        <legend className={styles.legend}>{legend}</legend>
        <ul className={browse.checkList}>
          <Option
            type="radio"
            name={name}
            label="All"
            count={allCount}
            unit={unit}
            checked={!value}
            onChange={() => onChange(null)}
          />
          {options.map((option) => (
            <Option
              key={option.id}
              type="radio"
              name={name}
              label={option.label}
              count={option.count}
              unit={unit}
              checked={value === option.id}
              onChange={() => onChange(option.id)}
            />
          ))}
        </ul>
      </fieldset>
    </div>
  );
}

// Any number of choices. The group folds, so the sidebar fits a laptop window
// and stays in view while the list scrolls. A group that holds a choice opens
// itself. `fold={false}` keeps a short group open.
export function FacetGroup({ legend, options, selected, onToggle, unit, fold = true }) {
  const [toggled, setToggled] = useState(null);
  const open = toggled ?? selected.length > 0;
  const list = (
    <ul className={clsx(browse.checkList, styles.optionColumns)}>
      {options.map((option) => (
        <Option
          key={option.id}
          type="checkbox"
          label={option.label}
          count={option.count}
          unit={unit}
          checked={selected.includes(option.id)}
          onChange={() => onToggle(option.id)}
          wide={option.label.length >= WIDE_LABEL}
        />
      ))}
    </ul>
  );
  if (!fold) {
    return (
      <div className={browse.filterSection}>
        <fieldset className={styles.fieldset}>
          <legend className={styles.legend}>{legend}</legend>
          {list}
        </fieldset>
      </div>
    );
  }
  return (
    <div className={browse.filterSection}>
      <details
        className={styles.facet}
        open={open}
        onToggle={(e) => setToggled(e.currentTarget.open)}
      >
        <summary className={styles.facetSummary}>
          <span className={styles.legendText}>{legend}</span>
          {selected.length > 0 && (
            <span className={styles.optionCount}>{selected.length} selected</span>
          )}
        </summary>
        <fieldset className={styles.fieldset}>
          <legend className={styles.srOnly}>{legend}</legend>
          {list}
        </fieldset>
      </details>
    </div>
  );
}
