// Types for the published Core Overlay Scrollbar module, which ships none.
export interface OverlayScrollbarInstance {
  dispose(): void;
}

declare const OverlayScrollbar: {
  new (element: Element, config?: Readonly<Record<string, unknown>>): OverlayScrollbarInstance;
  /** `scrollElement` defaults to the document scroll root. */
  getInstance(element: Element | null, scrollElement?: Element | null): OverlayScrollbarInstance | null;
  getOrCreateInstance(element: Element, config?: Readonly<Record<string, unknown>>): OverlayScrollbarInstance;
};
export default OverlayScrollbar;
