import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import { createEmptyProject } from "@icm/model";

import { PageTabs } from "./page-tabs";

describe("PageTabs", () => {
  it("shows top-level pages and the all-pages actions", () => {
    const project = createEmptyProject("pages", "Pages");
    const second = {
      ...project.documents[0]!,
      id: "page-bias",
      name: "Bias",
      netlist: { ...project.documents[0]!.netlist!, name: "Bias" },
    };
    project.documents.push(second);
    project.pages.push(second.id);
    const markup = renderToStaticMarkup(
      <PageTabs
        project={project}
        openPageIds={[project.topDocumentId, second.id]}
        activePageId={project.topDocumentId}
        onOpen={vi.fn()}
        onClose={vi.fn()}
        onDuplicate={vi.fn()}
        onDelete={vi.fn()}
      />,
    );
    expect(markup).toContain('aria-label="Pages"');
    expect(markup).toContain(">dut</button>");
    expect(markup).toContain(">Bias</button>");
    expect(markup).toContain("All Pages");
    expect(markup).toContain('aria-label="Duplicate dut"');
    expect(markup).toContain('aria-label="Delete dut"');
  });
});
