const STORAGE_KEY = "matero_carrito";

let carrito =
    JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];

/* CONTADOR */

function updateCartCount() {

    const total = carrito.reduce(
        (acc, item) => acc + (item.cantidad || 1),
        0
    );

    const cartCount =
        document.getElementById("cart-count");

    if (cartCount) {

        cartCount.textContent = total;

    }

}

updateCartCount();

/* AGREGAR */

function agregarAlCarrito(producto) {

    const existe = carrito.find(
        item => item.id === producto.id
    );

    if (existe) {

        existe.cantidad++;

    } else {

        carrito.push(producto);

    }

    guardarCarrito();

    mostrarToast(
        `${producto.nombre} agregado`
    );

}

/* GUARDAR */

function guardarCarrito() {

    localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(carrito)
    );

    updateCartCount();

}

/* TOAST */

function mostrarToast(texto) {

    const toast =
        document.createElement("div");

    toast.className = "toast";

    toast.textContent = texto;

    document.body.appendChild(toast);

    setTimeout(() => {

        toast.classList.add("show");

    }, 100);

    setTimeout(() => {

        toast.classList.remove("show");

        setTimeout(() => {

            toast.remove();

        }, 300);

    }, 2200);

}