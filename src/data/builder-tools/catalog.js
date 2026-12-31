// ============================================================================
// Builder Tools - catalog (component-facing surface)
// ============================================================================
// Reads the explicit `category` / `properties` / `maintainerPick` now carried by
// each tools.js entry (no more derivation) and shapes them for the tools
// components: adds a `slug` and re-exports the taxonomy. Most entries carry an
// `icon`; where it is null ToolIcon renders a letter-avatar fallback instead.
// ============================================================================

import {
  BuilderTools,
  Categories,
  Properties,
  Tags,
  CategoryList,
  PropertyList,
  LanguageList,
  InterfaceList,
} from "@site/src/data/builder-tools";

export {
  Categories,
  Properties,
  Tags,
  CategoryList,
  PropertyList,
  LanguageList,
  InterfaceList,
};

// The "New" badge marks the last N entries in insertion order.
export const RECENT_TOOLS_COUNT = 5;

// Slug derivation lives in ./slug.js, shared with plugins/tools-routes.
import { slugify } from "./slug";

function adapt(tool) {
  return {
    title: tool.title,
    description: tool.description,
    tagline: tool.tagline ?? null,
    website: tool.website,
    docs: tool.docs ?? null,
    repository: tool.repository ?? null,
    openSource: tool.repository != null && tool.openSource !== false,
    slug: slugify(tool.title),
    category: tool.category,
    properties: tool.properties || [],
    maintainerPick: !!tool.maintainerPick,
    icon: tool.icon ?? null,
    screenshots: tool.screenshots ?? [],
  };
}

// `Tools` keeps insertion order: the last entries are the newest. The page
// sorts from it.
export const Tools = BuilderTools.map(adapt);
