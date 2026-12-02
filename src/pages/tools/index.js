import React, { useState, useMemo, useEffect, useCallback } from "react";
import Layout from "@theme/Layout";
import { PageMetadata } from "@docusaurus/theme-common";
import ogCards from "@site/static/img/og/pages/manifest.json";
import { useHistory, useLocation } from "@docusaurus/router";
import useIsBrowser from "@docusaurus/useIsBrowser";
import _debounce from "lodash/debounce";
import clsx from "clsx";

import PageCTA from "@site/src/components/PageCTA";
import ToolSort, { readSortOption, SORT_IDS } from "@site/src/components/tools/ToolSort";
import {
  readSearchTags,
  replaceSearchTags,
} from "@site/src/components/tools/tagQueryString";
import SiteHero from "@site/src/components/SiteHero";
import ToolCard from "@site/src/components/ToolCard";

import {
  Tools,
  Categories,
  Properties,
  CategoryList,
  LanguageList,
  InterfaceList,
} from "@site/src/data/builder-tools/catalog";

import browse from "@site/src/components/browse/browser.module.css";
import styles from "./styles.module.css";

const TITLE = "Builder Tools";
const DESCRIPTION = "Tools to help you build on Cardano";
const HERO_DESCRIPTION = "Every tool for you to build with Cardano.";

const SearchNameQueryKey = "name";
const RESULTS_ID = "tools-results";
const COUNT_ID = "tools-count";
const FILTERS_ID = "tools-filters";

// The default view renders this many tools per category: two rows of three.
// The stylesheet hides the last ones where the list has fewer columns, so it
// stays two rows (three cards in a single column). A category's own view
// shows all of them.
const GROUP_CAP = 6;

// A label this long takes a full row of the two-column facet grid.
const WIDE_LABEL = 8;

const FLAT_HEADINGS = {
  [SORT_IDS.NEWEST]: "Newest first",
  [SORT_IDS.ALPHABETICAL]: "A to Z",
};

// `Tools` keeps the order entries were appended to tools.js, so a higher
// index is a more recent addition.
const INSERTION_RANK = new Map(Tools.map((tool, i) => [tool.slug, i]));
const byNewest = (a, b) => INSERTION_RANK.get(b.slug) - INSERTION_RANK.get(a.slug);
const byTitle = (a, b) => a.title.localeCompare(b.title);
// Inside a category: maintainer picks lead, then the most recent additions.
const byPickThenNewest = (a, b) =>
  Number(b.maintainerPick) - Number(a.maintainerPick) || byNewest(a, b);

// Search reads what the card shows: name, description, category and chips.
const SEARCH_TEXT = new Map(
  Tools.map((tool) => [
    tool.slug,
    [
      tool.title,
      tool.description,
      Categories[tool.category]?.label,
      ...tool.properties.map((p) => Properties[p]?.label),
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase(),
  ])
);

function readSearchName(search) {
  return new URLSearchParams(search).get(SearchNameQueryKey) || "";
}

function splitTags(tags) {
  return {
    category: tags.find((t) => CategoryList.includes(t)) ?? null,
    languages: tags.filter((t) => LanguageList.includes(t)),
    interfaces: tags.filter((t) => InterfaceList.includes(t)),
  };
}

// AND across the groups (search, category, language, interface), OR inside
// Language and inside Interface.
function matches(tool, { category, languages, interfaces, terms }) {
  if (category && tool.category !== category) return false;
  if (languages.length && !languages.some((l) => tool.properties.includes(l))) return false;
  if (interfaces.length && !interfaces.some((i) => tool.properties.includes(i))) return false;
  if (terms.length) {
    const text = SEARCH_TEXT.get(tool.slug);
    if (!terms.every((term) => text.includes(term))) return false;
  }
  return true;
}

// How many tools each option would leave, given every other group's choice.
function facetCounts(query) {
  const tally = (tools, keysOf) => {
    const counts = {};
    tools.forEach((tool) =>
      keysOf(tool).forEach((key) => {
        counts[key] = (counts[key] || 0) + 1;
      })
    );
    return counts;
  };
  const anyCategory = Tools.filter((t) => matches(t, { ...query, category: null }));
  return {
    all: anyCategory.length,
    category: tally(anyCategory, (t) => [t.category]),
    language: tally(
      Tools.filter((t) => matches(t, { ...query, languages: [] })),
      (t) => t.properties
    ),
    interface: tally(
      Tools.filter((t) => matches(t, { ...query, interfaces: [] })),
      (t) => t.properties
    ),
  };
}

function useDirectory() {
  const location = useLocation();
  // The static page has no query string, so the first render ignores it and
  // matches the server's markup. After that the URL is read during render,
  // so a control shows its new state without waiting for an effect.
  const isBrowser = useIsBrowser();
  const search = isBrowser ? location.search : "";

  return useMemo(() => {
    const searchName = readSearchName(search);
    const sortOption = readSortOption(search);
    const query = {
      ...splitTags(readSearchTags(search)),
      terms: searchName.toLowerCase().split(/\s+/).filter(Boolean),
    };
    const filtered = Tools.filter((tool) => matches(tool, query));
    // Counted from the tags the taxonomy knows, so an old link with a retired
    // tag shows the plain default view.
    const activeFilters =
      (query.category ? 1 : 0) + query.languages.length + query.interfaces.length;
    const isUnfiltered = activeFilters === 0 && query.terms.length === 0;

    let groups;
    if (sortOption === SORT_IDS.CATEGORY) {
      groups = CategoryList.map((id) => {
        const tools = filtered.filter((t) => t.category === id).sort(byPickThenNewest);
        const capped = isUnfiltered && tools.length > GROUP_CAP;
        return {
          id,
          title: Categories[id].label,
          description: Categories[id].description,
          total: tools.length,
          tools: capped ? tools.slice(0, GROUP_CAP) : tools,
          capped,
        };
      }).filter((group) => group.total > 0);
    } else {
      groups = [
        {
          id: sortOption,
          title: FLAT_HEADINGS[sortOption],
          total: filtered.length,
          tools: [...filtered].sort(sortOption === SORT_IDS.NEWEST ? byNewest : byTitle),
          flat: true,
        },
      ].filter((group) => group.total > 0);
    }

    return {
      query,
      searchName,
      groups,
      matchCount: filtered.length,
      isUnfiltered,
      activeFilters,
      counts: facetCounts(query),
    };
  }, [search]);
}

// A filter change can leave the reader far below a list that just got
// short. Bring the top of the results back, without animation.
function keepResultsInView() {
  requestAnimationFrame(() => {
    const results = document.getElementById(RESULTS_ID);
    if (results && results.getBoundingClientRect().top < 0) {
      results.scrollIntoView();
    }
  });
}

function focusCount() {
  requestAnimationFrame(() => {
    document.getElementById(COUNT_ID)?.focus({ preventScroll: true });
  });
}

function useFilterActions() {
  const history = useHistory();
  const location = useLocation();

  const writeTags = useCallback(
    (nextTags) => {
      history.replace({
        ...location,
        search: replaceSearchTags(location.search, nextTags),
      });
      keepResultsInView();
    },
    [history, location]
  );

  const tags = readSearchTags(location.search);

  return {
    setCategory: (id) =>
      writeTags([...(id ? [id] : []), ...tags.filter((t) => !CategoryList.includes(t))]),
    toggle: (id) =>
      writeTags(tags.includes(id) ? tags.filter((t) => t !== id) : [...tags, id]),
    clearFilters: () => {
      writeTags([]);
      focusCount();
    },
    clearSearch: () => {
      const params = new URLSearchParams(location.search);
      params.delete(SearchNameQueryKey);
      history.replace({ ...location, search: params.toString() });
      focusCount();
    },
  };
}

/* The header's circle artwork, the designers' own exports as a theme pair:
   the gradient and hole shading differ per theme, not just the hole colour,
   so each theme gets its file. The files ride CSS backgrounds rather than
   an <img> pair — a background in an unmatched theme selector is never
   fetched, so a visit downloads only its own theme's ~300 KB. */
function HeroRings() {
  return (
    <div className={styles.heroRings} aria-hidden="true">
      <div className={styles.heroRingsArt} />
    </div>
  );
}

function SearchBox() {
  const history = useHistory();
  const location = useLocation();
  const [value, setValue] = useState("");

  useEffect(() => {
    setValue(readSearchName(location.search));
  }, [location.search]);

  // replace, not push: one search is one step for the Back button, not one
  // per pause in typing.
  const writeSearch = useMemo(
    () =>
      _debounce((text) => {
        const params = new URLSearchParams(history.location.search);
        params.delete(SearchNameQueryKey);
        if (text) params.set(SearchNameQueryKey, text);
        history.replace({ ...history.location, search: params.toString() });
      }, 200),
    [history]
  );
  useEffect(() => () => writeSearch.cancel(), [writeSearch]);

  return (
    <div role="search">
      <label htmlFor="tools-search" className={styles.srOnly}>
        Search tools
      </label>
      <input
        id="tools-search"
        type="search"
        className={clsx(browse.searchInput, styles.searchInput)}
        placeholder="Search tools"
        value={value}
        onChange={(e) => {
          setValue(e.target.value);
          writeSearch(e.target.value);
        }}
      />
    </div>
  );
}

function toolCount(n) {
  return `${n} ${n === 1 ? "tool" : "tools"}`;
}

function Option({ type, name, label, count, checked, onChange, wide }) {
  const disabled = count === 0 && !checked;
  return (
    <li className={clsx(wide && styles.optionWide)}>
      <label className={clsx(browse.checkRow, styles.option, disabled && styles.optionDisabled)}>
        <input type={type} name={name} checked={checked} disabled={disabled} onChange={onChange} />
        <span className={styles.optionLabel}>{label}</span>
        <span className={styles.optionCount}>
          {count}
          <span className={styles.srOnly}> {count === 1 ? "tool" : "tools"}</span>
        </span>
      </label>
    </li>
  );
}

// Category is always open: it is the list's table of contents.
function CategoryGroup({ children }) {
  return (
    <div className={browse.filterSection}>
      <fieldset className={styles.fieldset}>
        <legend className={styles.legend}>Category</legend>
        <ul className={browse.checkList}>{children}</ul>
      </fieldset>
    </div>
  );
}

// Language and Interface fold, so the sidebar fits a laptop window and stays
// in view while the list scrolls. A group that holds a choice opens itself.
function FacetGroup({ legend, selectedCount, children }) {
  const [toggled, setToggled] = useState(null);
  const open = toggled ?? selectedCount > 0;
  return (
    <div className={browse.filterSection}>
      <details
        className={styles.facet}
        open={open}
        onToggle={(e) => setToggled(e.currentTarget.open)}
      >
        <summary className={styles.facetSummary}>
          <span className={styles.legendText}>{legend}</span>
          {selectedCount > 0 && (
            <span className={styles.optionCount}>{selectedCount} selected</span>
          )}
        </summary>
        <fieldset className={styles.fieldset}>
          <legend className={styles.srOnly}>{legend}</legend>
          <ul className={clsx(browse.checkList, styles.optionColumns)}>{children}</ul>
        </fieldset>
      </details>
    </div>
  );
}

function Filters({ directory }) {
  const { query, counts, activeFilters } = directory;
  const { setCategory, toggle, clearFilters } = useFilterActions();
  const [open, setOpen] = useState(false);

  const facet = (list, selected, facetCountsFor) =>
    list.map((id) => (
      <Option
        key={id}
        type="checkbox"
        label={Properties[id].label}
        count={facetCountsFor[id] || 0}
        checked={selected.includes(id)}
        onChange={() => toggle(id)}
        wide={Properties[id].label.length >= WIDE_LABEL}
      />
    ));

  return (
    <>
      {/* Below the desktop width the groups fold away so the results are not
          pushed down a screen. */}
      <button
        type="button"
        className={clsx("button button--outline button--primary button--block", styles.filtersToggle)}
        aria-expanded={open}
        aria-controls={FILTERS_ID}
        onClick={() => setOpen((prev) => !prev)}
      >
        {activeFilters > 0 ? `Filters (${activeFilters})` : "Filters"}
      </button>
      <div id={FILTERS_ID} className={clsx(styles.filters, open && styles.filtersOpen)}>
        {activeFilters > 0 && (
          <button
            type="button"
            onClick={clearFilters}
            className={clsx(browse.clearButton, styles.clear)}
          >
            Clear filters
          </button>
        )}
        <CategoryGroup>
          <Option
            type="radio"
            name="tools-category"
            label="All"
            count={counts.all}
            checked={!query.category}
            onChange={() => setCategory(null)}
          />
          {CategoryList.map((id) => (
            <Option
              key={id}
              type="radio"
              name="tools-category"
              label={Categories[id].label}
              count={counts.category[id] || 0}
              checked={query.category === id}
              onChange={() => setCategory(id)}
            />
          ))}
        </CategoryGroup>
        <FacetGroup legend="Language" selectedCount={query.languages.length}>
          {facet(LanguageList, query.languages, counts.language)}
        </FacetGroup>
        <FacetGroup legend="Interface" selectedCount={query.interfaces.length}>
          {facet(InterfaceList, query.interfaces, counts.interface)}
        </FacetGroup>
      </div>
    </>
  );
}

function Group({ group }) {
  const { setCategory } = useFilterActions();
  const headingId = `tools-group-${group.id}`;
  return (
    <section className={styles.group} aria-labelledby={headingId}>
      <header className={styles.groupHeader}>
        <div className={styles.groupTitleRow}>
          <h2 className={styles.groupTitle} id={headingId}>
            {group.title}
          </h2>
          <span className={styles.groupCount}>{toolCount(group.total)}</span>
          {group.capped && (
            <button
              type="button"
              className={clsx(browse.clearButton, styles.showAll)}
              aria-label={`Show all ${group.total} tools in ${group.title}`}
              onClick={() => {
                // The button leaves with the cap, so focus moves to the count
                // line rather than falling back to the page.
                setCategory(group.id);
                focusCount();
              }}
            >
              {`Show all ${group.total}`}
            </button>
          )}
        </div>
        {group.description && <p className={styles.groupDescription}>{group.description}</p>}
      </header>
      <ul className={clsx(styles.grid, group.capped && styles.gridCapped)}>
        {group.tools.map((tool) => (
          <li key={tool.slug}>
            <ToolCard tool={tool} showCategory={group.flat} />
          </li>
        ))}
      </ul>
    </section>
  );
}

function EmptyState({ directory }) {
  const { clearFilters, clearSearch } = useFilterActions();
  const { searchName, activeFilters } = directory;
  return (
    <div className={browse.empty}>
      <p>
        {searchName
          ? `No tool matches "${searchName}"${activeFilters > 0 ? " with these filters" : ""}.`
          : "No tool matches these filters."}
      </p>
      <div className={styles.emptyActions}>
        {searchName && (
          <button type="button" className="button button--outline button--primary" onClick={clearSearch}>
            Clear search
          </button>
        )}
        {activeFilters > 0 && (
          <button type="button" className="button button--outline button--primary" onClick={clearFilters}>
            Clear filters
          </button>
        )}
      </div>
    </div>
  );
}

function ToolsPage() {
  const directory = useDirectory();
  const { groups, matchCount, isUnfiltered } = directory;

  return (
    <Layout title={TITLE} description={DESCRIPTION}>
      <PageMetadata image={ogCards.tools} />
      {/* The hero carries the page's h1, so it sits inside the main landmark
          with everything else. */}
      <main className={styles.page}>
        <SiteHero title={TITLE} description={HERO_DESCRIPTION} art={<HeroRings />} />
        <div className={clsx("container", styles.browse)}>
          <aside className={clsx(browse.sidebar, styles.sidebar)} aria-label="Find tools">
            <SearchBox />
            <a
              href={`#${COUNT_ID}`}
              className={styles.skipLink}
              onClick={(e) => {
                e.preventDefault();
                document.getElementById(COUNT_ID)?.focus();
              }}
            >
              Skip to results
            </a>
            <Filters directory={directory} />
          </aside>

          <section id={RESULTS_ID} className={clsx(browse.results, styles.results)} aria-label="Tools">
            <div className={styles.resultsHeader}>
              <p id={COUNT_ID} role="status" tabIndex={-1} className={clsx(browse.resultsCount, styles.count)}>
                {isUnfiltered
                  ? toolCount(matchCount)
                  : `${matchCount} of ${toolCount(Tools.length)}`}
              </p>
              <ToolSort />
            </div>
            {groups.length === 0 ? (
              <EmptyState directory={directory} />
            ) : (
              groups.map((group) => <Group key={group.id} group={group} />)
            )}
          </section>
        </div>
        <PageCTA
          title="Built a tool for Cardano?"
          description="Add it to this page. The submission process is open and lightweight."
          buttons={[{ href: "/docs/contribute/portal-contribute", label: "Add your tool" }]}
        />
      </main>
    </Layout>
  );
}

export default ToolsPage;
