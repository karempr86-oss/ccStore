
const menuBtn = document.getElementById("menuBtn");
const nav = document.getElementById("nav");

const cartBtn = document.getElementById("cartBtn");
const cartDrawer = document.getElementById("cartDrawer");
const cartBackdrop = document.getElementById("cartBackdrop");
const closeCart = document.getElementById("closeCart");

const cartItems = document.getElementById("cartItems");
const cartCount = document.getElementById("cartCount");
const cartTotal = document.getElementById("cartTotal");

const search = document.getElementById("search");
const products = [...document.querySelectorAll(".product-card")];
const filters = document.querySelectorAll(".filter");

let cart = [];

const productData = {
    1: { name: "PlayStation 5 Slim", price: 25999 },
    2: { name: "PlayStation 5 Pro", price: 38999 },
    3: { name: "Gaming PC RTX", price: 55000 },
    4: { name: "Wireless Controller", price: 3500 },
    5: { name: "RGB Gaming Keyboard", price: 2200 },
    6: { name: "Gaming Headset", price: 1800 }
};

// Mobile Menu
menuBtn.addEventListener("click", () => {
    nav.classList.toggle("show");
    menuBtn.textContent = nav.classList.contains("show") ? "✕" : "☰";
});

// Open Cart
function openCart() {
    cartDrawer.classList.add("show");
    cartBackdrop.classList.add("show");
}

function hideCart() {
    cartDrawer.classList.remove("show");
    cartBackdrop.classList.remove("show");
}

cartBtn.addEventListener("click", openCart);
closeCart.addEventListener("click", hideCart);
cartBackdrop.addEventListener("click", hideCart);

// Add Product
function addToCart(id) {
    const product = productData[id];
    if (!product) return;

    const existing = cart.find(item => item.id === id);

    if (existing) {
        existing.quantity++;
    } else {
        cart.push({
            id,
            ...product,
            quantity: 1
        });
    }

    renderCart();
}

// Add Buttons
document.querySelectorAll("[data-id]").forEach(button => {
    button.addEventListener("click", () => {
        addToCart(Number(button.dataset.id));
        openCart();
    });
});

// Render Cart
function renderCart() {
    cartItems.innerHTML = "";

    let total = 0;
    let count = 0;

    cart.forEach(item => {
        total += item.price * item.quantity;
        count += item.quantity;

        const element = document.createElement("div");
        element.className = "cart-item";

        const details = document.createElement("div");
        const name = document.createElement("h4");
        const price = document.createElement("p");
        const quantity = document.createElement("p");
        const remove = document.createElement("button");

        name.textContent = item.name;
        price.textContent = `EGP ${item.price.toLocaleString("en-US")}`;
        quantity.textContent = `Quantity: ${item.quantity}`;
        remove.textContent = "Remove";
        remove.className = "remove-btn";

        remove.addEventListener("click", () => {
            cart = cart.filter(product => product.id !== item.id);
            renderCart();
        });

        details.append(name, price, quantity);
        element.append(details, remove);
        cartItems.appendChild(element);
    });

    if (cart.length === 0) {
        cartItems.textContent = "Your cart is empty.";
    }

    cartCount.textContent = count;
    cartTotal.textContent = `EGP ${total.toLocaleString("en-US")}`;
}

// Filters
let currentFilter = "all";

function applyFilters() {
    const query = search.value.trim().toLowerCase();
    let visibleCount = 0;

    products.forEach(product => {
        const category = product.dataset.category;
        const name = product.dataset.name.toLowerCase();

        const matchesCategory =
            currentFilter === "all" || category === currentFilter;

        const matchesSearch = name.includes(query);

        const visible = matchesCategory && matchesSearch;

        product.style.display = visible ? "" : "none";

        if (visible) visibleCount++;
    });

    document.getElementById("emptyMessage").hidden = visibleCount !== 0;
}

function setFilter(filter) {
    currentFilter = filter;

    filters.forEach(button => {
        button.classList.toggle(
            "active",
            button.dataset.filter === filter
        );
    });

    applyFilters();
}

filters.forEach(button => {
    button.addEventListener("click", () => {
        setFilter(button.dataset.filter);
    });
});

search.addEventListener("input", applyFilters);

// Category and Navbar links
document.querySelectorAll(
    'a[href="#playstation"], a[href="#pc"], a[href="#accessories"]'
).forEach(link => {
    link.addEventListener("click", event => {
        event.preventDefault();

        const category = link.getAttribute("href").replace("#", "");
        setFilter(category);

        document.getElementById("products").scrollIntoView({
            behavior: "smooth"
        });

        nav.classList.remove("show");
        menuBtn.textContent = "☰";
    });
});

// Demo Checkout
document.getElementById("checkoutBtn").addEventListener("click", () => {
    if (cart.length === 0) {
        alert("Your cart is empty!");
        return;
    }

    alert("Demo store: Connect a backend to complete your order.");
});

// Initial render
renderCart();
