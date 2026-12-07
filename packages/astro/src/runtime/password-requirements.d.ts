// Types for the published Core Password Requirements module, which ships none.
export interface PasswordRequirementsInstance {
  dispose(): void;
}

declare const PasswordRequirements: {
  new (element: Element, config?: Readonly<Record<string, unknown>>): PasswordRequirementsInstance;
  getInstance(element: Element | null): PasswordRequirementsInstance | null;
  getOrCreateInstance(element: Element, config?: Readonly<Record<string, unknown>>): PasswordRequirementsInstance;
};
export default PasswordRequirements;

/** Each requirement of `policy` and whether `value` meets it. */
export declare function passwordRequirementStates(value: string, policy: unknown): unknown;
