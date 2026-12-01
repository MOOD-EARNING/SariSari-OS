
import { auth, db } from "./firebase.js";

import {
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/11.0.0/firebase-auth.js";

import {
  doc,
  getDoc
} from "https://www.gstatic.com/firebasejs/11.0.0/firebase-firestore.js";

// HTML ELEMENTS
const receiptMessage = document.getElementById("receiptMessage");
const receiptDetails = document.getElementById("receiptDetails");
const receiptItems = document.getElementById("receiptItems");
const receiptTotals = document.getElementById("receiptTotals");
const printReceipt = document.getElementById("printReceipt");

// CURRENCY FORMAT
const naira = new Intl.NumberFormat("en-NG", {
  style: "currency",
  currency: "NGN"
});

// GET SALE ID FROM URL
const params = new URLSearchParams(window.location.search);
const saleId = params.get("id");

// AUTHENTICATION
onAuthStateChanged(auth, async (user) => {
  if (!user) {
    window.location.href = "auth.html";
    return;
  }

  if (!saleId) {
    showError("Receipt ID is missing.");
    return;
  }

  await loadReceipt(user.uid, saleId);
});

// SHOW ERROR
function showError(message) {
  receiptMessage.textContent = message;
  receiptMessage.style.color = "#ff6b6b";
  printReceipt.style.display = "none";
}

// LOAD RECEIPT
async function loadReceipt(uid, id) {
  try {
    const saleRef = doc(db, "users", uid, "sales", id);
    const saleSnapshot = await getDoc(saleRef);

    if (!saleSnapshot.exists()) {
      showError("Receipt not found.");
      return;
    }

    const sale = saleSnapshot.data();

    receiptMessage.textContent = "Receipt loaded successfully.";
    receiptMessage.style.color = "#10b981";

    // RECEIPT DATE
    let saleDate = "Date unavailable";

    if (sale.createdAt?.toDate) {
      saleDate = sale.createdAt.toDate().toLocaleString("en-NG");
    }

    // RECEIPT DETAILS
    const receiptNumber = document.createElement("p");
    receiptNumber.textContent = "Receipt ID: " + id;

    const date = document.createElement("p");
    date.textContent = "Date: " + saleDate;

    const payment = document.createElement("p");
    payment.textContent = "Payment Method: " + (sale.paymentMethod || "Unknown");

    const status = document.createElement("p");
    status.textContent = "Status: " + (sale.status || "Unknown");

    receiptDetails.replaceChildren(
      receiptNumber,
      date,
      payment,
      status
    );

    // SOLD PRODUCTS
    receiptItems.replaceChildren();

    const heading = document.createElement("h3");
    heading.textContent = "Items Purchased";

    receiptItems.appendChild(heading);

    (sale.items || []).forEach((item) => {
      const row = document.createElement("p");

      row.textContent =
        `${item.name} × ${item.quantity} = ${naira.format(Number(item.subtotal || 0))}`;

      receiptItems.appendChild(row);
    });

    // TOTALS
    receiptTotals.replaceChildren();

    const total = document.createElement("h3");
    total.textContent =
      "Total: " + naira.format(Number(sale.totalAmount || 0));

    const received = document.createElement("p");
    received.textContent =
      "Amount Received: " + naira.format(Number(sale.amountReceived || 0));

    const change = document.createElement("p");
    change.textContent =
      "Change: " + naira.format(Number(sale.change || 0));

    receiptTotals.append(total, received, change);

  } catch (error) {
    console.error("Receipt loading error:", error);
    showError("Unable to load receipt: " + error.message);
  }
}

// PRINT / SAVE PDF
printReceipt.addEventListener("click", () => {
  window.print();
});
