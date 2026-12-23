import fs from 'node:fs';
import { parseCategory, parseProduct } from '../server/scraper';
import { updateCategorySummary, updateProductSummary, writeCachedPage } from '../server/catalog';

const source = 'C:/Users/DENİZ/AppData/Roaming/le-chat-desktop/code-attachments/57126f48-296a-48a7-8f17-249a28fb443e/orfoteknik-capture';
const productSlug = 'kodak-fun-saver-flasli-39-poz-tek-kullanimlik-fotograf-makinesi';
const categorySlug = 'fotograf-makineleri';
const product = parseProduct(productSlug, fs.readFileSync(`${source}/product-sample.html`, 'utf8'));
const category = parseCategory(categorySlug, 1, fs.readFileSync(`${source}/category-sample.html`, 'utf8'));
writeCachedPage('product', productSlug, 1, product);
writeCachedPage('category', categorySlug, 1, category);
updateProductSummary(productSlug, product);
updateCategorySummary(categorySlug, category.title);
console.log(JSON.stringify({
  product: { title: product.title, price: product.price, images: product.images.length, description: product.description.length },
  category: { title: category.title, products: category.products.length },
}, null, 2));
