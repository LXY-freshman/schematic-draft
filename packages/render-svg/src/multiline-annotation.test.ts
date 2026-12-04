import {
  createEmptyDocument,
  createRoutePath,
  type SchematicDocument,
} from "@icm/model";
import { builtInSymbols, InMemorySymbolResolver } from "@icm/symbols";
import { describe, expect, it } from "vitest";

import { renderDocumentSvg } from "./render.js";

type Annotation = SchematicDocument["annotations"][number];
const resolver = new InMemorySymbolResolver(builtInSymbols);

function renderMultilineAnnotation(overrides: Partial<Annotation> = {}) {
  const document = createEmptyDocument("multiline", "Multiline annotation");
  document.instances.push({
    id: "M8",
    symbolId: "nmos",
    reference: "M8",
    placement: {
      position: { x: 850, y: 0 },
      rotation: 0,
      mirror: "none",
    },
  });
  document.nets.push({ id: "supply", terminals: [] });
  document.annotations.push({
    id: "label",
    kind: "instance-label",
    content: {
      runs: [
        { kind: "text", value: "M₁₁" },
        { kind: "line-break" },
        { kind: "text", value: "5/1.1" },
        { kind: "line-break" },
        { kind: "text", value: "m=1" },
      ],
    },
    anchor: {
      kind: "object",
      objectId: "M8",
      localOffset: { x: 55, y: 5 },
      fallbackPosition: { x: 905, y: 5 },
    },
    alignment: "start",
    rotation: 0,
    locked: false,
    ...overrides,
  });
  if (overrides.markerKind === "current") {
    document.junctions.push(
      { id: "from", netId: "supply", position: { x: 900, y: 0 } },
      { id: "to", netId: "supply", position: { x: 900, y: 100 } },
    );
    const route = createRoutePath({
      id: "wire",
      netId: "supply",
      start: { kind: "junction", junctionId: "from" },
      end: { kind: "junction", junctionId: "to" },
      bends: [],
      modes: ["manual"],
    });
    document.routes.push(route);
    document.annotations[0]!.anchor = {
      kind: "route",
      routeId: route.id,
      legId: route.legs[0]!.id,
      t: 0.5,
      normalOffset: 30,
      direction: "forward",
      orientation: "follow",
      fallbackPosition: { x: 900, y: 50 },
    };
  }
  const svg = renderDocumentSvg(document, resolver);
  const text = [...svg.matchAll(/<text\b[^>]*>[\s\S]*?<\/text>/gu)]
    .map((match) => match[0])
    .find((markup) => markup.includes("M₁₁"));
  expect(text).toBeDefined();
  return text!;
}

function expectAlignedLines(text: string) {
  const parentX = Number(text.match(/\bx="([^"]+)"/u)![1]);
  const lines = [
    ...text.matchAll(
      /<tspan data-text-run="line-break" x="([^"]+)" dy="([^"]+)">([^<]+)<\/tspan>/gu,
    ),
  ];
  expect(lines.map((line) => line[3])).toEqual(["5/1.1", "m=1"]);
  expect(lines.map((line) => Number(line[1]))).toEqual([parentX, parentX]);
  // Each sibling starts another line below the preceding one, including line 3.
  expect(lines.every((line) => Number(line[2]) > 0)).toBe(true);
  expect(text).toContain(`${lines[0]![0]}${lines[1]![0]}`);
  return parentX;
}

describe("multiline annotations", () => {
  it.each(["start", "middle", "end"] as const)(
    "keeps three component-label lines at the same %s anchor away from the origin",
    (alignment) => {
      const text = renderMultilineAnnotation({ alignment });
      expect(text).toContain(`text-anchor="${alignment}"`);
      expect(expectAlignedLines(text)).toBe(905);
    },
  );

  it.each([
    { kind: "instance-value" },
    { kind: "power-label", netId: "supply" },
    { kind: "route-marker", markerKind: "voltage" },
  ] satisfies Partial<Annotation>[])(
    "keeps multiline $kind text on its own anchor",
    (overrides) => {
      expect(expectAlignedLines(renderMultilineAnnotation(overrides))).toBe(
        905,
      );
    },
  );

  it("uses the current marker's text offset from the conductor", () => {
    const text = renderMultilineAnnotation({
      kind: "route-marker",
      markerKind: "current",
    });
    expect(expectAlignedLines(text)).not.toBe(900);
  });

  it("retains negative anchors, rotation and scaled line spacing", () => {
    const anchor = { kind: "free", position: { x: -240, y: 50 } } as const;
    const normal = renderMultilineAnnotation({ anchor, rotation: 90 });
    const scaled = renderMultilineAnnotation({
      anchor,
      rotation: 90,
      sizeScale: 2,
    });
    expect(expectAlignedLines(scaled)).toBe(-240);
    expect(scaled).toContain('transform="rotate(90 -240 50)"');
    const lineStep = (text: string) =>
      Number(text.match(/\bdy="([^"]+)"/u)![1]);
    expect(lineStep(scaled)).toBeCloseTo(2 * lineStep(normal));
  });
});
