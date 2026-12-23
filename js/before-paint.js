/* Runs in <head>, before the first paint: covers the page when the opening animation is going to play.
   It plays on a visit to the top of the home page, not after a reload further down. */
{
  const root = document.documentElement;
  let savedScroll = 0;
  try {
    if (performance.getEntriesByType("navigation")[0].type !== "navigate")
      savedScroll = +sessionStorage.scroll || 0;
    addEventListener("pagehide", () => (sessionStorage.scroll = scrollY));
  } catch {
    // Storage can be blocked. The animation then simply plays again.
  }
  if (!location.hash && savedScroll < 80 && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    root.classList.add("intro");
    /* If the other scripts never load, the page must not stay covered. */
    setTimeout(() => {
      if (typeof intro === "undefined" || !intro) root.classList.remove("intro", "intro-open");
    }, 7000);
  }
}
