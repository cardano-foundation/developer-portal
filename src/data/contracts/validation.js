import { difference } from "@site/src/utils/arrays";
import { OnchainList, OffchainList, CategoryList, KindList } from "./tags";
import { SOURCE_IDS } from "./sources";

// Fail-fast on common errors (runs at build via src/data/contracts.js).
export function ensureContractValid(contract) {
  function checkFields() {
    const validKeys = [
      "title",
      "description",
      "category",
      "onchain",
      "offchain",
      "repoUrl",
      "source",
      "kind",
    ];
    const unknownKeys = difference(Object.keys(contract), validKeys);
    if (unknownKeys.length > 0) {
      throw new Error(`Unknown attribute names=[${unknownKeys.join(",")}]`);
    }
  }

  function checkRequired(field) {
    if (!contract[field]) throw new Error(`${field} is missing`);
  }

  function checkCategory() {
    if (!CategoryList.includes(contract.category)) {
      throw new Error(
        `bad category=[${contract.category}]. Available: ${CategoryList.join(", ")}`
      );
    }
  }

  // kind is optional: an entry without one is an example.
  function checkKind() {
    if (contract.kind && !KindList.includes(contract.kind)) {
      throw new Error(`bad kind=[${contract.kind}]. Available: ${KindList.join(", ")}`);
    }
  }

  // source is optional: set it when the contract comes from a listed source; a
  // standalone contract omits it and counts under "Other".
  function checkSource() {
    if (contract.source && !SOURCE_IDS.includes(contract.source)) {
      throw new Error(
        `bad source=[${contract.source}]. Available: ${SOURCE_IDS.join(", ")}`
      );
    }
  }

  // repoUrl must be a GitHub url with an owner and a repository, because the
  // page shows the repository's name as the link text.
  function checkRepoUrl() {
    let url;
    try {
      url = new URL(contract.repoUrl);
    } catch (e) {
      throw new Error(`repoUrl is not a valid url: ${contract.repoUrl}`);
    }
    const host = url.hostname.replace(/^www\./, "");
    if (host !== "github.com") {
      throw new Error(`repoUrl must be a github.com url, got ${host}`);
    }
    if (url.pathname.split("/").filter(Boolean).length < 2) {
      throw new Error(`repoUrl must point into a repository, got ${contract.repoUrl}`);
    }
  }

  function checkLangs(field, list) {
    const value = contract[field];
    if (!Array.isArray(value)) {
      throw new Error(`${field} must be an array (it may be empty)`);
    }
    const unknown = difference(value, list);
    if (unknown.length > 0) {
      throw new Error(`unknown ${field}=[${unknown.join(", ")}]. Available: ${list.join(", ")}`);
    }
  }

  try {
    checkFields();
    ["title", "description", "repoUrl"].forEach(checkRequired);
    checkCategory();
    checkKind();
    checkSource();
    checkRepoUrl();
    checkLangs("onchain", OnchainList);
    checkLangs("offchain", OffchainList);
  } catch (e) {
    throw new Error(`Contract with title=${contract.title} contains errors:\n${e.message}`);
  }
}
