/** Schema 60 -> 61 adds the top-level page list. Legacy Projects used their
 * top Document as the only visible schematic page. */
export function upgradeSchema60To61(
  raw: Record<string, unknown>,
): Record<string, unknown> {
  const topDocumentId = raw.topDocumentId;
  return {
    ...raw,
    schemaVersion: 61,
    pages:
      Array.isArray(raw.pages) && raw.pages.length > 0
        ? raw.pages
        : typeof topDocumentId === "string"
          ? [topDocumentId]
          : [],
  };
}
