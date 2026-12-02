// Read and write the ?tags= filter selection on the /tools URL. Plain
// URLSearchParams helpers for the tools page.

export const TagQueryStringKey = "tags";

export function readSearchTags(search) {
  return new URLSearchParams(search).getAll(TagQueryStringKey);
}

export function replaceSearchTags(search, newTags) {
  const searchParams = new URLSearchParams(search);
  searchParams.delete(TagQueryStringKey);
  newTags.forEach((tag) => searchParams.append(TagQueryStringKey, tag));
  return searchParams.toString();
}
