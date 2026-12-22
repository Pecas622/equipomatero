import { notFound } from "next/navigation";
import { ProductEditor } from "@/components/admin/ProductEditor";
import { requireAdmin } from "@/lib/admin";
import { photosEnabled } from "@/lib/fotos";
import { productById, readSettings } from "@/lib/tienda/db";

export default async function EditProduct({ params }: { params: { id: string } }) {
  await requireAdmin();
  const { categories } = await readSettings();
  if (params.id === "nuevo") return <ProductEditor product={null} photos={photosEnabled()} categories={categories} />;
  const data = await productById(params.id);
  if (!data) notFound();
  return <ProductEditor product={data} photos={photosEnabled()} categories={categories} />;
}
