
import { auth, db } from "./firebase.js";

import {
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/11.0.0/firebase-auth.js";

import {
  collection,
  query,
  orderBy,
  onSnapshot
} from "https://www.gstatic.com/firebasejs/11.0.0/firebase-firestore.js";

// HTML ELEMENTS
const totalSales = document.getElementById("totalSales");
const totalRevenue = document.getElementById("totalRevenue");
const historyMessage = document.getElementById("historyMessage");
const salesHistoryList = document.getElementById("salesHistoryList");

// CURRENCY FORMAT
const naira = new Intl.NumberFormat("en-NG", {
  style: "currency",
  currency: "NGN"
});

let unsubscribeSales = null;

// AUTHENTICATION
onAuthStateChanged(auth, (user) => {
  if (!user) {
    window.location.href = "auth.html";
    return;
  }

  loadSalesHistory(user.uid);
});

// LOAD SALES HISTORY
function loadSalesHistory(uid) {
  if (unsubscribeSales) {
    unsubscribeSales();
  }

  const salesRef = collection(db, "users", uid, "sales");

  const salesQuery = query(
    salesRef,
    orderBy("createdAt", "desc")
  );

  unsubscribeSales = onSnapshot(
    salesQuery,
    (snapshot) => {

      const sales = snapshot.docs.map((saleDoc) => ({
        id: saleDoc.id,
        ...saleDoc.data()
      }));

      totalSales.textContent = sales.length;

      const revenue = sales.reduce(
        (sum, sale) => sum + Number(sale.totalAmount || 0),
        0
      );

      totalRevenue.textContent = naira.format(revenue);

      salesHistoryList.replaceChildren();

      if (sales.length === 0) {
        historyMessage.textContent =
          "No sales records found yet.";

        return;
      }

      historyMessage.textContent =
        "Sales records loaded successfully.";

      sales.forEach((sale) => {
        const card = document.createElement("div");
        card.className = "service-card";
        card.style.marginBottom = "18px";

        const heading = document.createElement("h3");
        heading.textContent = "🧾 Completed Sale";

        const date = document.createElement("p");

        if (sale.createdAt?.toDate) {
          date.textContent =
            sale.createdAt.toDate().toLocaleString("en-NG");
        } else {
          date.textContent = "Date unavailable";
        }

        const payment = document.createElement("p");
        payment.textContent =
          "Payment: " + (sale.paymentMethod || "Unknown");

        const total = document.createElement("h2");
        total.style.color = "var(--gold)";
        total.textContent =
          naira.format(Number(sale.totalAmount || 0));

        const itemsTitle = document.createElement("p");
        itemsTitle.textContent = "Products sold:";

        const itemsList = document.createElement("div");

        (sale.items || []).forEach((item) => {
          const itemRow = document.createElement("p");

          itemRow.textContent =
            `${item.name} × ${item.quantity} — ${naira.format(Number(item.subtotal || 0))}`;

          itemsList.appendChild(itemRow);
        });

        const received = document.createElement("p");
        received.textContent =
          "Amount Received: " +
          naira.format(Number(sale.amountReceived || 0));

        const change = document.createElement("p");
        change.textContent =
          "Change: " +
          naira.format(Number(sale.change || 0));

        const status = document.createElement("p");
        status.textContent = "Status: " + (sale.status || "Unknown");
        status.style.color = "#10b981";

        
const receiptButton = document.createElement("button");

receiptButton.textContent = "🧾 View Receipt";

receiptButton.style.width = "100%";
receiptButton.style.padding = "14px";
receiptButton.style.marginTop = "15px";
receiptButton.style.border = "none";
receiptButton.style.borderRadius = "10px";
receiptButton.style.background = "var(--gold)";
receiptButton.style.color = "#071510";
receiptButton.style.fontWeight = "bold";

receiptButton.addEventListener("click", () => {
  window.location.href =
    `receipt.html?id=${encodeURIComponent(sale.id)}`;
});


        card.append(
  heading,
  date,
  payment,
  itemsTitle,
  itemsList,
  total,
  received,
  change,
  status,
  receiptButton
);

        salesHistoryList.appendChild(card);
      });
    },

    (error) => {
      console.error("Sales history error:", error);

      historyMessage.textContent =
        "Unable to load sales history: " + error.message;

      historyMessage.style.color = "#ff6b6b";
    }
  );
}
