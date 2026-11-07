import type { CircuitProject } from "@icm/model";
import { useState } from "react";
import { ToolIcon } from "../editor-shell/tool-icon";

export interface PageTabsProps {
  project: CircuitProject;
  openPageIds: readonly string[];
  activePageId: string;
  onOpen(pageId: string): void;
  onClose(pageId: string): void;
  onDuplicate(pageId: string): void;
  onDelete(pageId: string): void;
}

/** Draw.io-style page strip for top-level Pages only. */
export function PageTabs({
  project,
  openPageIds,
  activePageId,
  onOpen,
  onClose,
  onDuplicate,
  onDelete,
}: PageTabsProps) {
  const [query, setQuery] = useState("");
  const normalizedQuery = query.trim().toLocaleLowerCase();
  const projectPages = project.pages.flatMap((pageId) => {
    const page = project.documents.find((document) => document.id === pageId);
    return page ? [{ id: pageId, name: page.name }] : [];
  });
  const allPages = projectPages.filter(({ name }) =>
    !normalizedQuery
      ? true
      : name.toLocaleLowerCase().includes(normalizedQuery),
  );
  const openPages = openPageIds.flatMap((pageId) => {
    const page = projectPages.find((candidate) => candidate.id === pageId);
    return page ? [{ id: pageId, name: page.name }] : [];
  });
  return (
    <nav className="page-tabs" aria-label="Pages">
      <div className="page-tabs-scroll" role="tablist">
        {openPages.map(({ id: pageId, name }) => {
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
                className="page-tab-close"
                aria-label={`Close ${name}`}
                title={`Close ${name}`}
                onClick={() => onClose(pageId)}
              >
                ×
              </button>
            </div>
          );
        })}
      </div>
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
          {allPages.map(({ id: pageId, name }) => {
            return (
              <div key={pageId}>
                <button type="button" onClick={() => onOpen(pageId)}>
                  {name}
                </button>
                <button
                  type="button"
                  className="page-tabs-icon-action"
                  aria-label={`Duplicate ${name}`}
                  title={`Duplicate ${name}`}
                  onClick={() => onDuplicate(pageId)}
                >
                  <ToolIcon name="copy" />
                </button>
                <button
                  type="button"
                  className="page-tabs-icon-action"
                  aria-label={`Delete ${name}`}
                  title={`Delete ${name}`}
                  onClick={() => onDelete(pageId)}
                >
                  <ToolIcon name="delete" />
                </button>
              </div>
            );
          })}
        </div>
      </details>
    </nav>
  );
}
