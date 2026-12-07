// Types for the published Core Table of Contents module, which ships none.
export interface TableOfContentsInstance {
  refresh(options?: Readonly<{ activationOffset?: number }>): this;
  dispose(): void;
}

declare const TableOfContents: {
  new (element: Element, config?: Readonly<Record<string, unknown>>): TableOfContentsInstance;
  getInstance(element: Element | null): TableOfContentsInstance | null;
  getOrCreateInstance(element: Element, config?: Readonly<Record<string, unknown>>): TableOfContentsInstance;
};
export default TableOfContents;
