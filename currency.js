// Shared currency helper for SariSari OS
// Each store owner chooses their own currency (saved in users/{uid}.currency)

import { getLanguage } from "./i18n.js";
import { auth, db } from "./firebase.js";

import {
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/11.0.0/firebase-auth.js";

import {
  doc,
  getDoc
} from "https://www.gstatic.com/firebasejs/11.0.0/firebase-firestore.js";

const STORAGE_KEY = "sarisari_currency";
const DEFAULT_CODE = "NGN";

export const CURRENCIES = [
  { code: "NGN", name: "Nigerian Naira", locale: "en-NG" },
  { code: "GHS", name: "Ghanaian Cedi", locale: "en-GH" },
  { code: "KES", name: "Kenyan Shilling", locale: "en-KE" },
  { code: "TZS", name: "Tanzanian Shilling", locale: "en-TZ" },
  { code: "UGX", name: "Ugandan Shilling", locale: "en-UG" },
  { code: "ZAR", name: "South African Rand", locale: "en-ZA" },
  { code: "ETB", name: "Ethiopian Birr", locale: "en-ET" },
  { code: "EGP", name: "Egyptian Pound", locale: "en-EG" },
  { code: "MAD", name: "Moroccan Dirham", locale: "fr-MA" },
  { code: "XOF", name: "West African CFA Franc", locale: "fr-SN" },
  { code: "XAF", name: "Central African CFA Franc", locale: "fr-CM" },
  { code: "USD", name: "US Dollar", locale: "en-US" },
  { code: "GBP", name: "British Pound", locale: "en-GB" },
  { code: "EUR", name: "Euro", locale: "en-IE" },
  { code: "CAD", name: "Canadian Dollar", locale: "en-CA" },
  { code: "AUD", name: "Australian Dollar", locale: "en-AU" },
  { code: "INR", name: "Indian Rupee", locale: "en-IN" },
  { code: "PKR", name: "Pakistani Rupee", locale: "en-PK" },
  { code: "BDT", name: "Bangladeshi Taka", locale: "en-BD" },
  { code: "PHP", name: "Philippine Peso", locale: "en-PH" },
  { code: "IDR", name: "Indonesian Rupiah", locale: "id-ID" },
  { code: "MYR", name: "Malaysian Ringgit", locale: "en-MY" },
  { code: "AED", name: "UAE Dirham", locale: "en-AE" },
  { code: "SAR", name: "Saudi Riyal", locale: "en-SA" },
  { code: "BRL", name: "Brazilian Real", locale: "pt-BR" },
  { code: "MXN", name: "Mexican Peso", locale: "es-MX" }
];

function findCurrency(code) {
  return CURRENCIES.find((item) => item.code === code) || null;
}

export function getCurrencyCode() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved && findCurrency(saved)) return saved;
  } catch (error) {
    // storage not available
  }
  return DEFAULT_CODE;
}

export function setCurrencyCode(code) {
  if (!findCurrency(code)) return;
  try {
    localStorage.setItem(STORAGE_KEY, code);
  } catch (error) {
    // storage not available
  }
}

export function formatCurrency(amount) {
  const currency = findCurrency(getCurrencyCode());
  const value = Number(amount) || 0;

  try {
    return new Intl.NumberFormat(currency.locale, {
      style: "currency",
      currency: currency.code
    }).format(value);
  } catch (error) {
    return currency.code + " " + value.toFixed(2);
  }
}

function getLocale() {
  const language = getLanguage();

  if (language === "ha") return "ha-NG";
  if (language === "fr") return "fr-FR";
  if (language === "tl") return "fil-PH";

  const currency = findCurrency(getCurrencyCode());
  return currency ? currency.locale : "en-NG";
}

// Date and time, e.g. "2 Dec 2026, 9:33 am" (format follows the store's country)
export function formatDateTime(value) {
  const date = value instanceof Date ? value : new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  try {
    return new Intl.DateTimeFormat(getLocale(), {
      dateStyle: "medium",
      timeStyle: "short"
    }).format(date);
  } catch (error) {
    return date.toLocaleString();
  }
}

// Date only. Accepts a Date or a "YYYY-MM-DD" string.
export function formatDate(value) {
  let date = value;

  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [year, month, day] = value.split("-").map(Number);
    date = new Date(year, month - 1, day);
  } else if (!(value instanceof Date)) {
    date = new Date(value);
  }

  if (Number.isNaN(date.getTime())) return String(value || "");

  try {
    return new Intl.DateTimeFormat(getLocale(), {
      dateStyle: "medium"
    }).format(date);
  } catch (error) {
    return date.toLocaleDateString();
  }
}

export function getCurrencySymbol() {
  const currency = findCurrency(getCurrencyCode());

  try {
    const parts = new Intl.NumberFormat(currency.locale, {
      style: "currency",
      currency: currency.code
    }).formatToParts(0);

    const symbol = parts.find((part) => part.type === "currency");
    return symbol ? symbol.value : currency.code;
  } catch (error) {
    return currency.code;
  }
}

// Replace the default Naira sign in static page text (labels, 0.00 placeholders)
function applyStaticSymbols() {
  if (getCurrencyCode() === DEFAULT_CODE || !document.body) return;

  const symbol = getCurrencySymbol();
  const zero = formatCurrency(0);

  const walker = document.createTreeWalker(
    document.body,
    NodeFilter.SHOW_TEXT
  );

  const nodes = [];

  while (walker.nextNode()) {
    const node = walker.currentNode;
    const tag = node.parentElement ? node.parentElement.tagName : "";

    if (tag !== "SCRIPT" && tag !== "STYLE" && node.nodeValue.includes("₦")) {
      nodes.push(node);
    }
  }

  nodes.forEach((node) => {
    node.nodeValue = node.nodeValue
      .replaceAll("₦0.00", zero)
      .replaceAll("₦", symbol);
  });
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", applyStaticSymbols);
} else {
  applyStaticSymbols();
}

// Keep the saved currency in sync with the account (new device, changed currency)
// The register page is skipped so it does not reload while the account is created.
if (!window.location.pathname.endsWith("auth.html")) {
  onAuthStateChanged(auth, async (user) => {
    if (!user) {
      try {
        localStorage.removeItem(STORAGE_KEY);
      } catch (error) {
        // ignore
      }
      return;
    }

    try {
      const snapshot = await getDoc(doc(db, "users", user.uid));

      if (!snapshot.exists()) return;

      const saved = snapshot.data().currency;
      const code = saved && findCurrency(saved) ? saved : DEFAULT_CODE;

      if (code !== getCurrencyCode()) {
        setCurrencyCode(code);
        window.location.reload();
      }
    } catch (error) {
      console.error("Currency sync error:", error);
    }
  });
}
