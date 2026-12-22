// Datos de contacto y utilidades compartidas por todas las páginas.
// Para cambiar el WhatsApp o el Instagram de la tienda, editá solo este archivo.

window.EQUIPO_MATERO = {
    // Número en formato internacional, sin "+", espacios ni guiones.
    whatsapp: "5492610000000",
    instagram: "equipomatero"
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
