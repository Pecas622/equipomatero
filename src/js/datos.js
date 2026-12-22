// Datos de contacto y utilidades compartidas por todas las páginas.
// Para cambiar el WhatsApp o el Instagram de la tienda, editá solo este archivo.

window.EQUIPO_MATERO = {
    // Número en formato internacional, sin "+", espacios ni guiones.
    whatsapp: "5492615874339",
    instagram: "equipomatero.mza"
};

window.formatearPrecio = (valor) =>
    "$" + Number(valor || 0).toLocaleString("es-AR");

window.linkWhatsApp = (texto = "") => {
    const base = `https://wa.me/${window.EQUIPO_MATERO.whatsapp}`;
    return texto ? `${base}?text=${encodeURIComponent(texto)}` : base;
};

window.whatsappLegible = () => {
    const n = window.EQUIPO_MATERO.whatsapp;
    const m = n.match(/^54(9)(\d{3})(\d+)$/);
    return m ? `+54 9 ${m[2]} ${m[3]}` : `+${n}`;
};

// Botón flotante de WhatsApp y links marcados con data-whatsapp="mensaje"
document.addEventListener("DOMContentLoaded", () => {

    document.querySelectorAll("[data-whatsapp]").forEach(a => {
        a.href = window.linkWhatsApp(a.dataset.whatsapp);
        a.target = "_blank";
        a.rel = "noopener";
    });

    if (document.body.dataset.sinWhatsapp !== undefined) return;

    const boton = document.createElement("a");
    boton.className = "wa-flotante";
    boton.href = window.linkWhatsApp("Hola Equipo Matero! Quiero hacer una consulta.");
    boton.target = "_blank";
    boton.rel = "noopener";
    boton.setAttribute("aria-label", "Escribinos por WhatsApp");
    boton.innerHTML = `<svg viewBox="0 0 32 32" width="28" height="28" aria-hidden="true"><path fill="currentColor" d="M16 3C8.8 3 3 8.7 3 15.8c0 2.5.7 4.9 2 7L3 29l6.4-2c2 1.1 4.3 1.7 6.6 1.7 7.2 0 13-5.7 13-12.8S23.2 3 16 3Zm0 23.4c-2.1 0-4.1-.6-5.8-1.7l-.4-.3-3.8 1.2 1.2-3.7-.3-.4c-1.2-1.8-1.9-3.8-1.9-5.9C5 9.9 9.9 5.2 16 5.2s11 4.7 11 10.6-4.9 10.6-11 10.6Zm6-7.9c-.3-.2-2-1-2.3-1.1-.3-.1-.5-.2-.8.2l-1 1.3c-.2.2-.4.3-.7.1-.3-.2-1.4-.5-2.7-1.7-1-.9-1.7-2-1.9-2.3-.2-.3 0-.5.1-.7l.5-.6c.2-.2.2-.4.3-.6.1-.2 0-.4 0-.6l-1-2.5c-.3-.7-.6-.6-.8-.6h-.7c-.2 0-.6.1-.9.4-.3.3-1.2 1.2-1.2 2.9s1.2 3.4 1.4 3.6c.2.2 2.4 3.7 5.9 5.1 2.9 1.1 3.5.9 4.1.9.6-.1 2-.8 2.3-1.6.3-.8.3-1.5.2-1.6-.1-.2-.3-.3-.6-.4Z"/></svg>`;
    document.body.appendChild(boton);
});
