import { redirect } from "next/navigation";
import { currentUser } from "@/lib/admin";

export const dynamic = "force-dynamic";

export default async function SinAcceso() {
  const user = await currentUser();
  if (!user) redirect("/admin/login");
  return (
    <div className="grid min-h-screen place-items-center px-4 text-center">
      <div>
        <p className="text-[20px] font-semibold">Tu usuario no tiene acceso al panel</p>
        <p className="mt-2 text-piedra-600">{user.email}</p>
        <form action="/admin/salir" method="post"><button className="btn-borde mt-6">Salir</button></form>
      </div>
    </div>
  );
}
