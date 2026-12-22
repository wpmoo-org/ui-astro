// The Moo UI aggregate, composed from Core's component modules rather than
// re-exported from Core's moo-ui.js, which bundles its own copies. Its
// constructors are therefore the ones Layout and the component facades use,
// and an instance created through one is found through the others.
import ConsentManager from "@wpmoo/ui/consent.js";
import Combobox from "@wpmoo/ui/combobox.js";
import ContextMenu from "@wpmoo/ui/context-menu.js";
import DataTable from "@wpmoo/ui/datatable.js";
import Datepicker, { MooCalendar, MooDateRangePicker } from "@wpmoo/ui/datepicker.js";
import FloatingPanel from "@wpmoo/ui/floating-panel.js";
import ImageGallery from "@wpmoo/ui/image-gallery.js";
import ImageNote from "@wpmoo/ui/image-note.js";
import OverlayScrollbar from "@wpmoo/ui/overlay-scrollbar.js";
import PasswordRequirements from "@wpmoo/ui/password-requirements.js";
import { initSheets } from "@wpmoo/ui/sheet.js";
import Sidebar from "@wpmoo/ui/sidebar.js";
import Slider from "@wpmoo/ui/slider.js";
import TableOfContents from "@wpmoo/ui/toc.js";

/** Loads Chart.js and the Chart constructor only when a page asks for it. */
async function loadChart() {
  const { default: Chart } = await import("@wpmoo/ui/chart.js");
  return Chart;
}

const MooUI = {
  PasswordRequirements,
  FloatingPanel,
  ImageGallery,
  ImageNote,
  ConsentManager,
  loadChart,
  Combobox,
  ContextMenu,
  DataTable,
  Datepicker,
  MooCalendar,
  MooDateRangePicker,
  Sidebar,
  Slider,
  TableOfContents,
  OverlayScrollbar,
  initSheets,
};

export {
  PasswordRequirements,
  FloatingPanel,
  ImageGallery,
  ImageNote,
  ConsentManager,
  loadChart,
  Combobox,
  ContextMenu,
  DataTable,
  Datepicker,
  MooCalendar,
  MooDateRangePicker,
  Sidebar,
  Slider,
  TableOfContents,
  OverlayScrollbar,
  initSheets,
};

export default MooUI;
