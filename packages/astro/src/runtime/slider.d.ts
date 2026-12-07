// Types for the published Core Slider module, which ships none.
export interface SliderInstance {
  dispose(): void;
}

declare const Slider: {
  new (element: Element, config?: Readonly<Record<string, unknown>>): SliderInstance;
  getInstance(element: Element | null): SliderInstance | null;
  getOrCreateInstance(element: Element, config?: Readonly<Record<string, unknown>>): SliderInstance;
};
export default Slider;
