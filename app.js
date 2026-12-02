import "./i18n.js";

const getStarted = document.getElementById("getStarted");
const menuBtn = document.getElementById("menuBtn");
const homeMenu = document.getElementById("homeMenu");
const installAppBtn = document.getElementById("installAppBtn");

let deferredInstallPrompt = null;

getStarted?.addEventListener("click", () => {
  window.location.href = "auth.html";
});

menuBtn?.addEventListener("click", (event) => {
  event.stopPropagation();
  if (!homeMenu) return;
  const isHidden = homeMenu.hasAttribute("hidden");
  if (isHidden) {
    homeMenu.removeAttribute("hidden");
  } else {
    homeMenu.setAttribute("hidden", "");
  }
});

// Rufe menu idan an danna waje
document.addEventListener("click", (event) => {
  if (
    homeMenu &&
    !homeMenu.hasAttribute("hidden") &&
    !homeMenu.contains(event.target) &&
    event.target !== menuBtn
  ) {
    homeMenu.setAttribute("hidden", "");
  }
});

// Nuna maɓallin Install idan ana iya girka PWA
window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  deferredInstallPrompt = event;
  installAppBtn?.removeAttribute("hidden");
});

installAppBtn?.addEventListener("click", async () => {
  if (!deferredInstallPrompt) return;
  deferredInstallPrompt.prompt();
  await deferredInstallPrompt.userChoice;
  deferredInstallPrompt = null;
  installAppBtn.setAttribute("hidden", "");
});

document.addEventListener("DOMContentLoaded", () => {
  console.log("SariSari OS started successfully!");
});

if ("serviceWorker" in navigator) {
  window.addEventListener("load", async () => {
    try {
      await navigator.serviceWorker.register("./service-worker.js");
      console.log("Service Worker registered successfully!");
    } catch (error) {
      console.error("Service Worker registration failed:", error);
    }
  });
}
