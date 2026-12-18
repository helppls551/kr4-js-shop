'use strict';

const productLinks = document.querySelector('.product-links');
const template = document.getElementById('product-template');
const categories = { kitchen: 'Кухня', home: 'Дом', electronics: 'Электроника' };

function createProductDetails(product) {
  const section = template.content.firstElementChild.cloneNode(true);
  section.id = `product-${product.id}`;
  const title = section.querySelector('h2');
  title.id = `${section.id}-title`;
  title.textContent = product.title;
  section.setAttribute('aria-labelledby', title.id);

  const price = calculateFinalPrice(product.price, product.discountPercent);
  setProductImage(section.querySelector('img'), product, '(max-width: 767px) 100vw, 50vw');
  section.querySelector('.product-detail__badge').textContent = categories[product.category];
  section.querySelector('.product-detail__description').textContent = `${product.description} ${product.details}`;
  section.querySelector('.product-detail__price').textContent = formatPrice(price);
  section.querySelector('.product-detail__availability').textContent = getProductStatus(product);

  const orderLink = section.querySelector('.button');
  if (product.isAvailable) {
    orderLink.classList.remove('button--primary');
    orderLink.before(createCartButton(product));
    orderLink.href = `order.html?product=${product.id}`;
  } else {
    orderLink.remove();
  }

  section.querySelector('caption').textContent = product.title;
  const body = section.querySelector('tbody');
  const specs = [
    ['Артикул', String(product.id).padStart(3, '0')],
    ['Категория', categories[product.category]],
    ['Рейтинг', `${product.rating.toLocaleString('ru-RU')} из 5`],
    ['Цена без скидки', formatPrice(product.price)],
    ['Скидка', `${product.discountPercent}%`],
    ['Итоговая цена', formatPrice(price)],
    ['Наличие', getProductStatus(product)]
  ];
  for (const [label, value] of specs) {
    const row = body.insertRow();
    const header = document.createElement('th');
    header.scope = 'row';
    header.textContent = label;
    row.append(header);
    row.insertCell().textContent = value;
  }
  return section;
}

// Якорные ссылки работают и при прямом переходе из каталога.
for (const product of products) {
  const link = document.createElement('a');
  link.href = `#product-${product.id}`;
  link.textContent = product.title;
  productLinks.append(link);
  template.before(createProductDetails(product));
}
