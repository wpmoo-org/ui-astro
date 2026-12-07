// Types for the published Core Combobox module, which ships none.
export interface ComboboxInstance {
  dispose(): void;
}

declare const Combobox: {
  new (element: Element, config?: Readonly<Record<string, unknown>>): ComboboxInstance;
  getInstance(element: Element | null): ComboboxInstance | null;
  getOrCreateInstance(element: Element, config?: Readonly<Record<string, unknown>>): ComboboxInstance;
};
export default Combobox;
