// Types for the published Core Chart module, which ships none.
export interface ChartInstance {
  dispose(): void;
}

declare const Chart: {
  new (element: Element, config?: Readonly<Record<string, unknown>>): ChartInstance;
  getInstance(element: Element | null): ChartInstance | null;
  getOrCreateInstance(element: Element, config?: Readonly<Record<string, unknown>>): ChartInstance;
};
export default Chart;
