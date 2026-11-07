import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import { createEmptyProject } from "@icm/model";

import { ProjectNavigator } from "./project-navigator";

describe("ProjectNavigator", () => {
  it("separates top-level Pages from reusable Cells", () => {
    const project = createEmptyProject("navigator", "Navigator");
    const cell = {
      ...project.documents[0]!,
      id: "cell-amplifier",
      name: "AmplifierCell",
      netlist: { ...project.documents[0]!.netlist!, name: "AmplifierCell" },
    };
    project.documents.push(cell);
    const markup = renderToStaticMarkup(
      <ProjectNavigator
        project={project}
        activeDocumentId={project.topDocumentId}
        activePageId={project.topDocumentId}
        onOpenPage={vi.fn()}
        onOpenCell={vi.fn()}
        onCreatePage={vi.fn()}
        onRenamePage={vi.fn()}
        onCreateCell={vi.fn()}
        onManageCells={vi.fn()}
        onClose={vi.fn()}
        documentStack={[]}
        topDocumentId={project.topDocumentId}
        canEnter={false}
        onUp={vi.fn()}
        onTop={vi.fn()}
        onEnter={vi.fn()}
        onPlaceCell={vi.fn()}
      />,
    );
    expect(markup).toContain('aria-label="Project Navigator"');
    expect(markup).toContain('aria-label="Pages"');
    expect(markup).toContain('aria-label="Cells"');
    expect(markup).toContain("AmplifierCell");
    expect(markup).toContain(">Manage</button>");
  });
});
