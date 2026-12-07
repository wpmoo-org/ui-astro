// Types for the published Core Context Menu module, which ships none.
export interface ContextMenuInstance {
  dispose(): void;
}

declare const ContextMenu: {
  new (element: Element, config?: Readonly<Record<string, unknown>>): ContextMenuInstance;
  getInstance(element: Element | null): ContextMenuInstance | null;
  getOrCreateInstance(element: Element, config?: Readonly<Record<string, unknown>>): ContextMenuInstance;
};
export default ContextMenu;
