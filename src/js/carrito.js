// ================= CARRITO GLOBAL =================
const STORAGE_KEY = "matero_carrito";

function getCarrito() {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
}

function saveCarrito(data) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    renderCart();
}

function updateCartCount() {

    const c = getCarrito();

    const totalItems = c.reduce(
        (acc, p) => acc + (p.cantidad || 1),
        0
    );

    const count = document.getElementById("cart-count");

    if (count) count.textContent = totalItems;
}

// ================= RENDER =================

function renderCart() {

    const carrito = getCarrito();

    const contenedor = document.querySelector(".cart-items");

    const summary = document.querySelector(".cart-summary");

    // CARRITO VACÍO

    if (!carrito.length) {

        contenedor.innerHTML = `
            <p style="color:white;">
                Tu carrito está vacío
            </p>
        `;

        summary.innerHTML = `
            <div class="summary-label">
                RESUMEN
            </div>

            <h2>$0</h2>

            <div class="summary-row total">
                <span>Total</span>
                <span>$0</span>
            </div>
        `;

        updateCartCount();

        return;
    }

    // ITEMS

    contenedor.innerHTML = carrito.map(p => `

        <div class="cart-item">

            <img src="${p.imagen}" alt="${p.nombre}">

            <div class="item-info">

                <span class="item-tag">
                    PREMIUM
                </span>

                <h3>
                    ${p.nombre}
                </h3>

                <p class="item-desc">
                    Producto artesanal premium.
                </p>

                <div class="item-bottom">

                    <div class="quantity">

                        <button 
                            class="btn-qty"
                            data-id="${p.id}"
                            data-delta="-1"
                        >
                            -
                        </button>

                        <span>
                            ${p.cantidad}
                        </span>

                        <button 
                            class="btn-qty"
                            data-id="${p.id}"
                            data-delta="1"
                        >
                            +
                        </button>

                    </div>

                    <div class="item-price">

                        <strong>
                            $${Number(p.precio).toLocaleString()}
                        </strong>

                        <small>
                            En stock
                        </small>

                    </div>

                </div>

            </div>

            <button 
                class="delete-btn"
                data-id="${p.id}"
            >
                Eliminar
            </button>

        </div>

    `).join("");

    // TOTAL

    const subtotal = carrito.reduce(
        (acc, p) => acc + (Number(p.precio) * p.cantidad),
        0
    );

    summary.innerHTML = `

        <div class="summary-label">
            RESUMEN
        </div>

        <h2>
            $${subtotal.toLocaleString()}
        </h2>

        <div class="summary-row">
            <span>Subtotal</span>
            <span>$${subtotal.toLocaleString()}</span>
        </div>

        <div class="summary-row">
            <span>Envío</span>
            <span>Gratis</span>
        </div>

        <div class="summary-row total">
            <span>Total</span>
            <span>$${subtotal.toLocaleString()}</span>
        </div>

        <button class="btn-checkout" onclick="finalizarCompra()">
            Finalizar compra
        </button>

        <a href="#" class="btn-whatsapp" onclick="enviarWhatsApp()">
            WhatsApp
        </a>

        <div class="shipping">

            🚚 Envíos a todo el país <br>
            🔒 Compra segura y atención personalizada

        </div>

    `;

    updateCartCount();
}

// ================= EVENTOS =================

document.addEventListener("click", (e) => {

    // ELIMINAR

    const deleteBtn = e.target.closest(".delete-btn");

    if (deleteBtn) {

        const id = deleteBtn.dataset.id;

        eliminarProducto(id);
    }

    // CANTIDAD

    const qtyBtn = e.target.closest(".btn-qty");

    if (qtyBtn) {

        const id = qtyBtn.dataset.id;

        const delta = parseInt(qtyBtn.dataset.delta);

        cambiarCantidad(id, delta);
    }

});

// ================= FUNCIONES =================

function eliminarProducto(id) {

    let carrito = getCarrito();

    carrito = carrito.filter(
        p => String(p.id) !== String(id)
    );

    saveCarrito(carrito);
}

function cambiarCantidad(id, delta) {

    let carrito = getCarrito();

    const item = carrito.find(
        p => String(p.id) === String(id)
    );

    if (!item) return;

    item.cantidad += delta;

    if (item.cantidad <= 0) {

        carrito = carrito.filter(
            p => String(p.id) !== String(id)
        );
    }

    saveCarrito(carrito);
}

// ================= CHECKOUT =================

window.finalizarCompra = () => {

    alert("Compra finalizada");

    localStorage.removeItem(STORAGE_KEY);

    renderCart();
};

// ================= WHATSAPP =================

window.enviarWhatsApp = () => {

    const carrito = getCarrito();

    if (!carrito.length) return;

    const total = carrito.reduce(
        (acc, p) => acc + (p.precio * p.cantidad),
        0
    );

    const mensaje = encodeURIComponent(

        "🧉 Pedido Equipo Matero\n\n" +

        carrito.map(p =>

            `• ${p.nombre} x${p.cantidad} - $${p.precio}`

        ).join("\n")

        +

        `\n\nTOTAL: $${total.toLocaleString()}`
    );

    window.open(
        `https://wa.me/${window.EQUIPO_MATERO?.whatsapp}?text=${mensaje}`,
        "_blank"
    );
};

// ================= INIT =================

renderCart();
updateCartCount();