import { auth, db } from "./firebase.js";

import {
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/11.0.0/firebase-auth.js";

import {
  collection,
  doc,
  onSnapshot,
  serverTimestamp,
  runTransaction
} from "https://www.gstatic.com/firebasejs/11.0.0/firebase-firestore.js";

// HTML ELEMENTS
const saleProduct = document.getElementById("saleProduct");
const saleQuantity = document.getElementById("saleQuantity");
const salesForm = document.getElementById("salesForm");
const checkoutForm = document.getElementById("checkoutForm");

const cartList = document.getElementById("cartList");
const cartTotal = document.getElementById("cartTotal");
const amountReceived = document.getElementById("amountReceived");
const changeAmount = document.getElementById("changeAmount");

const paymentMethod = document.getElementById("paymentMethod");
const salesMessage = document.getElementById("salesMessage");
const checkoutMessage = document.getElementById("checkoutMessage");

let currentUser = null;
let availableProducts = [];
let cart = [];
let unsubscribeProducts = null;
let processingSale = false;

// Currency
const naira = new Intl.NumberFormat("en-NG", {
  style: "currency",
  currency: "NGN"
});

function showMessage(element, message, color = "#9ca9a1") {
  element.textContent = message;
  element.style.color = color;
}

// AUTHENTICATION
onAuthStateChanged(auth, (user) => {
  if (!user) {
    window.location.href = "auth.html";
    return;
  }

  currentUser = user;
  loadAvailableProducts(user.uid);
});

// LOAD INVENTORY PRODUCTS
function loadAvailableProducts(uid) {
  if (unsubscribeProducts) {
    unsubscribeProducts();
  }

  const productsRef = collection(
    db,
    "users",
    uid,
    "products"
  );

  unsubscribeProducts = onSnapshot(productsRef, (snapshot) => {
    availableProducts = snapshot.docs.map((item) => ({
      id: item.id,
      ...item.data()
    }));

    saleProduct.replaceChildren();

    const placeholder = document.createElement("option");
    placeholder.value = "";
    placeholder.textContent = "Select a product";
    saleProduct.appendChild(placeholder);

    availableProducts.forEach((product) => {
      const option = document.createElement("option");
      option.value = product.id;
      option.textContent =
        `${product.name} - ${naira.format(product.sellingPrice)} (Stock: ${product.stockQuantity})`;
      option.disabled = product.stockQuantity <= 0;
      saleProduct.appendChild(option);
    });

    showMessage(
      salesMessage,
      availableProducts.length
        ? "Products loaded successfully."
        : "No products found. Add products to Inventory first.",
      availableProducts.length ? "#10b981" : "#facc15"
    );

    renderCart();

  }, (error) => {
    console.error("Product loading error:", error);
    showMessage(
      salesMessage,
      "Unable to load products: " + error.message,
      "#ff6b6b"
    );
  });
}

// ADD TO CART
salesForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const productId = saleProduct.value;
  const quantity = Number(saleQuantity.value);

  if (!productId) {
    showMessage(salesMessage, "Please select a product.", "#ff6b6b");
    return;
  }

  if (!Number.isInteger(quantity) || quantity < 1) {
    showMessage(salesMessage, "Enter a valid quantity.", "#ff6b6b");
    return;
  }

  const product = availableProducts.find(
    item => item.id === productId
  );

  if (!product) {
    showMessage(salesMessage, "Product not found.", "#ff6b6b");
    return;
  }

  if (quantity > product.stockQuantity) {
    showMessage(
      salesMessage,
      `Only ${product.stockQuantity} units available.`,
      "#ff6b6b"
    );
    return;
  }

  const existingItem = cart.find(
    item => item.productId === productId
  );

  const newQuantity =
    (existingItem ? existingItem.quantity : 0) + quantity;

  if (newQuantity > product.stockQuantity) {
    showMessage(
      salesMessage,
      "Cart quantity exceeds available stock.",
      "#ff6b6b"
    );
    return;
  }

  if (existingItem) {
    existingItem.quantity = newQuantity;
  } else {
    cart.push({
      productId: product.id,
      name: product.name,
      price: product.sellingPrice,
      quantity
    });
  }

  salesForm.reset();
  saleQuantity.value = 1;

  showMessage(salesMessage, "Product added to cart!", "#10b981");

  renderCart();
});

// RENDER CART
function renderCart() {
  cartList.replaceChildren();

  if (cart.length === 0) {
    const empty = document.createElement("p");
    empty.textContent = "Your cart is empty.";
    cartList.appendChild(empty);
  }

  let total = 0;

  cart.forEach((item, index) => {
    const subtotal = item.price * item.quantity;
    total += subtotal;

    const row = document.createElement("div");
    row.className = "cart-item";

    const details = document.createElement("div");

    const name = document.createElement("h3");
    name.textContent = item.name;

    const info = document.createElement("p");
    info.textContent =
      `${item.quantity} × ${naira.format(item.price)}`;

    const lineTotal = document.createElement("p");
    lineTotal.textContent = naira.format(subtotal);

    details.append(name, info, lineTotal);

    const removeButton = document.createElement("button");
    removeButton.type = "button";
    removeButton.textContent = "Remove";
    removeButton.className = "delete-product-btn";

    removeButton.addEventListener("click", () => {
      cart.splice(index, 1);
      renderCart();
    });

    row.append(details, removeButton);
    cartList.appendChild(row);
  });

  cartTotal.textContent = naira.format(total);

  updateChange();
}

// UPDATE CHANGE
function updateChange() {
  const total = cart.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );

  if (total === 0) {
    changeAmount.textContent = naira.format(0);
    return;
  }

  const received = Number(amountReceived.value);
  const change = Number.isFinite(received) ? received - total : 0;

  changeAmount.textContent = naira.format(
    change > 0 ? change : 0
  );
}

amountReceived.addEventListener("input", updateChange);

// COMPLETE SALE
checkoutForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  if (!currentUser) {
    showMessage(checkoutMessage, "Please login first.", "#ff6b6b");
    return;
  }

  if (processingSale) return;

  if (cart.length === 0) {
    showMessage(checkoutMessage, "Your cart is empty.", "#ff6b6b");
    return;
  }

  const total = cart.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );

  const received = Number(amountReceived.value);

  if (!Number.isFinite(received) || received < total) {
    showMessage(
      checkoutMessage,
      "Amount received is not enough.",
      "#ff6b6b"
    );
    return;
  }

  const saleItems = cart.map(item => ({ ...item }));
  const method = paymentMethod.value;

  processingSale = true;

  const checkoutButton = checkoutForm.querySelector(
    'button[type="submit"]'
  );
  checkoutButton.disabled = true;

  showMessage(checkoutMessage, "Processing sale...");

  try {
    await runTransaction(db, async (transaction) => {
      const productRefs = saleItems.map(item =>
        doc(
          db,
          "users",
          currentUser.uid,
          "products",
          item.productId
        )
      );

      const productSnapshots = [];

      for (const productRef of productRefs) {
        const productSnapshot = await transaction.get(productRef);
        productSnapshots.push(productSnapshot);
      }

      const verifiedItems = [];

      for (let i = 0; i < saleItems.length; i++) {
        const item = saleItems[i];
        const productSnapshot = productSnapshots[i];

        if (!productSnapshot.exists()) {
          throw new Error(`${item.name} no longer exists.`);
        }

        const latestProduct = productSnapshot.data();

        if (latestProduct.stockQuantity < item.quantity) {
          throw new Error(
            `Insufficient stock for ${item.name}. Available: ${latestProduct.stockQuantity}`
          );
        }

        if (latestProduct.sellingPrice !== item.price) {
          throw new Error(
            `The price of ${item.name} has changed. Please refresh and add it again.`
          );
        }

        verifiedItems.push({
          productId: item.productId,
          costPrice: latestProduct.costPrice,
          name: latestProduct.name,
          price: latestProduct.sellingPrice,
          quantity: item.quantity,
          subtotal: latestProduct.sellingPrice * item.quantity
        });
      }

      for (let i = 0; i < saleItems.length; i++) {
        const latestProduct = productSnapshots[i].data();

        transaction.update(productRefs[i], {
          stockQuantity:
            latestProduct.stockQuantity - saleItems[i].quantity
        });
      }

      const salesRef = doc(
        collection(
          db,
          "users",
          currentUser.uid,
          "sales"
        )
      );

      transaction.set(salesRef, {
        ownerUid: currentUser.uid,
        items: verifiedItems,
        totalAmount: total,
        amountReceived: received,
        change: received - total,
        paymentMethod: method,
        status: "Completed",
        createdAt: serverTimestamp()
      });
    });

    cart = [];
    checkoutForm.reset();
    salesForm.reset();
    saleQuantity.value = 1;

    renderCart();

    showMessage(
      checkoutMessage,
      "Sale completed successfully! Inventory updated.",
      "#10b981"
    );

    showMessage(salesMessage, "Ready for next sale.", "#10b981");

  } catch (error) {
    console.error("Checkout error:", error);
    showMessage(
      checkoutMessage,
      "Sale failed: " + error.message,
      "#ff6b6b"
    );
  } finally {
    processingSale = false;
    checkoutButton.disabled = false;
  }
});

window.addEventListener("beforeunload", () => {
  if (unsubscribeProducts) {
    unsubscribeProducts();
  }
});
