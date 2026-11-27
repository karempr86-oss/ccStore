import { api, emptyState, productCard, renderSkeletons } from "./api.js";

const grid = document.querySelector("#products-grid");
const search = document.querySelector("#search");
const filters = document.querySelector(".filters");
let products = [];
let selectedCategory = "all";

function render() {
  const query = search.value.trim().toLocaleLowerCase("ar");
  const filtered = products.filter((product) =>
    (selectedCategory === "all" || product.category === selectedCategory) &&
    `${product.name} ${product.category} ${product.description || ""}`.toLocaleLowerCase("ar").includes(query));
  if (!filtered.length) {
    grid.replaceChildren(emptyState("لا توجد منتجات تطابق بحثك."));
    return;
  }
  grid.replaceChildren(...filtered.map(productCard));
}

function activate(button) {
  selectedCategory = button.dataset.filter;
  filters.querySelectorAll(".filter").forEach((item) => {
    const active = item === button;
    item.classList.toggle("active", active);
    item.setAttribute("aria-pressed", String(active));
  });
  render();
}

filters.addEventListener("click", (event) => {
  const button = event.target.closest(".filter[data-filter]");
  if (button) activate(button);
});
search.addEventListener("input", render);

renderSkeletons(grid, 8);
try {
  products = await api("/products");
  const knownCategories = new Set([...filters.querySelectorAll(".filter")].map((button) => button.dataset.filter));
  [...new Set(products.map((product) => product.category))]
    .filter((category) => !knownCategories.has(category))
    .sort()
    .forEach((category) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "filter";
      button.dataset.filter = category;
      button.textContent = category;
      button.setAttribute("aria-pressed", "false");
      filters.append(button);
    });

  const requestedCategory = new URLSearchParams(location.search).get("category");
  const requestedButton = [...filters.querySelectorAll(".filter")].find((button) => button.dataset.filter === requestedCategory);
  if (requestedButton) activate(requestedButton);
  else render();
} catch (error) {
  grid.replaceChildren(emptyState(error.message, "إعادة المحاولة", "/products.html"));
}
