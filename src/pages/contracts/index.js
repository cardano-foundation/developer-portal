import React, { useMemo } from "react";
import Layout from "@theme/Layout";
import Head from "@docusaurus/Head";
import { PageMetadata } from "@docusaurus/theme-common";
import ogCards from "@site/static/img/og/pages/manifest.json";
import clsx from "clsx";

import ExternalArrow from "@site/src/components/ExternalArrow";
import PageCTA from "@site/src/components/PageCTA";
import TemplatesHero from "@site/src/components/TemplatesHero";
import SearchBox from "@site/src/components/browse/SearchBox";
import SkipLink from "@site/src/components/browse/SkipLink";
import FilterPanel from "@site/src/components/browse/FilterPanel";
import { RadioGroup, FacetGroup } from "@site/src/components/browse/FilterGroups";
import SortSelect from "@site/src/components/browse/SortSelect";
import EmptyState from "@site/src/components/browse/EmptyState";
import {
  useSearchString,
  useQueryWriter,
  readOne,
  readAll,
  setOne,
  toggleIn,
} from "@site/src/components/browse/queryString";
import { EXTERNAL_LINK_PROPS } from "@site/src/utils/externalLink";
import {
  SortedContracts,
  OnchainLangs,
  OffchainLangs,
  Categories,
  Kinds,
  Sources,
  OnchainList,
  OffchainList,
  CategoryList,
  KindList,
  SourceList,
} from "@site/src/data/contracts/catalog";

import browse from "@site/src/components/browse/browser.module.css";
import directory from "@site/src/components/browse/directory.module.css";
import heroStyles from "@site/src/components/TemplatesHero/styles.module.css";
import styles from "./styles.module.css";

const TITLE = "Cardano Contracts Library";
const DESCRIPTION =
  "A curated aggregator of reference smart contracts from across Cardano. We index proven work from other open sources and link straight to each contract's own repo, organized by use case.";
// The hero takes the short line; DESCRIPTION stays the full version for
// search results and link previews.
const HERO_DESCRIPTION = "Reference contracts from across Cardano, indexed by use case.";
// Where contributors learn to add a contract (the contracts data-layer guide).
const CONTRIBUTE_DOC =
  "https://github.com/cardano-foundation/developer-portal/blob/staging/src/data/contracts/README.md";

const SearchNameQueryKey = "name";
const FILTER_KEYS = ["kind", "category", "onchain", "offchain", "source"];
const RESULTS_ID = "contracts-results";
const COUNT_ID = "contracts-count";
const FILTERS_ID = "contracts-filters";
const SOURCES_ID = "contracts-sources";

const SORT_IDS = { USE_CASE: "use-case", ALPHABETICAL: "alphabetical" };
const DEFAULT_SORT = SORT_IDS.USE_CASE;
const SORT_OPTIONS = [
  { id: SORT_IDS.USE_CASE, label: "By use case" },
  { id: SORT_IDS.ALPHABETICAL, label: "A to Z" },
];

// Search reads what a contract shows, and the collection it comes from: its
// use case, description, category, kind, repository, source and languages.
const SEARCH_TEXT = new Map(
  SortedContracts.map((contract) => [
    contract.repoUrl,
    [
      contract.title,
      contract.description,
      Categories[contract.category].label,
      Kinds[contract.kind].label,
      contract.repoName,
      Sources[contract.source].url && Sources[contract.source].label,
      ...contract.onchain.map((id) => OnchainLangs[id].label),
      ...contract.offchain.map((id) => OffchainLangs[id].label),
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase(),
  ])
);

const contractUnit = (n) => (n === 1 ? "contract" : "contracts");

function contractCount(n) {
  return `${n} ${contractUnit(n)}`;
}

// AND across the groups, OR inside On-chain, inside Off-chain and inside
// Source.
function matches(contract, query) {
  if (query.kind && contract.kind !== query.kind) return false;
  if (query.category && contract.category !== query.category) return false;
  if (query.onchain.length && !query.onchain.some((id) => contract.onchain.includes(id))) return false;
  if (query.offchain.length && !query.offchain.some((id) => contract.offchain.includes(id))) return false;
  if (query.source.length && !query.source.includes(contract.source)) return false;
  if (query.terms.length) {
    const text = SEARCH_TEXT.get(contract.repoUrl);
    if (!query.terms.every((term) => text.includes(term))) return false;
  }
  return true;
}

function tally(contracts, keysOf) {
  const counts = {};
  contracts.forEach((contract) =>
    keysOf(contract).forEach((key) => {
      counts[key] = (counts[key] || 0) + 1;
    })
  );
  return counts;
}

const SOURCE_TOTALS = tally(SortedContracts, (c) => [c.source]);
// The sources that are collections, which leaves out the standalone bucket.
const COLLECTIONS = Object.keys(SOURCE_TOTALS).filter((id) => Sources[id].url).length;

// How many contracts each option would leave, given every other group's
// choice.
function facetCounts(query) {
  const without = (patch) => SortedContracts.filter((c) => matches(c, { ...query, ...patch }));
  const anyKind = without({ kind: null });
  const anyCategory = without({ category: null });
  return {
    allKinds: anyKind.length,
    kind: tally(anyKind, (c) => [c.kind]),
    allCategories: anyCategory.length,
    category: tally(anyCategory, (c) => [c.category]),
    onchain: tally(without({ onchain: [] }), (c) => c.onchain),
    offchain: tally(without({ offchain: [] }), (c) => c.offchain),
    source: tally(without({ source: [] }), (c) => [c.source]),
  };
}

// The locale is fixed so the build and every browser sort the same way.
const byTitle = (a, b) => a.title.localeCompare(b.title, "en");
const byKindThenTitle = (a, b) =>
  KindList.indexOf(a.kind) - KindList.indexOf(b.kind) || byTitle(a, b);

// Contracts with the same title, category and kind are one use case, shown
// once with one box per codebase.
function toUseCases(contracts, order) {
  const byKey = new Map();
  contracts.forEach((contract) => {
    const key = `${contract.category}/${contract.kind}/${contract.title}`;
    if (!byKey.has(key)) {
      byKey.set(key, {
        key,
        title: contract.title,
        category: contract.category,
        kind: contract.kind,
        description: contract.description,
        contracts: [],
      });
    }
    byKey.get(key).contracts.push(contract);
  });
  return [...byKey.values()].sort(order);
}

function useDirectory() {
  const search = useSearchString();

  return useMemo(() => {
    const searchName = readOne(search, SearchNameQueryKey) || "";
    const sortValue = readOne(search, "sort");
    const sort = SORT_OPTIONS.some((o) => o.id === sortValue) ? sortValue : DEFAULT_SORT;
    const kind = readOne(search, "kind");
    const category = readOne(search, "category");
    // Only values the taxonomy knows count, so a link with a retired value
    // shows the plain default view.
    const query = {
      kind: KindList.includes(kind) ? kind : null,
      category: CategoryList.includes(category) ? category : null,
      onchain: readAll(search, "onchain").filter((id) => OnchainList.includes(id)),
      offchain: readAll(search, "offchain").filter((id) => OffchainList.includes(id)),
      source: readAll(search, "source").filter((id) => SourceList.includes(id)),
      terms: searchName.toLowerCase().split(/\s+/).filter(Boolean),
    };
    const filtered = SortedContracts.filter((contract) => matches(contract, query));
    const activeFilters =
      (query.kind ? 1 : 0) +
      (query.category ? 1 : 0) +
      query.onchain.length +
      query.offchain.length +
      query.source.length;

    const groups = (
      sort === SORT_IDS.USE_CASE
        ? CategoryList.map((id) => {
            const inCategory = filtered.filter((c) => c.category === id);
            return {
              id,
              title: Categories[id].label,
              description: Categories[id].description,
              total: inCategory.length,
              // Under a category, examples lead and dApps follow.
              useCases: toUseCases(inCategory, byKindThenTitle),
            };
          })
        : [
            {
              id: sort,
              title: "A to Z",
              total: filtered.length,
              useCases: toUseCases(filtered, byTitle),
              flat: true,
            },
          ]
    ).filter((group) => group.total > 0);

    return {
      query,
      sort,
      searchName,
      groups,
      matchCount: filtered.length,
      activeFilters,
      isUnfiltered: activeFilters === 0 && query.terms.length === 0,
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

// On-chain languages take the accent badge and off-chain SDKs the grey one,
// so the two read apart before their labels are read.
function Badges({ ids, taxonomy, variant }) {
  if (!ids.length) return <span className={styles.none}>None listed</span>;
  return (
    <span className={styles.badges}>
      {ids.map((id) => (
        <span key={id} className={`badge badge--${variant}`}>
          {taxonomy[id].label}
        </span>
      ))}
    </span>
  );
}

// One codebase: a box of its own inside the use case. The whole box is the
// link to the repository.
function Implementation({ contract }) {
  return (
    <li className={clsx(styles.impl, styles.implCols)}>
      <span>
        <a className={styles.implLink} href={contract.repoUrl} {...EXTERNAL_LINK_PROPS}>
          {contract.repoName}
          <span className={directory.srOnly}>, {contract.title}</span>
          <ExternalArrow />
        </a>
        {contract.via && <span className={styles.via}>via {contract.via}</span>}
      </span>
      <span className={styles.cell}>
        <span className={styles.cellLabel}>On-chain</span>
        <Badges ids={contract.onchain} taxonomy={OnchainLangs} variant="primary" />
      </span>
      <span className={styles.cell}>
        <span className={styles.cellLabel}>Off-chain</span>
        <Badges ids={contract.offchain} taxonomy={OffchainLangs} variant="secondary" />
      </span>
    </li>
  );
}

function UseCase({ useCase, showCategory }) {
  const implementations = useCase.contracts.length;
  return (
    <li className={styles.useCase}>
      <div>
        <div className={styles.ucTitleRow}>
          <h3 className={styles.ucTitle}>{useCase.title}</h3>
          {useCase.kind === "dapp" && (
            <span className="badge badge--secondary">{Kinds.dapp.badge}</span>
          )}
          {implementations > 1 && (
            <span className={styles.ucCount}>{implementations} implementations</span>
          )}
          {showCategory && (
            <span className={styles.ucCount}>{Categories[useCase.category].label}</span>
          )}
        </div>
        <p className={styles.ucDesc}>{useCase.description}</p>
      </div>
      <ul className={styles.impls}>
        {useCase.contracts.map((contract) => (
          <Implementation key={contract.repoUrl} contract={contract} />
        ))}
      </ul>
    </li>
  );
}

function Group({ group }) {
  const headingId = `contracts-group-${group.id}`;
  return (
    <section className={directory.group} aria-labelledby={headingId}>
      <header className={directory.groupHeader}>
        <div className={directory.groupTitleRow}>
          <h2 className={directory.groupTitle} id={headingId}>
            {group.title}
          </h2>
          <span className={directory.groupCount}>{contractCount(group.total)}</span>
        </div>
        {group.description && <p className={directory.groupDescription}>{group.description}</p>}
      </header>
      <ul className={styles.ucList}>
        {group.useCases.map((useCase) => (
          <UseCase key={useCase.key} useCase={useCase} showCategory={group.flat} />
        ))}
      </ul>
    </section>
  );
}

// What each collection is and how much of the page comes from it. The count
// filters the list to that source. Its href is the same view as a link, which
// a modified click opens in a new tab.
function SourcesSection({ onShowSource }) {
  return (
    <section className={styles.sources} aria-labelledby={SOURCES_ID}>
      <header className={directory.groupHeader}>
        <h2 className={directory.groupTitle} id={SOURCES_ID}>
          Sources
        </h2>
        <p className={directory.groupDescription}>
          Where the contracts on this page come from. Every link goes to the contract's own
          repository, and the portal hosts none of the code.
        </p>
      </header>
      <ul className={styles.panel}>
        {SourceList.filter((id) => SOURCE_TOTALS[id]).map((id) => (
          <li key={id} className={styles.sourceRow}>
            <span className={styles.sourceName}>
              {Sources[id].url ? (
                <a href={Sources[id].url} {...EXTERNAL_LINK_PROPS}>
                  {Sources[id].label}
                  <ExternalArrow />
                </a>
              ) : (
                Sources[id].label
              )}
            </span>
            <a
              href={`?source=${id}#${RESULTS_ID}`}
              onClick={(e) => {
                if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                e.preventDefault();
                onShowSource(id);
              }}
            >
              {contractCount(SOURCE_TOTALS[id])}
              <span className={directory.srOnly}> from {Sources[id].label}</span>
            </a>
            <span className={styles.sourceAbout}>{Sources[id].about}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function Contracts() {
  const write = useQueryWriter();
  const { query, counts, groups, matchCount, isUnfiltered, activeFilters, searchName, sort } =
    useDirectory();

  const options = (list, taxonomy, countsFor) =>
    list.map((id) => ({ id, label: taxonomy[id].label, count: countsFor[id] || 0 }));
  const filter = (mutate) => {
    write(mutate);
    keepResultsInView();
  };
  const clearFilters = () => {
    write((params) => FILTER_KEYS.forEach((key) => params.delete(key)));
    focusCount();
  };
  const clearSearch = () => {
    write(setOne(SearchNameQueryKey, null));
    focusCount();
  };
  const showSource = (id) => {
    write((params) => {
      [...FILTER_KEYS, SearchNameQueryKey].forEach((key) => params.delete(key));
      params.set("source", id);
    });
    document.getElementById(RESULTS_ID)?.scrollIntoView();
    focusCount();
  };

  return (
    <Layout title={TITLE} description={DESCRIPTION}>
      <Head>
        <meta property="og:title" content={TITLE} />
        <meta property="og:description" content={DESCRIPTION} />
      </Head>
      <PageMetadata image={ogCards.contracts} />
      {/* The hero carries the page's h1, so it sits inside the main landmark
          with everything else. It keeps its own width: the band is shared
          with the App starters tab and must not move across the switch. */}
      <main>
        <TemplatesHero
          title={TITLE}
          description={HERO_DESCRIPTION}
          meta={
            <span className={heroStyles.metaText}>
              {`${contractCount(SortedContracts.length)}, ${COLLECTIONS} collections`}
            </span>
          }
        />
        <div className={directory.page}>
          <div className={clsx("container", directory.browse)}>
            <aside className={clsx(browse.sidebar, directory.sidebar)} aria-label="Find contracts">
              <SearchBox id="contracts-search" label="Search contracts" queryKey={SearchNameQueryKey} />
              <SkipLink targetId={COUNT_ID} />
              <FilterPanel id={FILTERS_ID} activeFilters={activeFilters} onClear={clearFilters}>
                <RadioGroup
                  legend="Kind"
                  name="contracts-kind"
                  options={options(KindList, Kinds, counts.kind)}
                  allCount={counts.allKinds}
                  value={query.kind}
                  onChange={(id) => filter(setOne("kind", id))}
                  unit={contractUnit}
                />
                <RadioGroup
                  legend="Use case"
                  name="contracts-category"
                  options={options(CategoryList, Categories, counts.category)}
                  allCount={counts.allCategories}
                  value={query.category}
                  onChange={(id) => filter(setOne("category", id))}
                  unit={contractUnit}
                />
                <FacetGroup
                  legend="On-chain language"
                  options={options(OnchainList, OnchainLangs, counts.onchain)}
                  selected={query.onchain}
                  onToggle={(id) => filter(toggleIn("onchain", id))}
                  unit={contractUnit}
                  fold={false}
                />
                <FacetGroup
                  legend="Off-chain SDK"
                  options={options(OffchainList, OffchainLangs, counts.offchain)}
                  selected={query.offchain}
                  onToggle={(id) => filter(toggleIn("offchain", id))}
                  unit={contractUnit}
                />
                <FacetGroup
                  legend="Source"
                  options={options(SourceList, Sources, counts.source)}
                  selected={query.source}
                  onToggle={(id) => filter(toggleIn("source", id))}
                  unit={contractUnit}
                />
              </FilterPanel>
            </aside>

            <section id={RESULTS_ID} className={clsx(browse.results, directory.results)} aria-label="Contracts">
              <div className={directory.resultsHeader}>
                <p id={COUNT_ID} role="status" tabIndex={-1} className={clsx(browse.resultsCount, directory.count)}>
                  {isUnfiltered
                    ? contractCount(matchCount)
                    : `${matchCount} of ${contractCount(SortedContracts.length)}`}
                </p>
                <SortSelect
                  options={SORT_OPTIONS}
                  value={sort}
                  onChange={(id) => write(setOne("sort", id === DEFAULT_SORT ? null : id))}
                />
              </div>
              {groups.length === 0 ? (
                <EmptyState
                  noun="contract"
                  searchName={searchName}
                  activeFilters={activeFilters}
                  onClearSearch={clearSearch}
                  onClearFilters={clearFilters}
                />
              ) : (
                groups.map((group) => <Group key={group.id} group={group} />)
              )}
              <SourcesSection onShowSource={showSource} />
            </section>
          </div>
          <PageCTA
            title="Know a contract or a collection that belongs here?"
            description="Add a contract, or propose a collection for the page to index."
            buttons={[{ href: CONTRIBUTE_DOC, label: "Add a contract" }]}
          />
        </div>
      </main>
    </Layout>
  );
}
