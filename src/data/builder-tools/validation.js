import { difference } from "@site/src/utils/arrays";
import { CategoryList, PropertyList } from "./tags";

const MAX_SCREENSHOTS = 3;
const SCREENSHOT_DIR = "/img/tools/screenshots/";
const TAGLINE_MAX = 110;
const SCREENSHOT_EXT = /\.(png|jpe?g|webp)$/i;

// Fail-fast on common errors (runs at build via builder-tools.js).
export function ensureBuilderToolValid(tool) {
  function checkFields() {
    const validKeys = [
      "title",
      "description",
      "tagline",
      "icon",
      "website",
      "docs",
      "repository",
      "openSource",
      "category",
      "properties",
      "maintainerPick",
      "screenshots",
    ];
    const unknownKeys = difference(Object.keys(tool), validKeys);
    if (unknownKeys.length > 0) {
      throw new Error(`Unknown attribute names=[${unknownKeys.join(",")}]`);
    }
  }

  function checkTitle() {
    if (!tool.title) throw new Error("title is missing");
  }

  function checkDescription() {
    if (!tool.description) throw new Error("description is missing");
  }

  // Optional. The card shows it in place of the description, so it has to fit
  // there whole at every width.
  function checkTagline() {
    if (typeof tool.tagline === "undefined") return;
    if (typeof tool.tagline !== "string" || !tool.tagline.endsWith(".")) {
      throw new Error("tagline must be a sentence ending with a period");
    }
    if (tool.tagline.length > TAGLINE_MAX) {
      throw new Error(
        `tagline has ${tool.tagline.length} characters, the limit is ${TAGLINE_MAX}`
      );
    }
  }

  function checkWebsite() {
    if (!tool.website) throw new Error("website is missing");
    if (
      !(tool.website.startsWith("http://") || tool.website.startsWith("https://"))
    ) {
      throw new Error(`website does not look like a valid url: ${tool.website}`);
    }
  }

  function checkCategory() {
    if (!tool.category || !CategoryList.includes(tool.category)) {
      throw new Error(
        `bad category=[${tool.category}]. Available: ${CategoryList.join(", ")}`
      );
    }
  }

  function checkProperties() {
    if (!Array.isArray(tool.properties) || tool.properties.includes("")) {
      throw new Error(`bad properties=[${JSON.stringify(tool.properties)}]`);
    }
    const unknown = difference(tool.properties, PropertyList);
    if (unknown.length > 0) {
      throw new Error(
        `unknown properties=[${unknown.join(", ")}]. Available: ${PropertyList.join(", ")}`
      );
    }
  }

  // The tool's own documentation. A portal page about the tool is not that,
  // so a /docs/ path is refused like any other non-URL.
  function checkDocs() {
    if (typeof tool.docs === "undefined") {
      throw new Error(
        "docs is required. If there is no docs/get-started page, set 'docs: null'."
      );
    }
    if (
      tool.docs !== null &&
      !(
        typeof tool.docs === "string" &&
        (tool.docs.startsWith("http://") || tool.docs.startsWith("https://"))
      )
    ) {
      throw new Error(
        `docs must be the http(s) URL of the tool's own documentation, or null. A page on this site does not count. Got: ${tool.docs}`
      );
    }
  }

  function checkRepository() {
    if (typeof tool.repository === "undefined") {
      throw new Error(
        "repository is required. If the tool has no public source repo, set 'repository: null'."
      );
    }
    if (
      tool.repository != null &&
      !(
        tool.repository.startsWith("http://") ||
        tool.repository.startsWith("https://")
      )
    ) {
      throw new Error(`repository is not a valid url: ${tool.repository}`);
    }
  }

  // Optional. The files themselves (existence, size) are checked by the
  // tools-routes plugin, which runs in Node and can read static/.
  function checkScreenshots() {
    if (typeof tool.screenshots === "undefined") return;
    if (
      !Array.isArray(tool.screenshots) ||
      tool.screenshots.length === 0 ||
      tool.screenshots.length > MAX_SCREENSHOTS
    ) {
      throw new Error(
        `screenshots must be an array of 1 to ${MAX_SCREENSHOTS} entries, or left out`
      );
    }
    tool.screenshots.forEach((shot, i) => {
      const unknownKeys = difference(Object.keys(shot || {}), ["src", "alt"]);
      if (unknownKeys.length > 0) {
        throw new Error(
          `screenshots[${i}] has unknown attribute names=[${unknownKeys.join(",")}]`
        );
      }
      if (
        typeof shot.src !== "string" ||
        !shot.src.startsWith(SCREENSHOT_DIR) ||
        !SCREENSHOT_EXT.test(shot.src)
      ) {
        throw new Error(
          `screenshots[${i}].src must be a .png, .jpg or .webp path under ${SCREENSHOT_DIR}, got ${shot.src}`
        );
      }
      if (typeof shot.alt !== "string" || !shot.alt.trim()) {
        throw new Error(`screenshots[${i}].alt is missing (describe what the image shows)`);
      }
    });
  }

  // Optional. Only an exception is written down: a public repository without an
  // open source license.
  function checkOpenSource() {
    if (typeof tool.openSource === "undefined") return;
    if (tool.openSource !== false || tool.repository == null) {
      throw new Error(
        "openSource can only be false, on a tool with a repository. Leave it out otherwise."
      );
    }
  }

  try {
    checkFields();
    checkTitle();
    checkDescription();
    checkTagline();
    checkWebsite();
    checkCategory();
    checkProperties();
    checkDocs();
    checkRepository();
    checkScreenshots();
    checkOpenSource();
  } catch (e) {
    throw new Error(
      `Builder tool with title=${tool.title} contains errors:\n${e.message}`
    );
  }
}
