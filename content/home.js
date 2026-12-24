/* Content of the home page. Photos are keys of MEDIA, links are keys of ACTIVITIES. */

const RING_PHOTOS = [
  "ndtiga",
  "lintas",
  "ocirata",
  "sputar",
  "npesta",
  "cgangkat",
  "bsenja",
  "lpitch",
  "fpgah",
  "wlompat",
  "inti",
  "wkmteti",
  "arooftop",
  "xfolio1",
  "wgama",
  "laci",
  "otechno",
  "xfilter1",
  "fp3",
  "xnesco3",
];

const LOGO_STRIP = ["cirata", "safinah", "bimasakti", "semar", "node", "lokalola", "fabs"];

const GROUP_SUMMARIES = {
  work: "PMSE, the Cirata floating solar plant",
  team: "Gamantaray, Bimasakti, Semar",
  project: "AURORA, CardioGuard, Folio and three more",
  venture: "NODE Semiconductor, Lokalola, FABS",
  community: "KKN in Bali, Gama Cendekia and three more",
};

/* Camera wall, one array per row. ratio is width divided by height. */
const PHOTO_WALL = [
  [
    { photo: "ndsaya", time: "05:37", ratio: 0.75 },
    { photo: "wterbit", time: "05:49", ratio: 0.75 },
    { photo: "wmotor", time: "08:12", ratio: 1.5 },
  ],
  [
    { photo: "dkupacara", time: "09:40", ratio: 0.67 },
    { photo: "dkgapura", time: "10:53", ratio: 0.67 },
    { photo: "wjaket", time: "13:59", ratio: 1.5 },
    { photo: "fakar", time: "15:03", ratio: 0.75 },
  ],
  [
    { photo: "dksawah", time: "16:28", ratio: 0.67 },
    { photo: "dkpulang", time: "17:48", ratio: 1.5 },
    { photo: "fpantai", time: "17:58", ratio: 1.5 },
  ],
  [
    { photo: "wlompat", time: "18:18", ratio: 0.75 },
    { photo: "dkpanggung", time: "19:25", ratio: 1.5 },
    { photo: "dkpenonton", time: "20:10", ratio: 1.5 },
  ],
  [
    { photo: "wtenda", time: "20:45", ratio: 1.35 },
    { photo: "fpayung", time: "20:52", ratio: 0.67 },
    { photo: "fkubah", time: "23:56", ratio: 0.67 },
    { photo: "susu", time: "01:04", ratio: 0.67 },
    { photo: "fperahu", time: "01:32", ratio: 0.67 },
  ],
];

/* "More than one word". links also accepts mountains, lawu and photos. */
const WORDS = [
  {
    word: "engineer",
    animal: "beaver",
    animalName: "a beaver",
    animalReason: "It builds with what it has, and its dams have to hold.",
    title: "Circuit boards got me here.",
    text: "Electronic devices have interested me for a long time. My first ambition was a factory that makes circuit boards, so I chose electrical engineering.",
    theme: "amber",
    fact: { value: "145 MWac", text: "The floating solar plant where I was an intern for seven weeks." },
    details: {
      Leading: "The electronics of an autonomous boat.",
      Made: "A safety circuit for a race car, a DC motor controller.",
    },
    photo: "omeja",
    sidePhotos: ["btangan", "xaurora2"],
    links: ["cirata", "safinah", "bimasakti"],
  },
  {
    word: "explorer",
    animal: "goat",
    animalName: "a mountain goat",
    animalReason: "Steep ground, small steps, and it travels with its herd.",
    title: "I enjoy hard climbs.",
    text: "The mountains rarely turn out the way they look from below, so I learned to adapt.",
    theme: "blue",
    fact: { value: "10", text: "Mountains climbed since May 2024, every one of them to the top." },
    details: {
      First: "Bismo, 2,365 m. We started in the dark.",
      Highest: "Lawu, 3,265 m, with a very cold night on the way.",
    },
    photo: "mendaki",
    sidePhotos: ["oandong", "gprau"],
    links: ["mountains", "lawu"],
  },
  {
    word: "photographer",
    animal: "chameleon",
    animalName: "a chameleon",
    animalReason: "It keeps still, and each eye can look in its own direction.",
    title: "The camera comes along.",
    text: "I photograph what happens around me, from a ceremony in Bali to the first light on a mountain.",
    theme: "mint",
    fact: { value: "2 years", text: "In the media team of Gama Cendekia, at the end as its vice head." },
    details: {
      Joined: "The photography staff of our community service unit in Bali, 2026.",
      Made: "Folio, an app that puts years of photos in order.",
    },
    photo: "fpantai",
    sidePhotos: ["fpayung", "fpunggung"],
    links: ["photos", "gama", "folio"],
  },
  {
    word: "stargazer",
    animal: "owl",
    animalName: "an owl",
    animalReason: "Wide awake when everyone else has gone to sleep.",
    title: "Some nights the best view is straight up.",
    text: "So I stay awake for it, on a rooftop in Bali or next to a tent on a mountain.",
    theme: "night",
    fact: { value: "01:30", text: "When I found the Milky Way over Bali. Faint, but there." },
    details: {
      "On Lawu": "The sky above our tents, at 20:42.",
      "On Sindoro": "The lights of the towns below, at 03:54.",
    },
    photo: "langit",
    sidePhotos: ["bintang", "gsindoro"],
    links: ["lawu", "kkn"],
  },
  {
    word: "builder",
    animal: "weaver",
    animalName: "a weaver bird",
    animalReason: "It makes its nest strand by strand, and takes it apart when it is not good enough.",
    title: "I follow a thing until it works.",
    text: "I like the whole way, from the first sketch to the test on the bench, in hardware and in software.",
    theme: "amber",
    fact: {
      value: "119 of 120",
      text: "Messages that arrived when I tested the AURORA radio link on the bench, with simulated data.",
    },
    details: {
      Hardware: "Circuits for CardioGuard, an FPGA display, an analog filter.",
      Software: "Folio, a photo organiser for Windows.",
    },
    photo: "tiang",
    sidePhotos: ["fpgah", "osolder"],
    links: ["aurora", "cardioguard", "folio"],
  },
  {
    word: "founder",
    animal: "ants",
    animalName: "a weaver ant",
    animalReason: "Weaver ants hold on to each other to pull leaves into a nest. One ant could not do it.",
    title: "Bigger things need a team.",
    text: "My team of three wants to turn organic waste into biogas. At a chip design company I look after the technology.",
    theme: "teal",
    fact: {
      value: "Top 3",
      text: "NODE in its category at Pertamuda Seed & Scale 2026. Lokalola reached the Top 15 of its track.",
    },
    details: {
      Roles: "CEO of Lokalola, CTO of NODE.",
      Mission: "The circuit board factory I first dreamed of.",
    },
    photo: "unit",
    sidePhotos: ["inti", "laci"],
    links: ["lokalola", "node", "fabs"],
  },
];
