import { createEmptyProject, CURRENT_PROJECT_SCHEMA_VERSION } from "@icm/model";
import { describe, expect, it } from "vitest";

import { parseProjectWithMetadata, upgradeSchema60To61 } from "./index.js";

describe("schema 61 Project pages", () => {
  it("adds the top Document as the only Page for schema 60 files", () => {
    const current = createEmptyProject("pages", "Pages");
    const raw = { ...current, schemaVersion: 60 };
    delete (raw as { pages?: string[] }).pages;
    const migrated = upgradeSchema60To61(raw);
    expect(migrated.pages).toEqual([current.topDocumentId]);
    expect(migrated.schemaVersion).toBe(CURRENT_PROJECT_SCHEMA_VERSION);
    const parsed = parseProjectWithMetadata(JSON.stringify(raw));
    expect(parsed.project.pages).toEqual([current.topDocumentId]);
  });
});
