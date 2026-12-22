// Types for the published Core Image Note module, which ships none.
interface ImageNoteInstance {
  dispose(): void;
}

declare const ImageNote: {
  new (element: Element): ImageNoteInstance;
  getInstance(element: Element | null): ImageNoteInstance | null;
  getOrCreateInstance(element: Element): ImageNoteInstance;
};
export default ImageNote;

/** Binds every image note under `root`; returns a function that unbinds them. */
export declare function initImageNotes(root?: Document | Element): () => void;
