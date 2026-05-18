import { db, auth } from "./firebase.js";

import {
  collection,
  addDoc,
  getDocs,
  deleteDoc,
  doc,
  getDoc,
  updateDoc
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

import {
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

let productosCache = [];

// ================= LOGIN =================

async function login() {
  const email = document.getElementById("email").value;
  const pass  = document.getElementById("pass").value;

  if (!email || !pass) {
    Swal.fire({ title: "Campos incompletos", text: "Completá el correo y la contraseña.", icon: "warning", confirmButtonText: "Ok" });
    return;
  }

  try {
    await signInWithEmailAndPassword(auth, email, pass);
    Swal.fire({ title: "¡Bienvenido!", icon: "success", timer: 1400, showConfirmButton: false });
  } catch {
    Swal.fire({ title: "Error", text: "Credenciales incorrectas.", icon: "error", confirmButtonText: "Intentar de nuevo" });
  }
}

// ================= LOGOUT =================

async function logout() {
  await signOut(auth);
}

// ================= AUTH STATE =================

onAuthStateChanged(auth, (user) => {
  const loginBox = document.getElementById("login-box");
  const panel    = document.getElementById("admin-panel");
  if (!loginBox || !panel) return;

  if (user) {
    loginBox.style.display = "none";
    panel.style.display    = "flex";
    cargarProductos();
  } else {
    loginBox.style.display = "flex";
    panel.style.display    = "none";
  }
});

// ================= IMAGEN → BASE64 =================

function leerImagenBase64(file) {
  return new Promise((resolve, reject) => {
    if (!file) { resolve(null); return; }
    const reader = new FileReader();
    reader.onload  = () => resolve(reader.result);
    reader.onerror = () => reject(new Error("No se pudo leer la imagen"));
    reader.readAsDataURL(file);
  });
}

// ================= AGREGAR PRODUCTO =================

async function agregarProducto() {
  const nombre    = document.getElementById("prod-nombre").value.trim();
  const precio    = document.getElementById("prod-precio").value;
  const stock     = document.getElementById("prod-stock").value;
  const categoria = document.getElementById("prod-categoria").value;
  const fileInput = document.getElementById("prod-img");
  const file      = fileInput.files[0] || null;

  if (!nombre || !precio) {
    Swal.fire({ title: "Campos incompletos", text: "El nombre y el precio son obligatorios.", icon: "warning", confirmButtonText: "Ok" });
    return;
  }

  let imgData = null;
  if (file) {
    try {
      imgData = await leerImagenBase64(file);
    } catch {
      Swal.fire({ title: "Error", text: "No se pudo procesar la imagen.", icon: "error" });
      return;
    }
  }

  await addDoc(collection(db, "mates"), {
    nombre,
    precio:    Number(precio),
    stock:     Number(stock) || 0,
    categoria,
    img:       imgData || ""
  });

  limpiarInputs();
  Swal.fire({ title: "Producto agregado", icon: "success", timer: 1200, showConfirmButton: false });
  cargarProductos();
}

// ================= LIMPIAR INPUTS =================

function limpiarInputs() {
  ["prod-nombre", "prod-precio", "prod-stock"].forEach(id => document.getElementById(id).value = "");
  // Reset file input
  const fi = document.getElementById("prod-img");
  fi.value = "";
}

// ================= HELPERS DE BADGE =================

function stockBadge(n) {
  const cls = n === 0 ? "stock-empty" : n <= 5 ? "stock-low" : "stock-ok";
  const dot = n === 0 ? "●" : n <= 5 ? "●" : "●";
  return `<span class="stock-badge ${cls}">${dot} ${n}</span>`;
}

function imgCell(src) {
  if (src) {
    return `<div class="prod-img-cell"><img src="${src}" alt="producto"></div>`;
  }
  return `<div class="prod-img-placeholder">📦</div>`;
}

// ================= CARGAR PRODUCTOS =================

async function cargarProductos() {
  const lista = document.getElementById("lista-productos");
  if (!lista) return;

  lista.innerHTML = `
    <div class="empty-state">
      <span>⏳</span>
      <p>Cargando productos…</p>
    </div>`;

  const snap = await getDocs(collection(db, "mates"));
  productosCache = [];

  if (snap.empty) {
    lista.innerHTML = `
      <div class="empty-state">
        <span>📦</span>
        <p>No hay productos todavía.</p>
      </div>`;
    return;
  }

  let rows = "";

  snap.forEach((d) => {
    const p = { id: d.id, ...d.data() };
    productosCache.push(p);

    const stockN = Number(p.stock) || 0;

    rows += `
      <tr>
        <td data-label="Imagen">${imgCell(p.img)}</td>
        <td data-label="Nombre"><span class="prod-name">${p.nombre}</span></td>
        <td data-label="Precio"><span class="prod-price">$${Number(p.precio).toLocaleString("es-AR")}</span></td>
        <td data-label="Categoría"><span class="cat-tag">${p.categoria}</span></td>
        <td data-label="Stock">
          <div style="display:flex;align-items:center;gap:.5rem;">
            <button class="btn-secondary" style="padding:.3rem .6rem;font-size:.9rem;line-height:1;" onclick="cambiarStock('${d.id}', -1)">−</button>
            ${stockBadge(stockN)}
            <button class="btn-secondary" style="padding:.3rem .6rem;font-size:.9rem;line-height:1;" onclick="cambiarStock('${d.id}', 1)">+</button>
          </div>
        </td>
        <td data-label="Acciones">
          <div class="row-actions">
            <button class="btn-danger" onclick="eliminarProducto('${d.id}')">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4h6v2"/>
              </svg>
              Eliminar
            </button>
          </div>
        </td>
      </tr>`;
  });

  lista.innerHTML = `
    <table class="product-table">
      <thead>
        <tr>
          <th></th>
          <th>Nombre</th>
          <th>Precio</th>
          <th>Categoría</th>
          <th>Stock</th>
          <th>Acciones</th>
        </tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>`;
}

// ================= CAMBIAR STOCK =================

async function cambiarStock(id, valor) {
  const ref  = doc(db, "mates", id);
  const snap = await getDoc(ref);
  if (!snap.exists()) return;

  const actual = snap.data().stock || 0;
  const nuevo  = Math.max(0, actual + valor);

  await updateDoc(ref, { stock: nuevo });
  cargarProductos();
}

// ================= ELIMINAR =================

async function eliminarProducto(id) {
  const result = await Swal.fire({
    title:             "¿Eliminar producto?",
    text:              "Esta acción no se puede deshacer.",
    icon:              "warning",
    showCancelButton:  true,
    confirmButtonText: "Sí, eliminar",
    cancelButtonText:  "Cancelar"
  });

  if (!result.isConfirmed) return;

  await deleteDoc(doc(db, "mates", id));
  Swal.fire({ title: "Eliminado", icon: "success", timer: 1000, showConfirmButton: false });
  cargarProductos();
}

// ================= GLOBAL =================

window.login           = login;
window.logout          = logout;
window.agregarProducto = agregarProducto;
window.cambiarStock    = cambiarStock;
window.eliminarProducto = eliminarProducto;