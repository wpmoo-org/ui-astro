// Types for the published Core Sidebar module, which ships none.
export interface SidebarInstance {
  dispose(): void;
}

declare const Sidebar: {
  new (element: Element, config?: Readonly<Record<string, unknown>>): SidebarInstance;
  getInstance(element: Element | null): SidebarInstance | null;
  getOrCreateInstance(element: Element, config?: Readonly<Record<string, unknown>>): SidebarInstance;
};
export default Sidebar;
