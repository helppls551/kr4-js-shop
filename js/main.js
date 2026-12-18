'use strict';

// №15. Цена со скидкой и краткое описание товара.
function formatPrice(price) {
  const digits = Number.isInteger(price) ? 0 : 2;
  const amount = price.toLocaleString('ru-RU', {
    minimumFractionDigits: digits,
    maximumFractionDigits: 2
  });
  return `${amount} руб.`;
}

function calculateDiscount(price, discountPercent = 0) {
  return price * discountPercent / 100;
}

function calculateFinalPrice(price, discountPercent) {
  const discountValue = calculateDiscount(price, discountPercent);
  return price - discountValue;
}

function getProductStatus(product) {
  if (product.isAvailable) {
    return 'В наличии';
  }

  return 'Нет в наличии';
}

function createProductSummary(product) {
  const finalPrice = calculateFinalPrice(product.price, product.discountPercent);
  const status = getProductStatus(product);

  return `${product.title}: ${formatPrice(finalPrice)} Статус: ${status}.`;
}

// №16. Обработка массива товаров.
function getProductTitles(products) {
  return products.map((product) => product.title);
}

function getAvailableProducts(products) {
  return products.filter((product) => product.isAvailable);
}

function searchProducts(products, query) {
  const normalizedQuery = query.trim().toLowerCase();

  if (normalizedQuery === '') {
    return products;
  }

  return products.filter((product) => {
    return product.title.toLowerCase().includes(normalizedQuery);
  });
}

function filterProductsByCategory(products, category) {
  if (category === 'all') {
    return products;
  }

  return products.filter((product) => {
    return product.category === category;
  });
}

function sortProductsByPrice(products, direction = 'asc') {
  const sign = direction === 'desc' ? -1 : 1;
  return [...products].sort((a, b) => {
    const priceA = calculateFinalPrice(a.price, a.discountPercent);
    const priceB = calculateFinalPrice(b.price, b.discountPercent);
    return sign * (priceA - priceB);
  });
}

function findProductById(products, id) {
  return products.find((product) => product.id === id);
}

function calculateTotalPrice(products) {
  return products.reduce((sum, product) => {
    return sum + product.price;
  }, 0);
}

function countAvailableProducts(products) {
  return products.filter((product) => product.isAvailable).length;
}

function calculateAveragePrice(products) {
  if (products.length === 0) {
    return 0;
  }

  const totalPrice = calculateTotalPrice(products);
  return Math.round(totalPrice / products.length);
}

function sortProducts(products, sortType) {
  if (sortType === 'price-asc') return sortProductsByPrice(products, 'asc');
  if (sortType === 'price-desc') return sortProductsByPrice(products, 'desc');
  if (sortType === 'title-asc') {
    return [...products].sort((a, b) => a.title.localeCompare(b.title, 'ru'));
  }
  return [...products];
}

function getPreparedProducts(products, state) {
  const matches = searchProducts(products, state.query);
  const filtered = filterProductsByCategory(matches, state.category);
  return sortProducts(filtered, state.sort);
}

// На главной странице показываем результаты двух практик.
const messageElement = document.querySelector('.js-message');
const productOutputElement = document.querySelector('.product-output');

if (messageElement && productOutputElement) {
  const sample = products.find((item) => item.isAvailable && item.discountPercent > 0) || products[0];
  const summary = sample ? createProductSummary(sample) : 'Каталог пуст.';
  messageElement.textContent = summary;
  productOutputElement.textContent = [
    `Всего товаров: ${products.length}`,
    `Товаров в наличии: ${countAvailableProducts(products)}`,
    `Средняя цена без скидок: ${formatPrice(calculateAveragePrice(products))}`,
    `Общая стоимость без скидок: ${formatPrice(calculateTotalPrice(products))}`,
    `Результатов поиска «ко»: ${searchProducts(products, 'ко').length}`
  ].join('\n');

  console.log(summary);
  console.table(products);
  console.log(productOutputElement.textContent);
  console.table(getPreparedProducts(products, {
    query: 'ко', category: 'kitchen', sort: 'price-asc'
  }));
}

function setProductImage(image, product, sizes) {
  image.alt = product.title;
  if (product.thumbnail) {
    image.sizes = sizes;
    image.srcset = `${product.thumbnail} 480w, ${product.image} 800w`;
  }
  image.src = product.image;
}
