// Types for the published Core Data Table module, which ships none.
export interface DataTableInstance {
  dispose(): void;
}

declare const DataTable: {
  new (element: Element, config?: Readonly<Record<string, unknown>>): DataTableInstance;
  getInstance(element: Element | null): DataTableInstance | null;
  getOrCreateInstance(element: Element, config?: Readonly<Record<string, unknown>>): DataTableInstance;
};
export default DataTable;
