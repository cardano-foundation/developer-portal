// Shared helpers for the builder-tools listing: NEW badge for recently added
// tools, card blurbs and the order inside a category.

import {
  Categories,
  Tools,
  RECENT_TOOLS_COUNT,
} from "@site/src/data/builder-tools/catalog";

const RECENT_SLUGS = new Set(
  Tools.slice(-RECENT_TOOLS_COUNT).map((s) => s.slug)
);

export function getToolBlurb(tool) {
  return tool.tagline || tool.description || "";
}

export function isRecent(tool) {
  return RECENT_SLUGS.has(tool.slug);
}

// A category's tools in the order the /tools page lists them: maintainer picks
// lead, then the most recent additions. A category marked `alphabetical` in
// tags.js runs A to Z instead. `Tools` ends with the newest entries.
export function toolsInCategory(id) {
  const tools = Tools.filter((tool) => tool.category === id);
  if (Categories[id]?.alphabetical) {
    return tools.sort((a, b) => a.title.localeCompare(b.title));
  }
  return tools
    .reverse()
    .sort((a, b) => Number(b.maintainerPick) - Number(a.maintainerPick));
}
