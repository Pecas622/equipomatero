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

// ================= LOGIN =================

async function login() {
  const email = document.getElementById("email").value;
  const pass = document.getElementById("pass").value;

  if (!email || !pass) {
    Swal.fire("Error", "Completa todos los campos", "error");
    return;
  }

  try {
    await signInWithEmailAndPassword(auth, email, pass);
    Swal.fire({ icon: "success", title: "Bienvenido", timer: 1200, showConfirmButton: false });
  } catch (error) {
    Swal.fire("Error", "Credenciales incorrectas", "error");
  }
}

// ================= LOGOUT =================

async function logout() {
  await signOut(auth);
}

// ================= AUTH =================

onAuthStateChanged(auth, (user) => {
  const loginBox = document.getElementById("login-box");
  const panel = document.getElementById("admin-panel");

  if (!loginBox || !panel) return;

  if (user) {
    loginBox.style.display = "none";
    panel.style.display = "flex";
    cargarProductos();
  } else {
    loginBox.style.display = "flex";
    panel.style.display = "none";
  }
});

// ================= FILE TO BASE64 =================

function leerImagen(file) {
  return new Promise((resolve, reject) => {
    if (!file) return resolve("");
    const reader = new FileReader();

    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;

    reader.readAsDataURL(file);
  });
}

// ================= AGREGAR PRODUCTO =================

async function agregarProducto() {
  const nombre = document.getElementById("prod-nombre").value;
  const precio = document.getElementById("prod-precio").value;
  const stock = document.getElementById("prod-stock").value;
  const categoria = document.getElementById("prod-categoria").value;
  const descripcion = document.getElementById("prod-descripcion").value;
  const destacado = document.getElementById("prod-destacado").value === "true";

  const fileInput = document.getElementById("prod-img");
  const file = fileInput.files[0];

  if (!nombre || !precio) {
    Swal.fire("Error", "Completa nombre y precio", "error");
    return;
  }

  let img = "";
  if (file) {
    img = await leerImagen(file);
  }

  await addDoc(collection(db, "mates"), {
    nombre,
    descripcion,
    precio: Number(precio),
    stock: Number(stock) || 0,
    categoria,
    img,
    destacado
  });

  Swal.fire("OK", "Producto agregado", "success");

  document.getElementById("prod-nombre").value = "";
  document.getElementById("prod-precio").value = "";
  document.getElementById("prod-stock").value = "";
  document.getElementById("prod-descripcion").value = "";
  document.getElementById("prod-destacado").value = "false";
  document.getElementById("prod-img").value = "";

  cargarProductos();
}

// ================= CARGAR PRODUCTOS =================

async function cargarProductos() {
  const lista = document.getElementById("lista-productos");

  lista.innerHTML = "Cargando...";

  const snap = await getDocs(collection(db, "mates"));

  let html = `
  <table class="table-matero">
    <thead>
      <tr>
        <th>Img</th>
        <th>Nombre</th>
        <th>Precio</th>
        <th>Categoría</th>
        <th>Stock</th>
        <th>Acciones</th>
      </tr>
    </thead>
    <tbody>
  `;

  snap.forEach((docu) => {
    const p = docu.data();

    html += `
      <tr>
        <td><img src="${p.img}" class="product-img"></td>
        <td>${p.nombre}</td>
        <td>$${p.precio}</td>
        <td>${p.categoria}</td>
        <td>
          <div class="stock-controls">
            <button class="btn-stock minus" onclick="cambiarStock('${docu.id}', -1)">-</button>
            <span>${p.stock || 0}</span>
            <button class="btn-stock plus" onclick="cambiarStock('${docu.id}', 1)">+</button>
          </div>
        </td>
        <td>
          <button class="btn-delete" onclick="eliminarProducto('${docu.id}')">Eliminar</button>
        </td>
      </tr>
    `;
  });

  html += `</tbody></table>`;

  lista.innerHTML = html;
}

// ================= STOCK =================

async function cambiarStock(id, valor) {
  const ref = doc(db, "mates", id);
  const snap = await getDoc(ref);

  const actual = snap.data().stock || 0;

  await updateDoc(ref, {
    stock: Math.max(0, actual + valor)
  });

  cargarProductos();
}

// ================= DELETE =================

async function eliminarProducto(id) {
  await deleteDoc(doc(db, "mates", id));
  cargarProductos();
}

// ================= GLOBAL =================

window.login = login;
window.logout = logout;
window.agregarProducto = agregarProducto;
window.cambiarStock = cambiarStock;
window.eliminarProducto = eliminarProducto;