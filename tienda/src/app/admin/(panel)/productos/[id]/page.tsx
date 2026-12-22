import { notFound } from "next/navigation";
import { ProductEditor } from "@/components/admin/ProductEditor";
import { requireAdmin } from "@/lib/admin";
import { photosEnabled } from "@/lib/fotos";
import { productById } from "@/lib/tienda/db";

export default async function EditProduct({ params }: { params: { id: string } }) {
  await requireAdmin();
  if (params.id === "nuevo") return <ProductEditor product={null} photos={photosEnabled()} />;
  const data = await productById(params.id);
  if (!data) notFound();
  return <ProductEditor product={data} photos={photosEnabled()} />;
}
