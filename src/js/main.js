import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";

import {
    getFirestore,
    collection,
    addDoc,
    getDocs
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

/* FIREBASE */

const firebaseConfig = {
    apiKey: "TU_API_KEY",
    authDomain: "voz-arg-2c418.firebaseapp.com",
    projectId: "voz-arg-2c418",
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

/* HAMBURGUESA - MENÚ MÓVIL */

const navToggle = document.getElementById("navToggle");
const navLinks = document.querySelector(".nav-links");

if (navToggle && navLinks) {
    navToggle.addEventListener("click", () => {
        navToggle.classList.toggle("open");
        navLinks.classList.toggle("open");
    });

    // Cerrar menú al hacer click en un enlace
    navLinks.querySelectorAll("a").forEach(link => {
        link.addEventListener("click", () => {
            navToggle.classList.remove("open");
            navLinks.classList.remove("open");
        });
    });
}

/* CARRITO */

const STORAGE_KEY = "matero_carrito";

let carrito = JSON.parse(
    localStorage.getItem(STORAGE_KEY)
) || [];

/* ACTUALIZAR CONTADOR */

function actualizarCart() {

    const count = document.getElementById("cart-count");

    if (count) {
        count.textContent = carrito.length;
    }

}

actualizarCart();

/* CARGAR DESTACADOS */

async function cargarDestacados() {

    try {

        const snap = await getDocs(
            collection(db, "mates")
        );

        let productos = [];

        snap.forEach(doc => {
            productos.push({
                id: doc.id,
                ...doc.data()
            });
        });

        // ⭐ ORDEN: destacados primero
        productos.sort((a, b) => {
            return (b.destacado === true) - (a.destacado === true);
        });

        renderDestacados(productos.slice(0, 3));

    } catch (error) {

        console.error(
            "Error cargando destacados:",
            error
        );
    }
}

function renderDestacados(productos) {

    const grid = document.querySelector(
        ".destacados .productos-grid"
    );

    if (!grid) return;

    grid.innerHTML = productos.map(p => `

        <div class="producto-card">

            <img 
                src="${p.img}" 
                alt="${p.nombre}"
            >

            <div class="producto-info">

                ${
                    p.destacado 
                        ? `<span class="tag">⭐ DESTACADO</span>` 
                        : ""
                }

                <h3>${p.nombre}</h3>

                <p>
                    ${p.descripcion || p.categoria}
                </p>

                <div class="bottom">

                    <strong>
                        $${Number(p.precio).toLocaleString()}
                    </strong>

                    <button>
                        Agregar
                    </button>

                </div>

            </div>

        </div>

    `).join("");
}

// Cargar destacados al iniciar la página
if (document.querySelector(".destacados")) {
    cargarDestacados();
}

/* AGREGAR PRODUCTO */

const botones = document.querySelectorAll(".btn-add");

botones.forEach((boton) => {

    boton.addEventListener("click", () => {

        const card = boton.closest(".producto-card");

        const producto = {
            nombre: card.dataset.nombre,
            precio: Number(card.dataset.precio),
            imagen: card.dataset.imagen,
            categoria: card.dataset.categoria,
            cantidad: 1
        };

        const existe = carrito.find(
            p => p.nombre === producto.nombre
        );

        if (existe) {

            existe.cantidad++;

        } else {

            carrito.push(producto);

        }

        localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify(carrito)
        );

        actualizarCart();

        mostrarToast("Producto agregado");
    });

});

/* GUARDAR PEDIDO */

async function finalizarCompra() {

    const nombre = document
        .getElementById("f-nombre")
        ?.value
        .trim();

    const whatsapp = document
        .getElementById("f-whatsapp")
        ?.value
        .trim();

    if (!nombre || !whatsapp) {

        mostrarToast(
            "Completa todos los campos",
            true
        );

        return;
    }

    if (carrito.length === 0) {

        mostrarToast(
            "Tu carrito está vacío",
            true
        );

        return;
    }

    const total = carrito.reduce(
        (acc, item) =>
            acc + item.precio * item.cantidad,
        0
    );

    const pedido = {
        cliente: nombre,
        whatsapp,
        productos: carrito,
        total,
        estado: "pendiente",
        fecha: new Date()
    };

    try {

        await addDoc(
            collection(db, "pedidos"),
            pedido
        );

        mostrarToast(
            "Pedido enviado correctamente"
        );

        generarComprobante(pedido);

        carrito = [];

        localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify(carrito)
        );

        actualizarCart();

    } catch (error) {

        console.error(error);

        mostrarToast(
            "Error al guardar pedido",
            true
        );

    }

}

/* COMPROBANTE */

function generarComprobante(pedido) {

    const win = window.open("", "_blank");

    const productosHTML = pedido.productos.map(
        (p) => `
            <div style="margin-bottom:12px;">
                <strong>${p.nombre}</strong><br>
                Cantidad: ${p.cantidad}<br>
                Precio: $${p.precio}
            </div>
        `
    ).join("");

    win.document.write(`

        <html>

        <head>

            <title>Pedido · Equipo Matero</title>

            <style>

                body{
                    font-family:Inter,sans-serif;
                    background:#f6f1ea;
                    padding:40px;
                    color:#1f1f1f;
                }

                .box{
                    max-width:700px;
                    margin:auto;
                    background:white;
                    padding:40px;
                    border-radius:24px;
                    box-shadow:0 10px 30px rgba(0,0,0,.08);
                }

                h1{
                    margin-bottom:24px;
                }

            </style>

        </head>

        <body>

            <div class="box">

                <h1>🧉 Equipo Matero</h1>

                <p>
                    <strong>Cliente:</strong>
                    ${pedido.cliente}
                </p>

                <p>
                    <strong>WhatsApp:</strong>
                    ${pedido.whatsapp}
                </p>

                <hr><br>

                ${productosHTML}

                <hr><br>

                <h2>
                    Total: $${pedido.total}
                </h2>

                <p>
                    Pedido generado correctamente ✔
                </p>

            </div>

        </body>

        </html>

    `);

    win.document.close();

}

/* HISTORIAL */

async function abrirHistorial() {

    const lista = document.getElementById(
        "historial-lista"
    );

    try {

        const snap = await getDocs(
            collection(db, "pedidos")
        );

        if (snap.empty) {

            lista.innerHTML = `
                <p class="no-pedidos">
                    No hay pedidos aún.
                </p>
            `;

        } else {

            lista.innerHTML = "";

            snap.forEach(doc => {

                const pedido = doc.data();

                lista.innerHTML += `

                    <div class="historial-item">

                        <div>

                            <strong>
                                ${pedido.cliente}
                            </strong>

                            <br>

                            ${pedido.productos.length}
                            productos

                        </div>

                        <div>

                            <strong>
                                $${pedido.total}
                            </strong>

                        </div>

                    </div>

                `;

            });

        }

        document
            .getElementById("modal-historial")
            ?.classList.add("open");

    } catch (error) {

        console.error(error);

        mostrarToast(
            "Error cargando historial",
            true
        );

    }

}

/* CERRAR MODAL */

function cerrarHistorial() {

    document
        .getElementById("modal-historial")
        ?.classList.remove("open");

}

/* TOAST */

function mostrarToast(
    msg,
    error = false
) {

    const toast =
        document.getElementById("toast");

    const toastMsg =
        document.getElementById("toast-msg");

    if (!toast || !toastMsg) return;

    toastMsg.textContent = msg;

    toast.style.borderColor =
        error
            ? "#d14b4b"
            : "#6f4e37";

    toast.classList.add("show");

    setTimeout(() => {

        toast.classList.remove("show");

    }, 3000);

}

/* GLOBAL */

window.finalizarCompra = finalizarCompra;
window.abrirHistorial = abrirHistorial;
window.cerrarHistorial = cerrarHistorial;