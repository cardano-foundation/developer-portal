# Builder Tools: how the code fits together

The `/tools` page is a filterable directory of developer tools. This note maps where everything lives and the contracts that keep it working.

## Feature map

- `src/data/builder-tools/`, the data layer: `tools.js` (the entries), `tags.js` (taxonomy: categories + language/interface properties), `validation.js` (build-time checks), `slug.js` (the `/tools/<slug>` derivation), `catalog.js` (adapter, see below).
- `src/data/builder-tools.js`, entry point: imports the entries, validates each at build time, exports them with the taxonomy.
- `src/pages/tools/index.js`, the `/tools` page: hero, a sidebar with search and filters, and one list grouped by category, with a sort control.
- `plugins/tools-routes/`, Docusaurus plugin that generates a static `/tools/<slug>` route per tool, rendered by `src/components/ToolDetail/`.
- `src/components/`, the UI: `ToolCard` (the card in the list and under a tool's page), `ToolIcon`, `PageCTA`, `SiteHero`, the sidebar and card surface shared with the templates pages in `src/components/browse/`, plus `src/components/tools/` (`ToolSort`, `Tooltip`, `InfoDot`, and the `tagQueryString.js` URL helpers).
- `src/utils/toolDisplay.js`, shared listing helpers: recent/NEW badge, card blurb and the order inside a category.

## Data flow

`tools.js` (entries) → `builder-tools.js` (validate + sort) → `catalog.js` (adds the URL `slug`, shapes entries for the components) → page + components.

## Relationship to cardano.org

The UX began as a port of the `/apps` feature in the cardano-org repo, originally kept name-for-name in sync. The two implementations have since diverged (this side moved to shared Infima primitives and portal component names), so treat cardano-org as this feature's ancestor, not a mirror: port ideas deliberately, not diffs.

## Contracts to not break

- The `/tools/<slug>` derivation lives in `slug.js`, shared by `catalog.js` and `plugins/tools-routes`, so generated routes and detail-page lookups can't diverge.
- `tools.js` must stay plain data: no `import`, no `require()`, no second export. `plugins/tools-routes` evaluates the array in a sandbox to build the routes and check screenshot files.
- The `?tags=` URL format is owned by `src/components/tools/tagQueryString.js`; the page reads and writes it through those helpers. Links from docs and detail pages use it, so the parameter names (`tags`, `name`, `sort`) must keep working.
- `category` and `properties` values must exist in `tags.js`; `yarn build` fails otherwise (see `validation.js`).
- Screenshots are checked in two places: `validation.js` checks the entry shape (paths under `/img/tools/screenshots/`, alt text, at most three), `plugins/tools-routes` checks that the files exist in `static/`, stay under 500 KB, and measures them so the images reserve their space before they load.

## Adding or curating tools

Contributor guide: `docs/contribute/portal-contribute.md` (what belongs here, taxonomy, curation and removal, maintainer picks). Entry format: header comment in `tools.js`.
