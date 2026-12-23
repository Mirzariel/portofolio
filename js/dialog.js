/* The window that shows one picture large, with the others of the same section one click away. */

const dialog = $("dialog");
const dialogLink = $("#dialog-link");
let dialogKeys = [];
let dialogIndex = 0;
let openedByKeyboard = false;

function linkLabel(page) {
  if (page === "lawu") return "See the night on Lawu";
  if (page === "mountains") return "See the mountains";
  return `More about ${ACTIVITIES[page].name}`;
}

function showInDialog(index) {
  dialogIndex = (index + dialogKeys.length) % dialogKeys.length;
  const { file, title, caption, page } = MEDIA[dialogKeys[dialogIndex]];
  $(".dialog-media").innerHTML = isVideo(file)
    ? `<video src="${mediaUrl(file)}" poster="${posterUrl(file)}" muted loop playsinline controls ${reducedMotion ? "" : "autoplay"}></video>`
    : `<img src="${mediaUrl(file)}" alt="${title}">`;
  $("#dialog-title").textContent = title;
  $(".dialog-text p").textContent = caption;

  const onItsPage = (page === "lawu" ? "mountains" : page) === currentPage;
  dialogLink.hidden = !page || onItsPage;
  if (!dialogLink.hidden) {
    dialogLink.href = `#/${page}`;
    dialogLink.textContent = linkLabel(page);
  }
  if (!dialog.open) dialog.showModal();
}

document.addEventListener("click", (event) => {
  const button = event.target.closest("[data-photo]");
  if (!button) return;
  openedByKeyboard = event.detail === 0;
  const keys = $$("[data-photo]", button.closest("[data-gallery]")).map(({ dataset }) => dataset.photo);
  dialogKeys = [...new Set(keys)];
  showInDialog(dialogKeys.indexOf(button.dataset.photo));
});

$("#dialog-previous").onclick = () => showInDialog(dialogIndex - 1);
$("#dialog-next").onclick = () => showInDialog(dialogIndex + 1);
$("#dialog-close").onclick = dialogLink.onclick = () => dialog.close();
dialog.onclick = (event) => {
  if (event.target === dialog) dialog.close(); // a click beside the window
};
dialog.onkeydown = (event) => {
  const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
  if (!step || event.target.tagName === "VIDEO" || event.altKey || event.ctrlKey || event.metaKey) return;
  event.preventDefault();
  showInDialog(dialogIndex + step);
};
dialog.onclose = () => {
  $(".dialog-media").innerHTML = "";
  if (!openedByKeyboard) document.activeElement?.blur(); // no focus ring after a mouse click
};
