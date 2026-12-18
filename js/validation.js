'use strict';

function errorText(field) {
    const value = field.value.trim();
    if (field.validity.valueMissing) {
        if (field.type === 'checkbox') return 'Подтвердите согласие на обработку данных.';
        if (field.tagName === 'SELECT') return 'Выберите значение из списка.';
        return 'Заполните обязательное поле.';
    }
    if (field.name === 'name' && value.length < 2) {
        return 'Введите имя не короче 2 символов.';
    }
    if (field.type === 'email' && (field.validity.typeMismatch || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value))) {
        return 'Введите корректный e-mail.';
    }
    if (field.type === 'tel') {
        const digits = value.replace(/\D/g, '');
        if (!/^\+?[0-9 ()-]+$/.test(value) || !/^[78]\d{10}$/.test(digits)) {
            return 'Введите 11 цифр, начиная с 7 или 8.';
        }
    }
    return field.validity.valid ? '' : 'Исправьте значение в этом поле.';
}

function setError(field, message) {
    const error = document.getElementById(`${field.id}-error`);
    if (!error) return;
    const hasError = Boolean(message);
    error.hidden = !hasError;
    error.textContent = message;
    const descriptions = new Set((field.getAttribute('aria-describedby') || '').split(/\s+/).filter(Boolean));
    if (hasError) descriptions.add(error.id);
    else descriptions.delete(error.id);
    if (descriptions.size) field.setAttribute('aria-describedby', [...descriptions].join(' '));
    else field.removeAttribute('aria-describedby');
    if (hasError) {
        field.setAttribute('aria-invalid', 'true');
    } else {
        field.removeAttribute('aria-invalid');
    }
}

function setupValidation(form, onValid) {
    const message = form.querySelector('.form-message');
    const fields = Array.from(form.querySelectorAll('input:not([type="hidden"]):enabled, select:enabled, textarea:enabled'));

    for (const field of fields) {
        field.addEventListener('input', () => {
            setError(field, errorText(field));
            message.hidden = true;
        });
    }

    form.addEventListener('reset', () => {
        fields.forEach((field) => setError(field, ''));
        message.hidden = true;
    });

    form.addEventListener('submit', (event) => {
        event.preventDefault();
        let firstInvalid = null;
        for (const field of fields) {
            const error = errorText(field);
            setError(field, error);
            if (error && !firstInvalid) firstInvalid = field;
        }
        if (firstInvalid) {
            message.textContent = 'Проверьте выделенные поля формы.';
            message.hidden = false;
            firstInvalid.focus();
            return;
        }
        if (onValid() !== false) form.reset();
    });
}

const dialog = document.getElementById('order-dialog');
const modalForm = document.getElementById('order-form');
const modalStatus = document.getElementById('success-message');
let modalTrigger = null;
let modalSubmitted = false;

if (dialog && modalForm) {
    const selectedProduct = document.getElementById('selected-product');
    document.querySelectorAll('[data-product]').forEach((button) => {
        button.addEventListener('click', () => {
            modalTrigger = button;
            modalSubmitted = false;
            modalForm.reset();
            if (selectedProduct) selectedProduct.value = button.dataset.product;
            document.getElementById('modal-product-title').textContent = button.dataset.product;
            if (modalStatus) modalStatus.hidden = true;
            dialog.showModal(); // Native dialog: focus trap and Escape key.
            modalForm.querySelector('input:not([type="hidden"])')?.focus();
        });
    });

    document.getElementById('close-order-dialog')?.addEventListener('click', () => {
        dialog.close();
    });

    dialog.addEventListener('close', () => {
        if (!modalSubmitted) modalTrigger?.focus();
    });

    setupValidation(modalForm, () => {
        modalSubmitted = true;
        dialog.close();
        if (modalStatus) {
            modalStatus.hidden = false;
            modalStatus.focus();
        }
    });
}

// Оформление всей корзины. Одиночная заявка остаётся отдельным сценарием.
function setupCartCheckout(form, status) {
    const summaryBlock = document.querySelector('#checkout-summary');
    const orderList = summaryBlock.querySelector('ul');
    const total = document.querySelector('#checkout-total');
    const empty = document.querySelector('#checkout-empty');
    const submit = form.querySelector('[type="submit"]');
    let completed = false;

    for (const name of ['product', 'topic']) {
        const field = form.elements.namedItem(name);
        field.disabled = true;
        field.closest('.order-form__field').hidden = true;
    }

    function renderCheckout(summary) {
        if (completed) return;
        form.hidden = summaryBlock.hidden = !summary.count;
        empty.hidden = Boolean(summary.count);
        submit.disabled = !summary.count;
        orderList.replaceChildren();
        for (const { product, quantity, amount } of summary.lines) {
            const row = document.createElement('li');
            row.textContent = `${product.title} × ${quantity} — ${formatPrice(amount / 100)}`;
            orderList.append(row);
        }
        total.textContent = `Итого ${formatPrice(summary.total / 100)}`;
        const promo = document.querySelector('#checkout-promo');
        promo.textContent = summary.promoDiscount
            ? `Скидка по промокоду ${cart.promo} — ${formatPrice(summary.promoDiscount / 100)}`
            : '';
    }

    document.querySelector('#order-page-title').textContent = 'Заявка на товары из корзины';
    document.addEventListener('cartchange', event => renderCheckout(event.detail));
    renderCheckout(getCartSummary());

    setupValidation(form, () => {
        const summary = getCartSummary();
        if (!summary.count || completed) return;
        completed = true;
        if (!clearCart()) {
            completed = false;
            return false;
        }
        form.hidden = summaryBlock.hidden = true;
        status.textContent = `Учебная заявка оформлена. Количество товаров — ${summary.count}. Сумма — ${formatPrice(summary.total / 100)} Данные не отправлялись на сервер.`;
        status.hidden = false;
        status.focus();
    });
}

const pageForm = document.getElementById('page-order-form');
if (pageForm) {
    const params = new URLSearchParams(location.search);
    const status = document.getElementById('page-success-message');
    if (params.get('cart') === '1') {
        setupCartCheckout(pageForm, status);
    } else {
        const productSelect = document.getElementById('page-order-product');
        for (const product of getAvailableProducts(products)) {
            const option = document.createElement('option');
            const price = calculateFinalPrice(product.price, product.discountPercent);
            option.value = String(product.id);
            option.textContent = `${product.title} — ${formatPrice(price)}`;
            option.selected = option.value === params.get('product');
            productSelect.append(option);
        }
        setupValidation(pageForm, () => {
            status.hidden = false;
            status.focus();
        });
        pageForm.addEventListener('input', () => { status.hidden = true; });
        pageForm.querySelector('[type="reset"]').addEventListener('click', () => { status.hidden = true; });
    }
}
