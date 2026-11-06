import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

import { describe, expect, it } from "vitest";

import { CURRENT_PROJECT_SCHEMA_VERSION } from "@icm/model";
import {
  parseProject,
  serializeProject,
  tryParseProjectWithMetadata,
} from "./index.js";

/**
 * The frozen Project samples handed to upstream Analog Canvas (issue #1003).
 *
 * These assertions are deliberately about *properties* of the committed bytes,
 * never about equality with a re-run of `scripts/generate-upstream-handoff.mjs`.
 * The samples were drawn and corrected in the real desktop shell, so the bytes
 * are authored artefacts, not generator output; a drift gate over them would
 * force a regeneration at the next schema bump and destroy the thing upstream
 * asked for. What has to stay true is that each file still parses, still
 * reports the schema version its name claims, and still carries exactly the
 * fork fields the manifest says it carries — `11-origin-indistinguishable`
 * means nothing unless "no fork field anywhere" is checked rather than
 * asserted in prose.
 */

interface HandoffSample {
  readonly file: string;
  readonly schemaVersion: number;
  readonly circuit: string;
  readonly covers: string;
  readonly extensionFieldPaths: readonly string[];
  readonly knownDivergence: readonly string[];
  readonly preview?: string;
}

interface UpstreamReader {
  readonly repository: string;
  readonly commit: string;
  readonly observedOn: string;
  readonly currentProjectSchemaVersion: number;
  readonly currentProjectFileVersion: number;
  readonly encodedContainerFromFileVersion: number;
  readonly note: string;
}

interface HandoffManifest {
  readonly bundle: string;
  readonly currentSchemaVersion: number;
  readonly upstreamIssue: string;
  readonly upstreamReaderAsRead: UpstreamReader;
  readonly divergenceCodes: Readonly<Record<string, string>>;
  readonly samples: readonly HandoffSample[];
}

const repositoryRoot = process.cwd();
const directory = "fixtures/upstream-handoff";

const manifest = JSON.parse(
  readFileSync(resolve(repositoryRoot, directory, "manifest.json"), "utf8"),
) as HandoffManifest;

/**
 * Every persisted field the fork added after the common ancestor, as a JSON
 * path with `[]` standing for "any index". Drafting objects also carry a
 * `styleOverride.strokeScale`, but that one predates the fork, so it is not
 * listed and not scanned for.
 */
const EXTENSION_FIELD_PATHS = [
  "documents[].routes[].styleOverride.lineJump",
  "documents[].routes[].styleOverride.strokeScale",
  "documents[].instances[].styleOverride.strokeScale",
  "documents[].presentation.styleOverrides.lineJumpRadiusScale",
] as const;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function array(value: unknown): readonly unknown[] {
  return Array.isArray(value) ? value : [];
}

/** The subset of {@link EXTENSION_FIELD_PATHS} actually present in raw bytes. */
function presentExtensionFieldPaths(raw: unknown): string[] {
  const present = new Set<string>();
  if (!isRecord(raw)) return [];
  for (const document of array(raw.documents)) {
    if (!isRecord(document)) continue;
    for (const route of array(document.routes)) {
      if (!isRecord(route) || !isRecord(route.styleOverride)) continue;
      if (route.styleOverride.lineJump !== undefined)
        present.add("documents[].routes[].styleOverride.lineJump");
      if (route.styleOverride.strokeScale !== undefined)
        present.add("documents[].routes[].styleOverride.strokeScale");
    }
    for (const instance of array(document.instances)) {
      if (!isRecord(instance) || !isRecord(instance.styleOverride)) continue;
      if (instance.styleOverride.strokeScale !== undefined)
        present.add("documents[].instances[].styleOverride.strokeScale");
    }
    const presentation = isRecord(document.presentation)
      ? document.presentation
      : undefined;
    const overrides = isRecord(presentation?.styleOverrides)
      ? presentation.styleOverrides
      : undefined;
    if (overrides?.lineJumpRadiusScale !== undefined)
      present.add(
        "documents[].presentation.styleOverrides.lineJumpRadiusScale",
      );
  }
  return [...present].sort();
}

function trackedSamplePaths(): string[] {
  return execFileSync("git", ["ls-files", "--", directory], {
    cwd: repositoryRoot,
    encoding: "utf8",
  })
    .split("\n")
    .filter((path) => path.endsWith(".schdraft"))
    .map((path) => path.slice(`${directory}/`.length))
    .sort();
}

function read(file: string): string {
  return readFileSync(resolve(repositoryRoot, directory, file), "utf8");
}

describe("upstream handoff samples", () => {
  it("lists every committed sample exactly once", () => {
    expect(manifest.samples.map((sample) => sample.file).sort()).toEqual(
      trackedSamplePaths(),
    );
    expect(manifest.currentSchemaVersion).toBe(CURRENT_PROJECT_SCHEMA_VERSION);
  });

  it("loads each sample at the schema version its entry claims", () => {
    for (const sample of manifest.samples) {
      const original = read(sample.file);
      expect(JSON.parse(original).schemaVersion, sample.file).toBe(
        sample.schemaVersion,
      );

      const result = tryParseProjectWithMetadata(original);
      expect(result.ok, sample.file).toBe(true);
      if (!result.ok) continue;
      expect(result.sourceSchemaVersion, sample.file).toBe(
        sample.schemaVersion,
      );
      expect(result.project.schemaVersion, sample.file).toBe(
        CURRENT_PROJECT_SCHEMA_VERSION,
      );

      // Everything except the stamped version number and fields introduced by
      // later schema migrations is what the shell saves. Pages were added in
      // schema 61, so historical handoff samples intentionally do not carry
      // that field.
      const saved = serializeProject(result.project);
      expect(parseProject(saved), sample.file).toEqual(result.project);
      const originalObject = JSON.parse(original) as Record<string, unknown>;
      const savedObject = JSON.parse(saved) as Record<string, unknown>;
      savedObject.schemaVersion = sample.schemaVersion;
      if (sample.schemaVersion < CURRENT_PROJECT_SCHEMA_VERSION)
        delete savedObject.pages;
      expect(savedObject, sample.file).toEqual(originalObject);
    }
  });

  it("carries exactly the fork fields its entry declares", () => {
    for (const sample of manifest.samples) {
      for (const path of sample.extensionFieldPaths) {
        expect(EXTENSION_FIELD_PATHS, sample.file).toContain(path);
      }
      expect(
        presentExtensionFieldPaths(JSON.parse(read(sample.file))),
        sample.file,
      ).toEqual([...sample.extensionFieldPaths].sort());
    }
  });

  it("ships a preview for exactly the entries that declare one", () => {
    for (const sample of manifest.samples) {
      const slug = sample.file.replace(/\.v\d+\.schdraft$/u, "");
      const svg = resolve(repositoryRoot, directory, `${slug}.svg`);
      if (sample.preview === undefined) {
        expect(existsSync(svg), sample.file).toBe(false);
        continue;
      }
      expect(sample.preview, sample.file).toBe(`${slug}.svg`);
      expect(existsSync(svg), sample.file).toBe(true);
    }
  });

  it("states a divergence consistent with the version it was stamped at", () => {
    const upstream = manifest.upstreamReaderAsRead;
    expect(upstream.currentProjectFileVersion).toBeGreaterThan(
      upstream.currentProjectSchemaVersion,
    );

    for (const sample of manifest.samples) {
      for (const code of sample.knownDivergence) {
        expect(Object.keys(manifest.divergenceCodes), sample.file).toContain(
          code,
        );
      }
      const declares = (code: string) => sample.knownDivergence.includes(code);
      const raw = JSON.parse(read(sample.file)) as {
        documents?: readonly { routes?: readonly unknown[] }[];
      };
      const hasRoutes = (raw.documents ?? []).some(
        (document) => (document.routes ?? []).length > 0,
      );

      // Upstream's ceiling is its *file* version, not its schema version, so
      // nothing here is "ahead of upstream" any more. Below 58 predates the
      // divergence; 58 is the shared number; from 59 up the number denotes an
      // encoded container over there rather than a model schema.
      expect(
        [
          declares("schema-version-collision"),
          declares("file-version-space-collision"),
        ],
        sample.file,
      ).toEqual(
        sample.schemaVersion < upstream.currentProjectSchemaVersion
          ? [false, false]
          : sample.schemaVersion < upstream.encodedContainerFromFileVersion
            ? [true, false]
            : [false, true],
      );

      // Both remaining codes are claims about the bytes, so check the bytes:
      // a fork field is what upstream's strict style-override schemas refuse,
      // and a persisted Route netId is what its compact decoder throws on.
      expect(declares("rejected-unknown-field"), sample.file).toBe(
        sample.schemaVersion === upstream.currentProjectSchemaVersion &&
          sample.extensionFieldPaths.length > 0,
      );
      expect(declares("misleading-decoder-diagnostic"), sample.file).toBe(
        sample.schemaVersion > upstream.encodedContainerFromFileVersion &&
          hasRoutes,
      );
    }
  });
});
