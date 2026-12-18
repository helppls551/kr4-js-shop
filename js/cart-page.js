'use strict';

const cartList = document.querySelector('.cart-list');
const emptyCart = document.querySelector('.cart-empty');
const promoForm = document.querySelector('#promo-form');
const promoInput = document.querySelector('#promo-input');
const promoResult = document.querySelector('#promo-result');

function createCartLine({ product, quantity, unitPrice, amount }) {
  const row = document.querySelector('#cart-line').content.firstElementChild.cloneNode(true);
  row.dataset.id = product.id;
  const title = row.querySelector('a');
  title.textContent = product.title;
  title.href = product.detailsUrl;
  row.querySelector('img').src = product.thumbnail || product.image;
  row.querySelector('.unit-price').textContent = `${formatPrice(unitPrice / 100)} за шт.`;
  row.querySelector('.quantity').textContent = quantity;
  row.querySelector('strong').textContent = formatPrice(amount / 100);

  const names = { minus: 'Уменьшить количество', plus: 'Увеличить количество', remove: 'Удалить' };
  for (const button of row.querySelectorAll('button')) {
    const action = button.dataset.action;
    button.setAttribute('aria-label', `${names[action]} — ${product.title}`);
    button.disabled = (action === 'minus' && quantity === 1) ||
                      (action === 'plus' && quantity === maxQuantity);
  }
  return row;
}

function renderCart(summary) {
  emptyCart.hidden = summary.count > 0;
  document.querySelector('.cart-layout').hidden = !summary.count;
  cartList.replaceChildren(...summary.lines.map(createCartLine));
  document.querySelector('#item-count').textContent = summary.count;
  document.querySelector('#base-price').textContent = formatPrice(summary.original / 100);
  document.querySelector('#item-discount').textContent = formatPrice(-summary.discount / 100 || 0);
  document.querySelector('#promo-row').hidden = !summary.promoDiscount;
  document.querySelector('#promo-discount').textContent = formatPrice(-summary.promoDiscount / 100);
  document.querySelector('#cart-total').textContent = formatPrice(summary.total / 100);
  promoInput.readOnly = Boolean(cart.promo);
  promoInput.value = cart.promo;
  promoInput.removeAttribute('aria-invalid');
  promoForm.querySelector('button').textContent = cart.promo ? 'Убрать' : 'Применить';
  document.querySelector('#promo-hint').hidden = Boolean(cart.promo);
  promoResult.textContent = cart.promo ? 'Скидка 10% применена.' : '';
}

cartList.addEventListener('click', event => {
  const button = event.target.closest('[data-action]');
  if (!button) return;
  const row = button.closest('li');
  const index = [...cartList.children].indexOf(row);
  const item = cart.items[index];
  const action = button.dataset.action;
  const quantity = action === 'remove' ? 0 : item.quantity + (action === 'plus' ? 1 : -1);
  if (!setCartQuantity(item.id, quantity)) return;

  // После замены строк возвращаем фокус к кнопке, чтобы можно было продолжать с клавиатуры.
  const nextRow = cartList.children[index] || cartList.lastElementChild;
  const nextButton = nextRow?.querySelector(`[data-action="${action}"]:enabled`);
  (nextButton || nextRow?.querySelector('button:enabled') || emptyCart.querySelector('a')).focus();
});

document.querySelector('#clear-cart').addEventListener('click', () => {
  if (clearCart()) emptyCart.querySelector('a').focus();
});

promoForm.addEventListener('submit', event => {
  event.preventDefault();
  if (!cart.promo && promoInput.value.trim().toUpperCase() !== promoCode) {
    promoInput.setAttribute('aria-invalid', 'true');
    promoResult.textContent = 'Промокод не найден. Проверьте написание.';
    promoInput.focus();
    return;
  }
  const previous = cart.promo;
  cart.promo = previous ? '' : promoCode;
  if (!saveCart()) cart.promo = previous;
});

document.addEventListener('cartchange', event => renderCart(event.detail));
renderCart(getCartSummary());
