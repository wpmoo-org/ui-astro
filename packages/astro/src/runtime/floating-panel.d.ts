// Types for the published Core Floating Panel module, which ships none.
export interface FloatingPanelInstance {
  setVisible(visible: boolean): void;
  dispose(): void;
}

declare const FloatingPanel: {
  new (element: Element, config?: Readonly<Record<string, unknown>>): FloatingPanelInstance;
  getInstance(element: Element | null): FloatingPanelInstance | null;
  getOrCreateInstance(element: Element, config?: Readonly<Record<string, unknown>>): FloatingPanelInstance;
};
export default FloatingPanel;
