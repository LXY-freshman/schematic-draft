import type { CircuitProject } from "@icm/model";
import { useState } from "react";

export interface PageTabsProps {
  project: CircuitProject;
  activePageId: string;
  onOpen(pageId: string): void;
  onCreate(): void;
  onRename(pageId: string): void;
  onDuplicate(pageId: string): void;
  onDelete(pageId: string): void;
}

/** Draw.io-style page strip for top-level Pages only. */
export function PageTabs({
  project,
  activePageId,
  onOpen,
  onCreate,
  onRename,
  onDuplicate,
  onDelete,
}: PageTabsProps) {
  const [query, setQuery] = useState("");
  const normalizedQuery = query.trim().toLocaleLowerCase();
  const pages = project.pages.flatMap((pageId) => {
    const page = project.documents.find((document) => document.id === pageId);
    return page &&
      (!normalizedQuery ||
        page.name.toLocaleLowerCase().includes(normalizedQuery))
      ? [{ id: pageId, name: page.name }]
      : [];
  });
  return (
    <nav className="page-tabs" aria-label="Pages">
      <div className="page-tabs-scroll" role="tablist">
        {pages.map(({ id: pageId, name }) => {
          const active = pageId === activePageId;
          return (
            <div
              className={active ? "page-tab active" : "page-tab"}
              key={pageId}
            >
              <button
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onOpen(pageId)}
              >
                {name}
              </button>
              <button
                type="button"
                className="page-tab-menu"
                aria-label={`Page actions for ${name}`}
                onClick={() => onRename(pageId)}
              >
                ⋯
              </button>
            </div>
          );
        })}
      </div>
      <button type="button" className="page-tabs-add" onClick={onCreate}>
        +
      </button>
      <details className="page-tabs-all">
        <summary>All Pages</summary>
        <div className="page-tabs-menu">
          <input
            type="search"
            aria-label="Search pages"
            placeholder="Search pages"
            value={query}
            onChange={(event) => setQuery(event.currentTarget.value)}
          />
          {pages.map(({ id: pageId, name }) => {
            return (
              <div key={pageId}>
                <button type="button" onClick={() => onOpen(pageId)}>
                  {name}
                </button>
                <button type="button" onClick={() => onDuplicate(pageId)}>
                  Duplicate
                </button>
                <button type="button" onClick={() => onDelete(pageId)}>
                  Delete
                </button>
              </div>
            );
          })}
        </div>
      </details>
    </nav>
  );
}
