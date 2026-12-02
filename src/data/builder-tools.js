// ============================================================================
// Builder Tools - Main Entry Point
// ============================================================================
// Imports, validates, and exports builder tools data + taxonomy.
// Contributors: edit ./builder-tools/tools.js to add your tool.
// ============================================================================

import { BuilderTools } from "./builder-tools/tools";
import {
  Categories,
  Properties,
  Tags,
  CategoryList,
  PropertyList,
  LanguageList,
  InterfaceList,
} from "./builder-tools/tags";
import { ensureBuilderToolValid } from "./builder-tools/validation";

// Validate all builder tools at build time.
BuilderTools.forEach(ensureBuilderToolValid);

export {
  BuilderTools,
  Categories,
  Properties,
  Tags,
  CategoryList,
  PropertyList,
  LanguageList,
  InterfaceList,
};
