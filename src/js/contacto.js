// ================= DATOS DE CONTACTO =================

const linkWa = document.getElementById("link-whatsapp");

if (linkWa) {
    linkWa.href = linkWhatsApp();
    linkWa.textContent = whatsappLegible();
}

const linkIg = document.getElementById("link-instagram");

if (linkIg) {
    linkIg.href = `https://instagram.com/${EQUIPO_MATERO.instagram}`;
    linkIg.textContent = `@${EQUIPO_MATERO.instagram}`;
}

// ================= FORMULARIO → WHATSAPP =================

const form = document.getElementById("form-contacto");

if (form) {
    form.addEventListener("submit", (e) => {
        e.preventDefault();

        const nombre = form.nombre.value.trim();
        const telefono = form.telefono.value.trim();
        const consulta = form.consulta.value.trim();

        if (!nombre || !consulta) {
            form.querySelector(".form-aviso").textContent =
                "Completá tu nombre y tu consulta.";
            return;
        }

        form.querySelector(".form-aviso").textContent = "";

        const texto =
            `Hola Equipo Matero! Soy ${nombre}.\n\n` +
            `${consulta}` +
            (telefono ? `\n\nMi WhatsApp: ${telefono}` : "");

        window.open(linkWhatsApp(texto), "_blank");
    });
}

// ================= CONTADOR DEL CARRITO =================

const carrito = JSON.parse(localStorage.getItem("matero_carrito") || "[]");
const cartCount = document.getElementById("cart-count");

if (cartCount) {
    cartCount.textContent = carrito.reduce(
        (acc, p) => acc + (p.cantidad || 1),
        0
    );
}

// ================= HAMBURGUESA NAV =================

const navToggle = document.getElementById("navToggle");
const navLinks = document.getElementById("navLinks");

if (navToggle && navLinks) {
    navToggle.addEventListener("click", () => {
        navToggle.classList.toggle("open");
        navLinks.classList.toggle("open");
    });

    navLinks.querySelectorAll("a").forEach(link => {
        link.addEventListener("click", () => {
            navToggle.classList.remove("open");
            navLinks.classList.remove("open");
        });
    });
}
