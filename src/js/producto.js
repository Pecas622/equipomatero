import { db } from "./firebase.js";

import {
    collection,
    getDocs
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const STORAGE_KEY = "matero_carrito";

const CATEGORIAS = {
    mates: "Mates",
    bombillas: "Bombillas",
    materas: "Materas",
    termos: "Termos",
    combos: "Combos"
};

const ficha = document.getElementById("ficha");
const id = new URLSearchParams(location.search).get("id");

let cantidad = 1;

// ================= CARRITO =================

function getCarrito() {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
}

function actualizarContador() {
    const count = document.getElementById("cart-count");
    if (count) {
        count.textContent = getCarrito().reduce(
            (acc, p) => acc + (p.cantidad || 1),
            0
        );
    }
}

function agregarAlCarrito(producto, unidades) {
    const carrito = getCarrito();
    const existe = carrito.find(p => p.id === producto.id);

    if (existe) {
        existe.cantidad += unidades;
    } else {
        carrito.push({
            id: producto.id,
            nombre: producto.nombre,
            precio: producto.precio,
            imagen: producto.img,
            cantidad: unidades
        });
    }

    localStorage.setItem(STORAGE_KEY, JSON.stringify(carrito));
    actualizarContador();
}

// ================= RENDER =================

function textoStock(stock) {
    if (stock === undefined || stock === null || stock === "") return "";
    const n = Number(stock);
    if (n <= 0) return `<p class="ficha-stock agotado">Sin stock por ahora · consultanos por WhatsApp</p>`;
    if (n <= 5) return `<p class="ficha-stock pocas">¡Quedan ${n} unidades!</p>`;
    return `<p class="ficha-stock">✓ En stock</p>`;
}

function renderFicha(p) {
    const categoria = CATEGORIAS[p.categoria] || p.categoria || "";
    const agotado = p.stock !== undefined && Number(p.stock) <= 0;

    document.title = `${p.nombre} · Equipo Matero`;

    ficha.innerHTML = `
        <p class="migas">
            <a href="./productos.html">Productos</a>
            ${categoria ? ` / <a href="./productos.html?categoria=${p.categoria}">${categoria}</a>` : ""}
            / ${p.nombre}
        </p>

        <div class="ficha-grid">

            <div class="ficha-img">
                <img src="${p.img}" alt="${p.nombre}">
            </div>

            <div class="ficha-info">

                ${categoria ? `<span class="chip">${categoria}</span>` : ""}

                <h1>${p.nombre}</h1>

                <div class="ficha-precio">${formatearPrecio(p.precio)}</div>

                ${p.descripcion ? `<p class="ficha-desc">${p.descripcion}</p>` : ""}

                ${textoStock(p.stock)}

                <div class="ficha-compra">

                    <div class="cantidad">
                        <button type="button" data-delta="-1" aria-label="Restar">−</button>
                        <span id="cantidad">1</span>
                        <button type="button" data-delta="1" aria-label="Sumar">+</button>
                    </div>

                    <button type="button" class="btn-agregar" id="btn-agregar" ${agotado ? "disabled" : ""}>
                        ${agotado ? "Sin stock" : "Agregar al carrito"}
                    </button>

                </div>

                <a class="btn-consultar" target="_blank" rel="noopener"
                   href="${linkWhatsApp(`Hola Equipo Matero! Quiero consultar por: ${p.nombre} (${formatearPrecio(p.precio)})`)}">
                    💬 Consultar por WhatsApp
                </a>

                <ul class="ficha-beneficios">
                    <li>🚚 Envíos a todo el país desde Mendoza</li>
                    <li>🧉 Producto artesanal, hecho a mano</li>
                    <li>💬 Te asesoramos para curarlo y cuidarlo</li>
                </ul>

            </div>

        </div>
    `;

    const max = p.stock !== undefined && p.stock !== "" ? Number(p.stock) : Infinity;

    ficha.querySelectorAll(".cantidad button").forEach(btn => {
        btn.addEventListener("click", () => {
            cantidad = Math.min(Math.max(1, cantidad + Number(btn.dataset.delta)), Math.max(1, max));
            document.getElementById("cantidad").textContent = cantidad;
        });
    });

    const btnAgregar = document.getElementById("btn-agregar");

    let agregado = false;

    btnAgregar.addEventListener("click", () => {
        if (agregado) {
            location.href = "./carrito.html";
            return;
        }
        agregarAlCarrito(p, cantidad);
        agregado = true;
        btnAgregar.textContent = "¡Agregado! Ver carrito →";
    });
}

function renderRelacionados(productos, actual) {
    const otros = productos
        .filter(p => p.id !== actual.id)
        .sort((a, b) => (b.categoria === actual.categoria) - (a.categoria === actual.categoria))
        .slice(0, 3);

    if (!otros.length) return;

    document.getElementById("relacionados-grid").innerHTML = otros.map(p => `
        <div class="producto-card">
            <a class="producto-link" href="./producto.html?id=${p.id}">
                <img src="${p.img}" alt="${p.nombre}">
                <h3>${p.nombre}</h3>
                <p class="precio">${formatearPrecio(p.precio)}</p>
            </a>
            <button type="button" onclick="location.href='./producto.html?id=${p.id}'">Ver producto</button>
        </div>
    `).join("");

    document.getElementById("relacionados").hidden = false;
}

function noEncontrado() {
    ficha.innerHTML = `
        <p class="ficha-cargando">
            No encontramos este producto.<br><br>
            <a class="btn-outline" href="./productos.html">Ver el catálogo</a>
        </p>
    `;
}

// ================= INIT =================

async function iniciar() {
    actualizarContador();

    if (!id) return noEncontrado();

    try {
        const snap = await getDocs(collection(db, "mates"));
        const productos = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        const producto = productos.find(p => p.id === id);

        if (!producto) return noEncontrado();

        renderFicha(producto);
        renderRelacionados(productos, producto);
    } catch (error) {
        console.error("Error cargando producto:", error);
        noEncontrado();
    }
}

iniciar();

// ================= HAMBURGUESA NAV =================

const navToggle = document.getElementById("navToggle");
const navLinks = document.getElementById("navLinks");

if (navToggle && navLinks) {
    navToggle.addEventListener("click", () => {
        navToggle.classList.toggle("open");
        navLinks.classList.toggle("open");
    });
}
