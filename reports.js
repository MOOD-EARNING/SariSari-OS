
import { auth, db } from "./firebase.js";

import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/11.0.0/firebase-auth.js";

import {
  collection,
  query,
  orderBy,
  onSnapshot
} from "https://www.gstatic.com/firebasejs/11.0.0/firebase-firestore.js";

const totalSalesEl = document.getElementById("totalSales");
const totalExpensesEl = document.getElementById("totalExpenses");
const grossProfitEl = document.getElementById("grossProfit");
const transactionCountEl = document.getElementById("transactionCount");

const summarySalesEl = document.getElementById("summarySales");
const summaryExpensesEl = document.getElementById("summaryExpenses");
const summaryProfitEl = document.getElementById("summaryProfit");

const reportPeriod = document.getElementById("reportPeriod");
const reportMessage = document.getElementById("reportMessage");

let allSales = [];
let allExpenses = [];

let unsubscribeSales = null;
let unsubscribeExpenses = null;

let salesLoaded = false;
let expensesLoaded = false;

const roundMoney = value =>
  Math.round((Number(value) + Number.EPSILON) * 100) / 100;

const money = amount =>
  new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN"
  }).format(amount || 0);

function getExpenseDate(expense) {
  if (expense.expenseDate) {
    const [year, month, day] = expense.expenseDate.split("-").map(Number);
    return new Date(year, month - 1, day);
  }

  if (expense.createdAt?.toDate) {
    return expense.createdAt.toDate();
  }

  return null;
}

function getSaleDate(sale) {
  if (sale.createdAt?.toDate) {
    return sale.createdAt.toDate();
  }

  return null;
}

function isInPeriod(date, period) {
  if (!date) return false;

  const now = new Date();
  const start = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate()
  );

  if (period === "today") {
    return date >= start && date <= now;
  }

  if (period === "week") {
    const day = start.getDay();
    const mondayOffset = day === 0 ? 6 : day - 1;

    const weekStart = new Date(start);
    weekStart.setDate(start.getDate() - mondayOffset);

    return date >= weekStart && date <= now;
  }

  if (period === "month") {
    const monthStart = new Date(
      now.getFullYear(),
      now.getMonth(),
      1
    );

    return date >= monthStart && date <= now;
  }

  if (period === "year") {
    const yearStart = new Date(now.getFullYear(), 0, 1);

    return date >= yearStart && date <= now;
  }

  return period === "all";
}

function calculateReports() {
  if (!salesLoaded || !expensesLoaded) return;

  const period = reportPeriod.value;

  const filteredSales = allSales.filter(sale =>
    sale.status !== "Voided" &&
    isInPeriod(getSaleDate(sale), period)
  );

  const filteredExpenses = allExpenses.filter(expense =>
    isInPeriod(getExpenseDate(expense), period)
  );

  const salesTotal = filteredSales.reduce(
    (sum, sale) => sum + Number(sale.totalAmount || 0),
    0
  );

  const expensesTotal = filteredExpenses.reduce(
    (sum, expense) => sum + Number(expense.amount || 0),
    0
  );

  const costTotal = filteredSales.reduce((sum, sale) => {
    const items = Array.isArray(sale.items) ? sale.items : [];

    const saleCost = items.reduce((itemSum, item) => {
      return itemSum +
        Number(item.costPrice || 0) * Number(item.quantity || 0);
    }, 0);

    return sum + saleCost;
  }, 0);

  // Net profit = sales - cost of goods - expenses
  const profit = roundMoney(salesTotal - costTotal - expensesTotal);

  totalSalesEl.textContent = money(salesTotal);
  totalExpensesEl.textContent = money(expensesTotal);
  grossProfitEl.textContent = money(profit);
  transactionCountEl.textContent = filteredSales.length;

  summarySalesEl.textContent = money(salesTotal);
  summaryExpensesEl.textContent = money(expensesTotal);
  summaryProfitEl.textContent = money(profit);

  // Old sales saved before costPrice was recorded make profit look too high
  const missingCost = filteredSales.some(sale =>
    (Array.isArray(sale.items) ? sale.items : []).some(
      item => item.costPrice === undefined
    )
  );

  reportMessage.style.color = missingCost ? "#facc15" : "#10b981";
  reportMessage.textContent = missingCost
    ? "Note: some older sales have no cost price, so profit may be higher than the real figure."
    : "Reports updated successfully.";
}

reportPeriod.addEventListener("change", calculateReports);

onAuthStateChanged(auth, user => {
  if (!user) {
    window.location.href = "auth.html";
    return;
  }

  reportMessage.textContent = "Loading reports...";

  const salesQuery = query(
    collection(db, "users", user.uid, "sales"),
    orderBy("createdAt", "desc")
  );

  if (unsubscribeSales) unsubscribeSales();
  if (unsubscribeExpenses) unsubscribeExpenses();

  unsubscribeSales = onSnapshot(salesQuery, snapshot => {
    allSales = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));

    salesLoaded = true;
    calculateReports();

  }, error => {
    console.error("Sales report error:", error);
    reportMessage.textContent =
      "Unable to load sales reports: " + error.message;
  });

  const expensesQuery = query(
    collection(db, "users", user.uid, "expenses"),
    orderBy("createdAt", "desc")
  );

  unsubscribeExpenses = onSnapshot(expensesQuery, snapshot => {
    allExpenses = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));

    expensesLoaded = true;
    calculateReports();

  }, error => {
    console.error("Expenses report error:", error);
    reportMessage.textContent =
      "Unable to load expense reports: " + error.message;
  });
});
