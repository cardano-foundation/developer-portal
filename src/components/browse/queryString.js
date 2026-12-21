import { useCallback } from "react";
import { useHistory, useLocation } from "@docusaurus/router";
import useIsBrowser from "@docusaurus/useIsBrowser";

// The state of a directory page lives in its URL, one parameter per filter
// group, so a filtered view can be linked and survives a reload.

// The static page has no query string, so the first render ignores it and
// matches the server's markup. After that the URL is read during render, so a
// control shows its new state without waiting for an effect.
export function useSearchString() {
  const location = useLocation();
  const isBrowser = useIsBrowser();
  return isBrowser ? location.search : "";
}

export const readOne = (search, key) => new URLSearchParams(search).get(key) || null;
export const readAll = (search, key) => new URLSearchParams(search).getAll(key);

// Returns write(mutate): `mutate` edits the URLSearchParams in place. replace,
// not push: a filter change is not a step for the Back button.
export function useQueryWriter() {
  const history = useHistory();
  return useCallback(
    (mutate) => {
      const params = new URLSearchParams(history.location.search);
      mutate(params);
      history.replace({ ...history.location, search: params.toString() });
    },
    [history]
  );
}

// Mutations for useQueryWriter: a single-choice group and a multi-choice one.
export const setOne = (key, value) => (params) => {
  params.delete(key);
  if (value) params.set(key, value);
};

export const toggleIn = (key, id) => (params) => {
  const current = params.getAll(key);
  params.delete(key);
  (current.includes(id) ? current.filter((x) => x !== id) : [...current, id]).forEach((x) =>
    params.append(key, x)
  );
};
