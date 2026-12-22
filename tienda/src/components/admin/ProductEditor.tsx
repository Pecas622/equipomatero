"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { parsePesos } from "@/lib/money";
import { slugify } from "@/lib/slug";
import { normalizeConfig } from "@/lib/engraving";
import { ENGRAVING_FIELDS, SEASONS, type Category, type EngravingConfig, type Product, type ProductImage as Img } from "@/lib/types";
import { FIELD_LABELS } from "@/lib/engraving";
import { adminFetch, uploadImage } from "@/lib/upload";
import { ProductImage } from "../ProductImage";
import { Panel, PageTitle } from "./ui";

type VariantRow = { id?: string; size: string; stock: string };
const PRESETS = [["Único"], ["Negro", "Marrón", "Natural"]];
const list = (t: string) => t.split(",").map((x) => x.trim()).filter(Boolean);

export function ProductEditor({ product, photos, categories }: { product: Product | null; photos: boolean; categories: Category[] }) {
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
  const [category, setCategory] = useState(product?.category ?? categories[0]?.slug ?? "");
  const [material, setMaterial] = useState(product?.material ?? "");
  const [bestseller, setBestseller] = useState(product?.is_bestseller ?? false);
  const [gift, setGift] = useState(product?.is_gift ?? false);
  const [seasons, setSeasons] = useState<string[]>(product?.seasons ?? []);
  const initialEng = normalizeConfig(product?.engraving);
  const [eng, setEng] = useState<EngravingConfig>(initialEng);
  const [fontsText, setFontsText] = useState(initialEng.fonts.join(", "));
  const [locationsText, setLocationsText] = useState(initialEng.locations.join(", "));
  const [designsText, setDesignsText] = useState(initialEng.designs.join(", "));
  const [engPrice, setEngPrice] = useState(initialEng.price ? String(initialEng.price) : "");
  const [variants, setVariants] = useState<VariantRow[]>(
    product ? [...product.product_variants].sort((a, b) => a.position - b.position).map((v) => ({ id: v.id, size: v.size, stock: String(v.stock) })) : [{ size: "Único", stock: "0" }],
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
    if (!variants.length) return setMsg({ ok: false, text: "Agregá al menos una opción con su stock. Si no tiene opciones, dejá una fila “Único”." });
    if (new Set(sizes.map((s) => s.toUpperCase())).size !== sizes.length) return setMsg({ ok: false, text: "Hay opciones repetidas." });
    if (variants.some((v) => !v.size.trim() || !/^\d+$/.test(v.stock))) return setMsg({ ok: false, text: "Completá nombre y stock (número entero) en cada opción." });
    if (eng.enabled && !eng.fields.length) return setMsg({ ok: false, text: "Para habilitar el grabado, elegí qué puede escribir el cliente." });

    setBusy(true);
    try {
      const { id } = await adminFetch<{ id: string }>("/api/admin/productos", "POST", {
        id: product?.id ?? null, name: name.trim(), slug: finalSlug, brand: brand.trim(), description: description.trim(), price: p, compare_at_price: c,
        is_active: active, is_featured: featured, is_new: isNew, is_bestseller: bestseller, is_gift: gift, seasons, position: Number(position) || 0,
        category, material: material.trim(),
        engraving: { ...eng, fonts: list(fontsText), locations: list(locationsText), designs: list(designsText), price: engPrice ? parsePesos(engPrice) ?? 0 : 0 },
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
                <input id="name" value={name} onChange={(e) => setName(e.target.value)} className="campo" placeholder="Ej: Mate imperial de calabaza" />
              </div>
              <div>
                <label htmlFor="slug" className="etiqueta">Dirección web</label>
                <div className="flex items-center gap-1 text-[14px] text-piedra-600">/producto/<input id="slug" value={finalSlug} onChange={(e) => { setSlugTouched(true); setSlug(slugify(e.target.value)); }} className="campo" /></div>
              </div>
              <div>
                <label htmlFor="category" className="etiqueta">Categoría</label>
                <select id="category" value={category} onChange={(e) => setCategory(e.target.value)} className="campo">
                  {categories.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
                  {category && !categories.some((c) => c.slug === category) && <option value={category}>{category} (ya no existe)</option>}
                </select>
              </div>
              <div>
                <label htmlFor="material" className="etiqueta">Material (opcional, para el filtro)</label>
                <input id="material" value={material} onChange={(e) => setMaterial(e.target.value)} className="campo" placeholder="Ej: Calabaza, Alpaca, Cuero" />
              </div>
              <div>
                <label htmlFor="brand" className="etiqueta">Marca o artesano (opcional)</label>
                <input id="brand" value={brand} onChange={(e) => setBrand(e.target.value)} className="campo" />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="description" className="etiqueta">Descripción</label>
                <textarea id="description" value={description} onChange={(e) => setDescription(e.target.value)} rows={5} className="campo py-3" placeholder="Material, medidas, terminación, cuidados..." />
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

          <Panel>
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-semibold">Grabado personalizado</h2>
                <p className="text-[13px] text-piedra-600">Si lo activás, el cliente puede escribir lo que quiere grabar y elegir entre las opciones que pongas.</p>
              </div>
              <Toggle id="eng-enabled" label="Se puede grabar" checked={eng.enabled} onChange={(v) => setEng((e) => ({ ...e, enabled: v, fields: v && !e.fields.length ? ["nombre"] : e.fields }))} />
            </div>
            {eng.enabled && (
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <fieldset className="sm:col-span-2">
                  <legend className="etiqueta">Qué puede escribir el cliente</legend>
                  <div className="flex flex-wrap gap-4">
                    {ENGRAVING_FIELDS.map((f) => (
                      <Toggle key={f} id={`eng-${f}`} label={FIELD_LABELS[f]} checked={eng.fields.includes(f)}
                        onChange={(v) => setEng((e) => ({ ...e, fields: ENGRAVING_FIELDS.filter((x) => (x === f ? v : e.fields.includes(x))) }))} />
                    ))}
                  </div>
                </fieldset>
                <div>
                  <label htmlFor="eng-max" className="etiqueta">Máximo de letras por texto</label>
                  <input id="eng-max" inputMode="numeric" value={eng.max_length} onChange={(e) => setEng((x) => ({ ...x, max_length: Number(e.target.value.replace(/\D/g, "")) || 0 }))} className="campo w-28" />
                </div>
                <div>
                  <label htmlFor="eng-price" className="etiqueta">Recargo por unidad grabada ($)</label>
                  <input id="eng-price" inputMode="numeric" value={engPrice} onChange={(e) => setEngPrice(e.target.value)} className="campo" placeholder="0 = sin costo" />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="eng-fonts" className="etiqueta">Tipografías disponibles (separadas por coma)</label>
                  <input id="eng-fonts" value={fontsText} onChange={(e) => setFontsText(e.target.value)} className="campo" placeholder="Ej: Clásica, Moderna, Manuscrita" />
                  <p className="mt-1 text-[12px] text-piedra-600">La vista previa reconoce Clásica, Moderna, Manuscrita, Cursiva e Imprenta. Dejalo vacío si no se elige letra.</p>
                </div>
                <div>
                  <label htmlFor="eng-loc" className="etiqueta">Ubicaciones (separadas por coma)</label>
                  <input id="eng-loc" value={locationsText} onChange={(e) => setLocationsText(e.target.value)} className="campo" placeholder="Ej: Frente, Virola, Base" />
                </div>
                <div>
                  <label htmlFor="eng-designs" className="etiqueta">Diseños (opcional, separados por coma)</label>
                  <input id="eng-designs" value={designsText} onChange={(e) => setDesignsText(e.target.value)} className="campo" placeholder="Ej: Escudo, Hojas" />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="eng-note" className="etiqueta">Aclaración para el cliente (opcional)</label>
                  <input id="eng-note" value={eng.note} onChange={(e) => setEng((x) => ({ ...x, note: e.target.value.slice(0, 200) }))} className="campo" placeholder="Ej: Los grabados suman 2 días hábiles a la preparación." />
                </div>
                <div className="sm:col-span-2">
                  <Toggle id="eng-required" label="Solo se vende grabado (el grabado es obligatorio)" checked={eng.required} onChange={(v) => setEng((x) => ({ ...x, required: v }))} />
                </div>
              </div>
            )}
          </Panel>
        </div>

        <div className="space-y-4">
          <Panel>
            <h2 className="mb-3 font-semibold">Precio</h2>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="price" className="etiqueta">Precio ($)</label>
                <input id="price" inputMode="numeric" value={price} onChange={(e) => setPrice(e.target.value)} className="campo" placeholder="34000" />
              </div>
              <div>
                <label htmlFor="compare" className="etiqueta">Precio anterior (oferta)</label>
                <input id="compare" inputMode="numeric" value={compare} onChange={(e) => setCompare(e.target.value)} className="campo" placeholder="Opcional" />
              </div>
            </div>
          </Panel>

          <Panel>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-semibold">Opciones y stock</h2>
              <div className="flex gap-1">
                {PRESETS.map((set) => (
                  <button key={set[0]} type="button" className="rounded-full border border-negro/15 px-2.5 py-1 text-[12px] hover:border-negro"
                    onClick={() => setVariants((v) => [...v, ...set.filter((s) => !v.some((x) => x.size === s)).map((size) => ({ size, stock: "0" }))])}>
                    + {set.length > 1 ? `${set[0]}…${set.at(-1)}` : set[0]}
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-2">
              {variants.map((v, i) => (
                <div key={v.id ?? `n${i}`} className="flex items-center gap-2">
                  <input aria-label="Opción" value={v.size} onChange={(e) => setVariants((l) => l.map((x, k) => (k === i ? { ...x, size: e.target.value.slice(0, 40) } : x)))} className="campo w-36" placeholder="Ej: Negro" />
                  <input aria-label={`Stock de ${v.size || "la opción"}`} inputMode="numeric" value={v.stock} onChange={(e) => setVariants((l) => l.map((x, k) => (k === i ? { ...x, stock: e.target.value.replace(/\D/g, "") } : x)))} className="campo flex-1" placeholder="Stock" />
                  <button type="button" onClick={() => setVariants((l) => l.filter((_, k) => k !== i))} className="grid h-12 w-12 place-items-center rounded-xl text-piedra-600 hover:bg-red-50 hover:text-red-700" aria-label={`Quitar ${v.size || "opción"}`}>✕</button>
                </div>
              ))}
              <button type="button" onClick={() => setVariants((l) => [...l, { size: "", stock: "0" }])} className="text-[14px] font-medium underline underline-offset-4">+ Agregar opción</button>
              <p className="text-[12px] text-piedra-600">Opciones son colores, tamaños o modelos. Si el producto no tiene, dejá una sola fila “Único”.</p>
            </div>
          </Panel>

          <Panel>
            <h2 className="mb-3 font-semibold">Visibilidad</h2>
            <div className="space-y-3">
              <Toggle id="active" label="Activo (se ve en la tienda)" checked={active} onChange={setActive} />
              <Toggle id="featured" label="Destacado en el inicio" checked={featured} onChange={setFeatured} />
              <Toggle id="new" label="Etiqueta “Nuevo”" checked={isNew} onChange={setIsNew} />
              <Toggle id="bestseller" label="Etiqueta “Más vendido”" checked={bestseller} onChange={setBestseller} />
              <Toggle id="gift" label="Recomendado para regalar" checked={gift} onChange={setGift} />
              <fieldset>
                <legend className="etiqueta">Fechas especiales</legend>
                <div className="flex flex-wrap gap-x-4 gap-y-2">
                  {SEASONS.map((x) => (
                    <Toggle key={x.slug} id={`season-${x.slug}`} label={x.name} checked={seasons.includes(x.slug)} onChange={(v) => setSeasons((l) => (v ? [...l, x.slug] : l.filter((y) => y !== x.slug)))} />
                  ))}
                </div>
              </fieldset>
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
