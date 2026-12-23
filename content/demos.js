/* Measured results and texts for the small demos. */

/* Projects with a demo on the home page. */
const DEMO_PROJECTS = ["aurora", "cardioguard", "fpga", "folio"];

/* AURORA: how long the receiver listens, in milliseconds. */
const LISTENING_RESULTS = {
  600: {
    title: "0 of 119 messages arrived",
    text: "The receiver gives up just before the next piece comes, so no message is ever complete.",
  },
  1000: {
    title: "119 of 120 messages arrived",
    text: "Now it is still listening when the next piece comes. Bench test with simulated data.",
  },
};

/* CardioGuard: three runs on a training mannequin, presses per minute. */
const VEST_RUNS = [105, 98, 102];

/* FPGA: speed of the data line, in kHz. */
const DATA_LINE_RESULTS = {
  85: { title: "The text moves", text: "At about 85 kHz every update arrives. Now the keys work too." },
  750: {
    title: "The display is frozen",
    text: "The data line ran too fast for the display, so nothing new ever reached it.",
  },
};

/* Folio: a photo without a year is a copy. */
const FOLIO_PHOTOS = [
  { file: "k-danau.jpg", year: "2026" },
  { file: "k-dok.jpg", year: "2025" },
  { file: "k-pura.jpg", year: "2026" },
  { file: "k-danau.jpg", year: "" },
  { file: "k-kawah.jpg", year: "2025" },
  { file: "k-awan.jpg", year: "2026" },
];
const FOLIO_STEPS = [
  { title: "6 photos, in no order", text: "Folio has only looked at them so far.", button: "Show the plan" },
  {
    title: "One exact copy found",
    text: "This is still a plan. Nothing has moved yet.",
    button: "Approve the plan",
  },
  {
    title: "5 photos in place",
    text: "The copy went to the Recycle Bin, so it can still come back.",
    button: "Start over",
  },
];
