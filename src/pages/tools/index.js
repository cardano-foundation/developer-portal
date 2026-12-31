import React, { useMemo, useCallback, useRef } from "react";
import Layout from "@theme/Layout";
import Link from "@docusaurus/Link";
import { PageMetadata } from "@docusaurus/theme-common";
import ogCards from "@site/static/img/og/pages/manifest.json";
import { useHistory, useLocation } from "@docusaurus/router";
import useIsBrowser from "@docusaurus/useIsBrowser";
import useIsomorphicLayoutEffect from "@docusaurus/useIsomorphicLayoutEffect";
import clsx from "clsx";

import ExternalArrow from "@site/src/components/ExternalArrow";
import PageCTA from "@site/src/components/PageCTA";
import ToolSort, { readSortOption, SORT_IDS } from "@site/src/components/tools/ToolSort";
import {
  readSearchTags,
  replaceSearchTags,
} from "@site/src/components/tools/tagQueryString";
import SiteHero from "@site/src/components/SiteHero";
import ToolCard from "@site/src/components/ToolCard";
import SearchBox from "@site/src/components/browse/SearchBox";
import SkipLink from "@site/src/components/browse/SkipLink";
import FilterPanel from "@site/src/components/browse/FilterPanel";
import { RadioGroup, FacetGroup } from "@site/src/components/browse/FilterGroups";
import EmptyState from "@site/src/components/browse/EmptyState";
import { readAll, toggleIn, useQueryWriter } from "@site/src/components/browse/queryString";

import {
  Tools,
  Categories,
  Properties,
  CategoryList,
  LanguageList,
  InterfaceList,
} from "@site/src/data/builder-tools/catalog";

import browse from "@site/src/components/browse/browser.module.css";
import directory from "@site/src/components/browse/directory.module.css";
import styles from "./styles.module.css";

const TITLE = "Builder Tools";
const DESCRIPTION = "Tools to help you build on Cardano";
const HERO_DESCRIPTION = "Every tool for you to build with Cardano.";

const SearchNameQueryKey = "name";
// The categories opened with "Show all", kept in the URL so they are still
// open when the reader comes back from a tool's page.
const OpenQueryKey = "open";
const RESULTS_ID = "tools-results";
const COUNT_ID = "tools-count";
const FILTERS_ID = "tools-filters";

// The default view renders this many tools per category: two rows of three.
// The stylesheet hides the last ones where the list has fewer columns, so it
// stays two rows (three cards in a single column). "Show all" opens the rest
// in place.
const GROUP_CAP = 6;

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
// A category marked `alphabetical` in tags.js runs A to Z instead.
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
    const opened = readAll(search, OpenQueryKey);

    let groups;
    if (sortOption === SORT_IDS.CATEGORY) {
      groups = CategoryList.map((id) => {
        const tools = filtered
          .filter((t) => t.category === id)
          .sort(Categories[id].alphabetical ? byTitle : byPickThenNewest);
        const canToggle = isUnfiltered && tools.length > GROUP_CAP;
        const capped = canToggle && !opened.includes(id);
        return {
          id,
          title: Categories[id].label,
          description: Categories[id].description,
          link: Categories[id].link,
          total: tools.length,
          tools: capped ? tools.slice(0, GROUP_CAP) : tools,
          canToggle,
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

function toolCount(n) {
  return `${n} ${n === 1 ? "tool" : "tools"}`;
}

const toolUnit = (n) => (n === 1 ? "tool" : "tools");

function Filters({ view: { query, counts, activeFilters } }) {
  const { setCategory, toggle, clearFilters } = useFilterActions();

  const facet = (list, facetCountsFor) =>
    list.map((id) => ({ id, label: Properties[id].label, count: facetCountsFor[id] || 0 }));

  return (
    <FilterPanel id={FILTERS_ID} activeFilters={activeFilters} onClear={clearFilters}>
      <RadioGroup
        legend="Category"
        name="tools-category"
        options={CategoryList.map((id) => ({
          id,
          label: Categories[id].label,
          count: counts.category[id] || 0,
        }))}
        allCount={counts.all}
        value={query.category}
        onChange={setCategory}
        unit={toolUnit}
      />
      <FacetGroup
        legend="Language"
        options={facet(LanguageList, counts.language)}
        selected={query.languages}
        onToggle={toggle}
        unit={toolUnit}
      />
      <FacetGroup
        legend="Interface"
        options={facet(InterfaceList, counts.interface)}
        selected={query.interfaces}
        onToggle={toggle}
        unit={toolUnit}
      />
    </FilterPanel>
  );
}

function Group({ group }) {
  const write = useQueryWriter();
  const listRef = useRef(null);
  const buttonRef = useRef(null);
  // What the click saw, read once the list has its new length.
  const clicked = useRef(null);
  const headingId = `tools-group-${group.id}`;

  const toggleAll = () => {
    clicked.current = {
      shown: [...listRef.current.children].filter((li) => li.offsetHeight > 0).length,
      buttonTop: buttonRef.current.getBoundingClientRect().top,
    };
    write(toggleIn(OpenQueryKey, group.id));
  };

  // Opening moves focus to the first card that was hidden. Closing keeps the
  // button, which still has focus, at the same place on the screen.
  useIsomorphicLayoutEffect(() => {
    if (!clicked.current) return;
    const { shown, buttonTop } = clicked.current;
    clicked.current = null;
    if (group.capped) {
      window.scrollBy(0, buttonRef.current.getBoundingClientRect().top - buttonTop);
    } else {
      listRef.current.children[shown]?.querySelector("a").focus({ preventScroll: true });
    }
  }, [group.capped]);

  return (
    <section className={directory.group} aria-labelledby={headingId}>
      <header className={directory.groupHeader}>
        <h2 className={directory.groupTitle} id={headingId}>
          {group.title}
        </h2>
        {group.description && (
          <p className={directory.groupDescription}>
            {group.description}
            {group.link && (
              <>
                {` ${group.link.lead} `}
                <Link to={group.link.url}>
                  {group.link.label}
                  <span className={styles.linkArrow}>
                    <ExternalArrow />
                  </span>
                </Link>
                .
              </>
            )}
          </p>
        )}
      </header>
      <ul ref={listRef} className={clsx(directory.grid, group.capped && styles.gridCapped)}>
        {group.tools.map((tool) => (
          <li key={tool.slug}>
            <ToolCard tool={tool} showCategory={group.flat} />
          </li>
        ))}
      </ul>
      {group.canToggle && (
        <button
          ref={buttonRef}
          type="button"
          className={clsx("button button--outline button--primary button--sm", styles.showAll)}
          onClick={toggleAll}
        >
          {group.capped ? `Show all ${group.total}` : "Show fewer"}
          <span className={directory.srOnly}> tools in {group.title}</span>
        </button>
      )}
    </section>
  );
}

function ToolsPage() {
  const view = useDirectory();
  const { groups, matchCount, isUnfiltered } = view;
  const { clearFilters, clearSearch } = useFilterActions();

  return (
    <Layout title={TITLE} description={DESCRIPTION}>
      <PageMetadata image={ogCards.tools} />
      {/* The hero carries the page's h1, so it sits inside the main landmark
          with everything else. */}
      <main className={directory.page}>
        <SiteHero title={TITLE} description={HERO_DESCRIPTION} art={<HeroRings />} />
        <div className={clsx("container", directory.browse)}>
          <aside className={clsx(browse.sidebar, directory.sidebar)} aria-label="Find tools">
            <SearchBox id="tools-search" label="Search tools" queryKey={SearchNameQueryKey} />
            <SkipLink targetId={COUNT_ID} />
            <Filters view={view} />
          </aside>

          <section id={RESULTS_ID} className={clsx(browse.results, directory.results)} aria-label="Tools">
            <div className={directory.resultsHeader}>
              <p id={COUNT_ID} role="status" tabIndex={-1} className={clsx(browse.resultsCount, directory.count)}>
                {isUnfiltered
                  ? toolCount(matchCount)
                  : `${matchCount} of ${toolCount(Tools.length)}`}
              </p>
              <ToolSort />
            </div>
            {groups.length === 0 ? (
              <EmptyState
                noun="tool"
                searchName={view.searchName}
                activeFilters={view.activeFilters}
                onClearSearch={clearSearch}
                onClearFilters={clearFilters}
              />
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
