
import { auth } from "./firebase.js";

import {
  onAuthStateChanged,
  signOut
} from "https://www.gstatic.com/firebasejs/11.0.0/firebase-auth.js";

const ownerName = document.getElementById("ownerName");
const logoutBtn = document.getElementById("logoutBtn");
const dashboardMessage = document.getElementById("dashboardMessage");

// Check logged-in user
onAuthStateChanged(auth, (user) => {

  if (user) {
    ownerName.textContent =
      user.displayName || user.email || "Store Owner";

    dashboardMessage.textContent =
      "Your account is active. Welcome to SariSari OS!";

  } else {
    window.location.href = "auth.html";
  }

});

// Logout
logoutBtn.addEventListener("click", async () => {

  logoutBtn.disabled = true;

  try {
    await signOut(auth);
    window.location.href = "auth.html";

  } catch (error) {
    console.error("Logout error:", error);

    dashboardMessage.textContent =
      "Unable to logout. Please try again.";

    logoutBtn.disabled = false;
  }

});
