import { api, emptyState, productCard, renderSkeletons } from "./api.js";

const grid = document.querySelector("#productGrid");
const search = document.querySelector("#search");
const filterButtons = [...document.querySelectorAll(".filter[data-filter]")];
const categoryCards = document.querySelectorAll(".category-card[data-category]");
const count = document.querySelector("#productCount");
let products = [];
let selectedCategory = "all";

function selectCategory(category) {
  selectedCategory = category;
  filterButtons.forEach((button) => {
    const active = button.dataset.filter === category;
    button.classList.toggle("active", active);
    button.setAttribute("aria-pressed", String(active));
  });
  render();
}

function render() {
  const query = search.value.trim().toLocaleLowerCase("ar");
  const filtered = products.filter((product) =>
    (selectedCategory === "all" || product.category === selectedCategory) &&
    `${product.name} ${product.category} ${product.description || ""}`.toLocaleLowerCase("ar").includes(query));
  if (!filtered.length) {
    grid.replaceChildren(emptyState("لا توجد منتجات متاحة في هذا القسم حاليًا."));
    return;
  }
  grid.replaceChildren(...filtered.map(productCard));
}

filterButtons.forEach((button) => button.addEventListener("click", () => selectCategory(button.dataset.filter)));
categoryCards.forEach((card) => card.addEventListener("click", () => {
  selectCategory(card.dataset.category);
}));
search.addEventListener("input", render);

renderSkeletons(grid, 6);
try {
  products = await api("/products");
  count.textContent = String(products.length);
  render();
} catch (error) {
  count.textContent = "0";
  grid.replaceChildren(emptyState(error.message, "إعادة المحاولة", "/"));
}
