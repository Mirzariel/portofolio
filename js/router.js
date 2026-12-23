/* Shows the page that belongs to the address:
   #/aurora is an activity, #/mountains/gede a mountain, anything else the home page. */

const homePage = $("#home");
const mountainsPage = $("#mountains");

/* The id of the activity that is open, "mountains", or null for the home page. */
let currentPage = null;

function readAddress() {
  if (!location.hash.startsWith("#/")) return { page: null };
  const [id, detail] = location.hash.slice(2).split("/");
  if (id === "lawu") return { page: "mountains", detail: "lawu" };
  if (id === "mountains" || Object.hasOwn(ACTIVITIES, id)) return { page: id, detail };
  return { page: null };
}

/* ---------- the card that was opened, to come back to it ---------- */

let openedCard = null;
document.addEventListener(
  "click",
  (event) => {
    const link = event.target.closest('#home a[href^="#/"]');
    if (link)
      openedCard = { link, page: link.getAttribute("href").split("/")[1].replace("lawu", "mountains") };
  },
  true,
);
const cardOf = (page) =>
  openedCard?.page === page && openedCard.link.isConnected
    ? openedCard.link
    : $(`#home [data-activity="${page}"]`);

/* ---------- showing a page ---------- */

function show(page) {
  homePage.hidden = page !== null;
  mountainsPage.hidden = page !== "mountains";
  activityPage.hidden = page === null || page === "mountains";
  activityPage.innerHTML = "";
  currentPage = page;

  if (page === null) {
    document.title = SITE_TITLE;
    buildRing();
    drawRing();
  } else if (page === "mountains") document.title = `Mountains, ${SITE_TITLE}`;
  else {
    document.title = `${ACTIVITIES[page].name}, ${SITE_TITLE}`;
    showActivity(page);
  }
}

function showMountain(id) {
  const index = Math.max(
    0,
    MOUNTAINS.findIndex((mountain) => mountain.id === id),
  );
  openMountain(index);
  centerPeak(index);
  if (id) scrollToClimbs("instant");
}

function scrollHome(cameFrom) {
  const target = (cameFrom && cardOf(cameFrom)) || document.getElementById(location.hash.slice(1));
  target?.scrollIntoView({ block: cameFrom && cardOf(cameFrom) ? "center" : "start", behavior: "instant" });
}

function go({ first = false } = {}) {
  const { page, detail } = readAddress();
  const cameFrom = currentPage;
  if (dialog.open) dialog.close();
  if (!first) endIntro();

  if (page === cameFrom && !first) {
    if (page === "mountains") showMountain(detail);
    return;
  }
  const change = () => {
    show(page);
    if (page === null) return scrollHome(cameFrom);
    scrollTo({ top: 0, behavior: "instant" });
    if (page === "mountains") showMountain(detail);
  };

  if (first || reducedMotion || !document.startViewTransition) return change();
  /* The picture on the card grows into the header, and shrinks back. */
  const pictureOnCard = (id) => id !== null && cardOf(id)?.querySelector(".media");
  const before = cameFrom === null ? pictureOnCard(page) : $(".stage");
  let after = null;
  if (before) before.style.viewTransitionName = "media";
  const transition = document.startViewTransition(() => {
    if (before) before.style.viewTransitionName = "";
    change();
    after = page === null ? pictureOnCard(cameFrom) : $(".stage");
    if (after) after.style.viewTransitionName = "media";
  });
  transition.ready.catch(() => {});
  transition.finished.finally(() => {
    if (after) after.style.viewTransitionName = "";
  });
}
addEventListener("hashchange", () => go());

/* The menu leads to a section of the home page, also from another page. */
$("nav").addEventListener("click", (event) => {
  const link = event.target.closest('a[href^="#"]');
  if (!link || currentPage === null) return;
  event.preventDefault();
  history.pushState(null, "", link.getAttribute("href"));
  show(null);
  scrollHome(null);
});

/* ---------- start ---------- */

watchVideos(homePage);
go({ first: true });
setMotion(motionOn);
if (document.documentElement.classList.contains("intro")) {
  if (currentPage === null && scrollY < 80) startIntro();
  else endIntro();
}
requestAnimationFrame(animateRing);
