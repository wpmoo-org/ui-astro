// Types for the published Core Datepicker module, which ships none.
export interface DatepickerInstance {
  dispose(): void;
}

declare const Datepicker: {
  new (element: Element, config?: Readonly<Record<string, unknown>>): DatepickerInstance;
  getInstance(element: Element | null): DatepickerInstance | null;
  getOrCreateInstance(element: Element, config?: Readonly<Record<string, unknown>>): DatepickerInstance;
};
export default Datepicker;

export declare const MooCalendar: {
  new (element: Element, config?: Readonly<Record<string, unknown>>): DatepickerInstance;
  getInstance(element: Element | null): DatepickerInstance | null;
  getOrCreateInstance(element: Element, config?: Readonly<Record<string, unknown>>): DatepickerInstance;
};
export declare const MooDateRangePicker: {
  new (element: Element, config?: Readonly<Record<string, unknown>>): DatepickerInstance;
  getInstance(element: Element | null): DatepickerInstance | null;
  getOrCreateInstance(element: Element, config?: Readonly<Record<string, unknown>>): DatepickerInstance;
};
