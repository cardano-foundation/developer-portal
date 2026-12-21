import React, { useState, useMemo, useEffect } from "react";
import { useHistory, useLocation } from "@docusaurus/router";
import _debounce from "lodash/debounce";
import clsx from "clsx";

import browse from "./browser.module.css";
import styles from "./directory.module.css";

// The search field of a directory page. The text lives in the URL under
// `queryKey`, so a search can be linked and survives a reload.
export default function SearchBox({ id, label, queryKey }) {
  const history = useHistory();
  const location = useLocation();
  const [value, setValue] = useState("");

  useEffect(() => {
    setValue(new URLSearchParams(location.search).get(queryKey) || "");
  }, [location.search, queryKey]);

  // replace, not push: one search is one step for the Back button, not one
  // per pause in typing.
  const writeSearch = useMemo(
    () =>
      _debounce((text) => {
        const params = new URLSearchParams(history.location.search);
        params.delete(queryKey);
        if (text) params.set(queryKey, text);
        history.replace({ ...history.location, search: params.toString() });
      }, 200),
    [history, queryKey]
  );
  useEffect(() => () => writeSearch.cancel(), [writeSearch]);

  return (
    <div role="search">
      <label htmlFor={id} className={styles.srOnly}>
        {label}
      </label>
      <input
        id={id}
        type="search"
        className={clsx(browse.searchInput, styles.searchInput)}
        placeholder={label}
        value={value}
        onChange={(e) => {
          setValue(e.target.value);
          writeSearch(e.target.value);
        }}
      />
    </div>
  );
}
