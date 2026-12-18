'use strict';

// В хранилище лежат только id, количество и код скидки. Цены берём из data.js.
const cartKey = 'kr4-js-shop.cart.v1';
const promoCode = 'SHOP10';
const maxQuantity = 99;
const cartMessage = document.querySelector('#cart-message');
let messageTimer;

function showCartMessage(message) {
  clearTimeout(messageTimer);
  cartMessage.textContent = message;
  messageTimer = setTimeout(() => { cartMessage.textContent = ''; }, 3500);
}

function readCart() {
  const cart = { items: [], promo: '' };
  try {
    const saved = JSON.parse(localStorage.getItem(cartKey));
    if (!Array.isArray(saved?.items)) return cart;
    for (const item of saved.items) {
      if (!findProductById(products, item?.id)?.isAvailable) continue;
      if (!Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > maxQuantity) continue;
      if (cart.items.some(row => row.id === item.id)) continue;
      cart.items.push({ id: item.id, quantity: item.quantity });
    }
    if (cart.items.length && saved.promo === promoCode) cart.promo = promoCode;
  } catch (error) {
    if (!(error instanceof SyntaxError)) showCartMessage('Хранилище браузера недоступно.');
  }
  return cart;
}

let cart = readCart();

// Считаем в копейках, чтобы не накапливать погрешность при сложении цен.
function getCartSummary() {
  const lines = cart.items.map(({ id, quantity }) => {
    const product = findProductById(products, id);
    const unitPrice = Math.round(calculateFinalPrice(product.price, product.discountPercent) * 100);
    return { product, quantity, unitPrice, amount: unitPrice * quantity };
  });
  const count = lines.reduce((sum, line) => sum + line.quantity, 0);
  const original = lines.reduce((sum, line) => sum + Math.round(line.product.price * 100) * line.quantity, 0);
  const subtotal = lines.reduce((sum, line) => sum + line.amount, 0);
  const promoDiscount = cart.promo === promoCode ? Math.round(subtotal * 0.1) : 0;
  return { lines, count, original, discount: original - subtotal, promoDiscount, total: subtotal - promoDiscount };
}

function updateCart() {
  const summary = getCartSummary();
  document.querySelector('[data-cart-count]').textContent = String(summary.count);
  document.dispatchEvent(new CustomEvent('cartchange', { detail: summary }));
}

function saveCart() {
  if (!cart.items.length) cart.promo = '';
  try {
    if (cart.items.length) localStorage.setItem(cartKey, JSON.stringify(cart));
    else localStorage.removeItem(cartKey);
  } catch {
    showCartMessage('Не удалось сохранить корзину. Разрешите хранение данных в браузере.');
    return false;
  }
  updateCart();
  return true;
}

function setCartQuantity(id, quantity) {
  if (!findProductById(products, id)?.isAvailable || !Number.isInteger(quantity) || quantity < 0) return;
  if (quantity > maxQuantity) {
    showCartMessage(`Можно добавить до ${maxQuantity} штук одного товара.`);
    return;
  }
  const item = cart.items.find(row => row.id === id);
  if (quantity === 0) cart.items = cart.items.filter(row => row.id !== id);
  else if (item) item.quantity = quantity;
  else cart.items.push({ id, quantity });
  if (saveCart()) return true;
  cart = readCart();
}

function clearCart() {
  const previous = cart;
  cart = { items: [], promo: '' };
  if (saveCart()) return true;
  cart = previous;
  return false;
}

function createCartButton(product) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'button button--primary add-to-cart';
  button.dataset.addToCart = String(product.id);
  button.textContent = 'В корзину';
  button.setAttribute('aria-label', `В корзину — ${product.title}`);
  return button;
}

// Делегирование работает и на карточках, созданных заново после фильтрации.
document.addEventListener('click', event => {
  const button = event.target.closest('[data-add-to-cart]');
  if (!button) return;
  const id = Number(button.dataset.addToCart);
  const product = findProductById(products, id);
  if (!product?.isAvailable) return;
  const quantity = cart.items.find(row => row.id === id)?.quantity || 0;
  if (setCartQuantity(id, quantity + 1)) {
    showCartMessage(`${product.title} в корзине · ${quantity + 1} шт.`);
  }
});

function refreshCart() {
  cart = readCart();
  updateCart();
}

window.addEventListener('storage', event => {
  if (event.key === cartKey || event.key === null) refreshCart();
});
window.addEventListener('pageshow', event => {
  if (event.persisted) refreshCart();
});
updateCart();
