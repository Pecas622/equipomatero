import type { Metadata } from "next";
import { CartPage } from "@/components/CartPage";

export const metadata: Metadata = { title: "Carrito", robots: { index: false } };

export default function Carrito() {
  return <CartPage />;
}
