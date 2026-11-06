import type { CircuitProject, SchematicDocument } from "@icm/model";

export interface ProjectNavigatorProps {
  project: CircuitProject;
  activeDocumentId: string;
  activePageId: string;
  onOpenPage(pageId: string): void;
  onOpenCell(documentId: string): void;
  onCreatePage(): void;
  onRenamePage(pageId: string): void;
  onCreateCell(): void;
  onManageCells(): void;
}

function documentName(project: CircuitProject, documentId: string): string {
  return (
    project.documents.find((document) => document.id === documentId)?.name ??
    documentId
  );
}

/** Persistent quick navigation for top-level Pages and reusable Cells. */
export function ProjectNavigator({
  project,
  activeDocumentId,
  activePageId,
  onOpenPage,
  onOpenCell,
  onCreatePage,
  onRenamePage,
  onCreateCell,
  onManageCells,
}: ProjectNavigatorProps) {
  const cells = project.documents.filter(
    (document) => !project.pages.includes(document.id),
  );
  return (
    <aside className="project-navigator" aria-label="Project Navigator">
      <header className="project-navigator-header">
        <span>Navigator</span>
        <button type="button" onClick={onManageCells}>
          Manage
        </button>
      </header>
      <section aria-label="Pages" className="project-navigator-section">
        <div className="project-navigator-section-heading">
          <span>Pages</span>
          <button
            type="button"
            aria-label="Add Page"
            title="Add Page"
            onClick={onCreatePage}
          >
            +
          </button>
        </div>
        <div className="project-navigator-list">
          {project.pages.map((pageId) => (
            <div
              className={
                pageId === activePageId
                  ? "project-navigator-item active"
                  : "project-navigator-item"
              }
              key={pageId}
            >
              <button
                type="button"
                className="project-navigator-item-main"
                aria-current={pageId === activePageId ? "page" : undefined}
                onClick={() => onOpenPage(pageId)}
              >
                {documentName(project, pageId)}
                {pageId === activeDocumentId ? " · current" : ""}
              </button>
              <button
                type="button"
                className="project-navigator-item-menu"
                aria-label={`Page actions for ${documentName(project, pageId)}`}
                onClick={() => onRenamePage(pageId)}
              >
                …
              </button>
            </div>
          ))}
        </div>
      </section>
      <section aria-label="Cells" className="project-navigator-section">
        <div className="project-navigator-section-heading">
          <span>Cells</span>
          <button
            type="button"
            aria-label="Add Cell"
            title="Add Cell"
            onClick={onCreateCell}
          >
            +
          </button>
        </div>
        <div className="project-navigator-list">
          {cells.length === 0 ? (
            <small className="project-navigator-empty">No reusable Cells</small>
          ) : (
            cells.map((cell: SchematicDocument) => (
              <button
                type="button"
                className={
                  cell.id === activeDocumentId
                    ? "project-navigator-cell active"
                    : "project-navigator-cell"
                }
                key={cell.id}
                onClick={() => onOpenCell(cell.id)}
              >
                {cell.name}
              </button>
            ))
          )}
        </div>
      </section>
      <footer className="project-navigator-footer">
        <button type="button" onClick={onManageCells}>
          Cell Manager…
        </button>
      </footer>
    </aside>
  );
}
