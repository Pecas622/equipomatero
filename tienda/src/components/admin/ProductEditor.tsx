"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { parsePesos } from "@/lib/money";
import { slugify } from "@/lib/slug";
import type { Product, ProductImage as Img } from "@/lib/types";
import { adminFetch, uploadImage } from "@/lib/upload";
import { ProductImage } from "../ProductImage";
import { Panel, PageTitle } from "./ui";

type VariantRow = { id?: string; size: string; stock: string };
const PRESETS = [["28", "30", "32", "34", "36", "38"], ["S", "M", "L", "XL", "XXL"]];

export function ProductEditor({ product, photos }: { product: Product | null; photos: boolean }) {
  const router = useRouter();
  const [name, setName] = useState(product?.name ?? "");
  const [slug, setSlug] = useState(product?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(Boolean(product));
  const [brand, setBrand] = useState(product?.brand ?? "");
  const [description, setDescription] = useState(product?.description ?? "");
  const [price, setPrice] = useState(product ? String(product.price) : "");
  const [compare, setCompare] = useState(product?.compare_at_price ? String(product.compare_at_price) : "");
  const [active, setActive] = useState(product?.is_active ?? true);
  const [featured, setFeatured] = useState(product?.is_featured ?? false);
  const [isNew, setIsNew] = useState(product?.is_new ?? true);
  const [position, setPosition] = useState(String(product?.position ?? 0));
  const [variants, setVariants] = useState<VariantRow[]>(
    product ? [...product.product_variants].sort((a, b) => a.position - b.position).map((v) => ({ id: v.id, size: v.size, stock: String(v.stock) })) : [],
  );
  const [images, setImages] = useState<Img[]>(product ? [...product.product_images].sort((a, b) => a.position - b.position) : []);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(0);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const finalSlug = slugTouched ? slug : slugify(name);

  const save = async () => {
    setMsg(null);
    const p = parsePesos(price);
    const c = compare ? parsePesos(compare) : null;
    const sizes = variants.map((v) => v.size.trim()).filter(Boolean);
    if (!name.trim()) return setMsg({ ok: false, text: "Poné un nombre." });
    if (!p) return setMsg({ ok: false, text: "Poné un precio válido." });
    if (c !== null && c <= p) return setMsg({ ok: false, text: "El precio anterior tiene que ser mayor al precio actual (o dejalo vacío)." });
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(finalSlug)) return setMsg({ ok: false, text: "La dirección web solo puede tener letras, números y guiones." });
    if (new Set(sizes.map((s) => s.toUpperCase())).size !== sizes.length) return setMsg({ ok: false, text: "Hay talles repetidos." });
    if (variants.some((v) => !v.size.trim() || !/^\d+$/.test(v.stock))) return setMsg({ ok: false, text: "Completá talle y stock (número entero) en cada fila." });

    setBusy(true);
    try {
      const { id } = await adminFetch<{ id: string }>("/api/admin/productos", "POST", {
        id: product?.id ?? null, name: name.trim(), slug: finalSlug, brand: brand.trim(), description: description.trim(), price: p, compare_at_price: c,
        is_active: active, is_featured: featured, is_new: isNew, position: Number(position) || 0,
        variants: variants.map((v) => ({ id: v.id, size: v.size.trim(), stock: Number(v.stock) })),
      });
      setMsg({ ok: true, text: "Guardado." });
      if (!product) router.replace(`/admin/productos/${id}`);
      router.refresh();
    } catch (e) {
      setMsg({ ok: false, text: (e as Error).message });
    } finally {
      setBusy(false);
    }
  };

  const onFiles = async (files: FileList | null) => {
    if (!files?.length || !product) return;
    setMsg(null);
    for (const file of Array.from(files)) {
      setUploading((n) => n + 1);
      try {
        const img = await uploadImage<Img>(file, "/api/admin/productos/fotos", { productId: product.id });
        setImages((im) => [...im, img]);
      } catch (e) {
        setMsg({ ok: false, text: (e as Error).message });
      } finally {
        setUploading((n) => n - 1);
      }
    }
    router.refresh();
  };

  const persistOrder = async (list: Img[]) => {
    setImages(list);
    await adminFetch("/api/admin/productos/fotos", "PATCH", { productId: product!.id, ids: list.map((im) => im.id) }).catch((e: Error) => setMsg({ ok: false, text: e.message }));
    router.refresh();
  };
  const move = (i: number, d: number) => {
    const j = i + d;
    if (j < 0 || j >= images.length) return;
    const list = [...images];
    [list[i], list[j]] = [list[j], list[i]];
    persistOrder(list);
  };
  const removeImage = async (im: Img) => {
    if (!confirm("¿Borrar esta foto?")) return;
    try {
      await adminFetch("/api/admin/productos/fotos", "DELETE", { productId: product!.id, imageId: im.id });
      setImages((list) => list.filter((x) => x.id !== im.id));
      router.refresh();
    } catch (e) {
      setMsg({ ok: false, text: (e as Error).message });
    }
  };
  const removeProduct = async () => {
    if (!product || !confirm(`¿Borrar "${product.name}"? Los pedidos viejos lo siguen mostrando, pero sale de la tienda. Si solo querés esconderlo, desactivalo.`)) return;
    setBusy(true);
    try {
      await adminFetch(`/api/admin/productos?id=${encodeURIComponent(product.id)}`, "DELETE");
    } catch (e) {
      setBusy(false);
      return setMsg({ ok: false, text: (e as Error).message });
    }
    router.replace("/admin/productos");
    router.refresh();
  };

  return (
    <>
      <PageTitle title={product ? product.name : "Nuevo producto"}>
        <div className="flex gap-2">
          {product && <a href={`/producto/${product.slug}`} target="_blank" className="btn-borde">Ver en la tienda</a>}
          <button onClick={save} disabled={busy} className="btn-negro">{busy ? "Guardando..." : "Guardar"}</button>
        </div>
      </PageTitle>
      {msg && <p className={`mb-4 rounded-xl px-4 py-3 text-[14px] font-medium ${msg.ok ? "bg-emerald-50 text-emerald-900" : "bg-red-50 text-red-800"}`} role="status">{msg.text}</p>}

      <div className="grid gap-4 xl:grid-cols-[1.4fr_1fr]">
        <div className="space-y-4">
          <Panel>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="name" className="etiqueta">Nombre</label>
                <input id="name" value={name} onChange={(e) => setName(e.target.value)} className="campo" placeholder="Ej: Boardshort estampado" />
              </div>
              <div>
                <label htmlFor="slug" className="etiqueta">Dirección web</label>
                <div className="flex items-center gap-1 text-[14px] text-piedra-600">/producto/<input id="slug" value={finalSlug} onChange={(e) => { setSlugTouched(true); setSlug(slugify(e.target.value)); }} className="campo" /></div>
              </div>
              <div>
                <label htmlFor="brand" className="etiqueta">Marca (opcional)</label>
                <input id="brand" value={brand} onChange={(e) => setBrand(e.target.value)} className="campo" />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="description" className="etiqueta">Descripción</label>
                <textarea id="description" value={description} onChange={(e) => setDescription(e.target.value)} rows={5} className="campo py-3" placeholder="Tela, calce, largo, detalles..." />
              </div>
            </div>
          </Panel>

          <Panel>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-semibold">Fotos</h2>
              <span className="text-[13px] text-piedra-600">La primera es la principal</span>
            </div>
            {!product ? (
              <p className="text-[14px] text-piedra-600">Guardá el producto para subir fotos.</p>
            ) : !photos ? (
              <p className="text-[14px] text-piedra-600">Para subir fotos falta conectar el almacenamiento de fotos de la tienda.</p>
            ) : (
              <>
                <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
                  {images.map((im, i) => (
                    <div key={im.id} className="group relative aspect-[4/5] overflow-hidden rounded-lg bg-piedra-100">
                      <ProductImage path={im.path} alt={im.alt} sizes="200px" />
                      {i === 0 && <span className="absolute left-1.5 top-1.5 rounded bg-negro px-1.5 py-0.5 text-[11px] font-semibold text-hueso">Principal</span>}
                      <div className="absolute inset-x-1 bottom-1 flex justify-between gap-1">
                        <button onClick={() => move(i, -1)} disabled={i === 0} className="h-8 w-8 rounded bg-white/90 text-[14px] disabled:opacity-30" aria-label="Mover antes">←</button>
                        <button onClick={() => removeImage(im)} className="h-8 flex-1 rounded bg-white/90 text-[12px] font-semibold text-red-700">Borrar</button>
                        <button onClick={() => move(i, 1)} disabled={i === images.length - 1} className="h-8 w-8 rounded bg-white/90 text-[14px] disabled:opacity-30" aria-label="Mover después">→</button>
                      </div>
                    </div>
                  ))}
                  <label className="grid aspect-[4/5] cursor-pointer place-items-center rounded-lg border-2 border-dashed border-negro/15 text-center text-[13px] text-piedra-600 hover:border-negro/40">
                    <span>{uploading ? `Subiendo ${uploading}...` : <>+ Subir fotos<br /><span className="text-[11px]">JPG, PNG o WebP</span></>}</span>
                    <input type="file" accept="image/jpeg,image/png,image/webp" multiple className="sr-only" onChange={(e) => { onFiles(e.target.files); e.target.value = ""; }} />
                  </label>
                </div>
              </>
            )}
          </Panel>
        </div>

        <div className="space-y-4">
          <Panel>
            <h2 className="mb-3 font-semibold">Precio</h2>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="price" className="etiqueta">Precio ($)</label>
                <input id="price" inputMode="numeric" value={price} onChange={(e) => setPrice(e.target.value)} className="campo" placeholder="59000" />
              </div>
              <div>
                <label htmlFor="compare" className="etiqueta">Precio anterior (oferta)</label>
                <input id="compare" inputMode="numeric" value={compare} onChange={(e) => setCompare(e.target.value)} className="campo" placeholder="Opcional" />
              </div>
            </div>
          </Panel>

          <Panel>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-semibold">Talles y stock</h2>
              <div className="flex gap-1">
                {PRESETS.map((set) => (
                  <button key={set[0]} type="button" className="rounded-full border border-negro/15 px-2.5 py-1 text-[12px] hover:border-negro"
                    onClick={() => setVariants((v) => [...v, ...set.filter((s) => !v.some((x) => x.size === s)).map((size) => ({ size, stock: "0" }))])}>
                    + {set[0]}…{set.at(-1)}
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-2">
              {variants.map((v, i) => (
                <div key={v.id ?? `n${i}`} className="flex items-center gap-2">
                  <input aria-label="Talle" value={v.size} onChange={(e) => setVariants((l) => l.map((x, k) => (k === i ? { ...x, size: e.target.value.slice(0, 20) } : x)))} className="campo w-24" placeholder="Talle" />
                  <input aria-label={`Stock talle ${v.size}`} inputMode="numeric" value={v.stock} onChange={(e) => setVariants((l) => l.map((x, k) => (k === i ? { ...x, stock: e.target.value.replace(/\D/g, "") } : x)))} className="campo flex-1" placeholder="Stock" />
                  <button type="button" onClick={() => setVariants((l) => l.filter((_, k) => k !== i))} className="grid h-12 w-12 place-items-center rounded-xl text-piedra-600 hover:bg-red-50 hover:text-red-700" aria-label={`Quitar talle ${v.size}`}>✕</button>
                </div>
              ))}
              <button type="button" onClick={() => setVariants((l) => [...l, { size: "", stock: "0" }])} className="text-[14px] font-medium underline underline-offset-4">+ Agregar talle</button>
            </div>
          </Panel>

          <Panel>
            <h2 className="mb-3 font-semibold">Visibilidad</h2>
            <div className="space-y-3">
              <Toggle id="active" label="Activo (se ve en la tienda)" checked={active} onChange={setActive} />
              <Toggle id="featured" label="Destacado en el inicio" checked={featured} onChange={setFeatured} />
              <Toggle id="new" label="Etiqueta “Nuevo”" checked={isNew} onChange={setIsNew} />
              <div>
                <label htmlFor="position" className="etiqueta">Orden (menor primero)</label>
                <input id="position" inputMode="numeric" value={position} onChange={(e) => setPosition(e.target.value.replace(/[^\d-]/g, ""))} className="campo w-28" />
              </div>
            </div>
          </Panel>

          {product && <button onClick={removeProduct} disabled={busy} className="w-full rounded-xl py-3 text-[14px] font-medium text-red-700 hover:bg-red-50">Borrar producto</button>}
        </div>
      </div>
    </>
  );
}

function Toggle({ id, label, checked, onChange }: { id: string; label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label htmlFor={id} className="flex min-h-[32px] cursor-pointer items-center gap-3 text-[15px]">
      <input id={id} type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="h-5 w-5 accent-negro" />
      {label}
    </label>
  );
}
