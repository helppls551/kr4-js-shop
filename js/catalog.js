'use strict';

const productsContainer = document.querySelector('[data-products-container]');
const searchInput = document.querySelector('#catalog-search');
const categoryFilter = document.querySelector('#category-filter');
const sortSelect = document.querySelector('#sort-select');
const catalogCount = document.querySelector('.catalog-count');
const catalogEmpty = document.querySelector('.catalog-empty');

const catalogState = {
  query: searchInput?.value || '',
  category: categoryFilter?.value || 'all',
  sort: sortSelect?.value || 'default'
};

function createProductCard(product) {
  const card = document.createElement('article');
  card.classList.add('product-card');

  const image = document.createElement('img');
  image.classList.add('product-card__image');
  setProductImage(image, product, '(max-width: 639px) 100vw, (max-width: 1023px) 50vw, 33vw');

  const title = document.createElement('h3');
  title.classList.add('product-card__title');
  title.textContent = product.title;

  const description = document.createElement('p');
  description.classList.add('product-card__description');
  description.textContent = product.description;

  const price = document.createElement('p');
  price.classList.add('product-card__price');
  const finalPrice = calculateFinalPrice(product.price, product.discountPercent);
  price.textContent = formatPrice(finalPrice);
  if (product.discountPercent) {
    const original = document.createElement('s');
    original.textContent = formatPrice(product.price);
    price.append(' ', original);
  }

  const status = document.createElement('p');
  status.classList.add('product-card__status');
  status.textContent = getProductStatus(product);

  card.append(image, title, description, price, status);

  if (product.detailsUrl) {
    const details = document.createElement('a');
    details.href = product.detailsUrl;
    details.textContent = 'Подробнее';
    card.append(details);
  }

  const button = document.createElement('button');
  button.classList.add('button', 'product-card__button');
  button.type = 'button';
  button.textContent = product.isAvailable ? 'Заказать' : 'Недоступно';
  button.dataset.productId = String(product.id);
  button.disabled = !product.isAvailable;
  const actions = document.createElement('div');
  actions.className = 'card-actions';
  if (product.isAvailable) actions.append(createCartButton(product));
  actions.append(button);
  card.append(actions);
  return card;
}

function renderProducts(productsToRender) {
  productsContainer.textContent = '';

  if (catalogCount) {
    catalogCount.textContent = `Найдено товаров: ${productsToRender.length}`;
  }

  if (catalogEmpty) {
    catalogEmpty.hidden = productsToRender.length > 0;
  }

  productsToRender.forEach((product) => {
    const card = createProductCard(product);
    productsContainer.append(card);
  });
}

function updateCatalog() {
  const preparedProducts = getPreparedProducts(products, catalogState);
  renderProducts(preparedProducts);
}

if (productsContainer) {
  searchInput?.addEventListener('input', () => {
    catalogState.query = searchInput.value;
    updateCatalog();
  });

  categoryFilter?.addEventListener('change', () => {
    catalogState.category = categoryFilter.value;
    updateCatalog();
  });

  sortSelect?.addEventListener('change', () => {
    catalogState.sort = sortSelect.value;
    updateCatalog();
  });

  // При повторном выводе карточек обработчик остаётся на контейнере.
  productsContainer.addEventListener('click', (event) => {
    const button = event.target.closest('button[data-product-id]');
    if (!button) return;
    const product = findProductById(products, Number(button.dataset.productId));
    if (product?.isAvailable) {
      window.location.href = `order.html?product=${product.id}`;
    }
  });

  updateCatalog();
}

// На главной те же карточки открывают форму в диалоговом окне.
const popularGrid = document.querySelector('#popular .products-grid');
if (popularGrid) {
  for (const id of [1, 4, 5]) {
    const product = findProductById(products, id);
    if (!product) continue;
    const card = createProductCard(product);
    card.classList.add('product-card--featured');
    card.querySelector('.product-card__button').dataset.product = product.title;
    popularGrid.append(card);
  }
}
