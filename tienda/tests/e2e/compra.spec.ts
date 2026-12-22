import { expect, test } from "@playwright/test";

test("compra con grabado sin cuenta y el admin ve qué grabar", async ({ page }, info) => {
  const option = info.project.name === "celular" ? "Negro" : "Natural"; // opciones distintas para no pisar el stock entre proyectos
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /parte de nuestra identidad/i })).toBeVisible();
  await page.getByRole("link", { name: /explorar colección/i }).first().click();
  await expect(page).toHaveURL(/\/tienda/);

  await page.getByRole("button", { name: /^Filtros/ }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Marrón", exact: true }).click();
  await expect(page).toHaveURL(/opcion=Marr/);
  await page.getByRole("button", { name: "Ver productos" }).click();
  await expect(page.getByText("Mate de prueba 5")).toBeVisible();
  await expect(page.getByText("Mate de prueba 3")).toHaveCount(0); // su Marrón está agotado

  await page.goto("/producto/mate-de-prueba-3");
  await expect(page.getByRole("radio", { name: "Marrón, agotado" })).toBeDisabled();
  await page.getByRole("button", { name: /^Agregar al carrito/ }).click();
  await expect(page.getByText("Elegí una opción para seguir.")).toBeVisible();
  await page.getByRole("radio", { name: option, exact: true }).click();
  await page.getByLabel("Quiero grabarlo").check();
  await page.getByLabel(/^Nombre/).fill("Ana");
  await page.getByRole("button", { name: "Clásica" }).click();
  await page.getByRole("button", { name: "Frente" }).click();
  await expect(page.getByText(/Vas a pedir:\s*«Ana»/)).toBeVisible();
  await page.getByRole("button", { name: "Sumar uno" }).click();
  await page.getByRole("button", { name: /^Agregar al carrito/ }).click();

  const drawer = page.getByRole("dialog", { name: "Carrito" });
  await expect(drawer.getByText(option, { exact: true })).toBeVisible();
  await expect(drawer.getByText(/Grabado: Nombre: «Ana»/)).toBeVisible();
  await drawer.getByRole("link", { name: "Finalizar compra" }).click();

  await page.getByLabel("Nombre y apellido").fill("Ana Prueba");
  await page.getByLabel("Email").fill("ana@prueba.test");
  await page.getByLabel(/Teléfono/).fill("261 555 1234");
  await page.getByLabel("Provincia").selectOption("Córdoba");
  await page.getByLabel("Ciudad").fill("Córdoba");
  await page.getByLabel("Código postal").fill("5000");
  await page.getByLabel(/Calle, número/).fill("Colón 123");
  await page.getByLabel(/Cupón/).fill("PRUEBA10");
  await page.getByRole("button", { name: "Aplicar" }).click();
  await expect(page.getByText("Cupón PRUEBA10 aplicado.")).toBeVisible();
  await page.getByText(/Transferencia bancaria/).click();
  // 2 × (64.000 + 5.000 de grabado) = 138.000; -10% cupón = 124.200; -10% transferencia = 111.780; envío de prueba 9.000
  await expect(page.locator("dl").getByText("$ 120.780")).toBeVisible();
  await page.getByRole("button", { name: "Confirmar pedido" }).click();

  await expect(page.getByRole("heading", { name: "Falta la transferencia" })).toBeVisible();
  await expect(page.getByText("Alias de prueba: EQUIPOMATERO.PRUEBA")).toBeVisible();
  await expect(page.getByText(/Grabado: Nombre: «Ana»/)).toBeVisible();
  const number = (await page.getByText(/^Pedido #\d+$/).first().textContent())!.replace(/\D/g, "");

  // Panel
  await page.goto("/admin");
  await expect(page).toHaveURL(/admin\/login/);
  await page.getByLabel("Email").fill("admin@equipomatero.test");
  await page.getByLabel("Contraseña").fill("demo1234");
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page.getByRole("heading", { name: "Tablero" })).toBeVisible();
  await page.goto("/admin/pedidos");
  await page.getByRole("link", { name: `#${number}` }).click();
  await expect(page.getByRole("heading", { name: "Para grabar · 2 unidades" })).toBeVisible();
  await expect(page.getByText("Unidad 2 de 2")).toBeVisible();
  await page.getByRole("button", { name: "Pagado", exact: true }).click();
  await expect(page.getByText("Estado: Pagado.")).toBeVisible();
  await page.goto("/admin/clientes");
  await expect(page.getByRole("link", { name: "Ana Prueba" })).toBeVisible();
});

test("un cliente sin permiso no entra al panel", async ({ page }) => {
  await page.goto("/admin/login");
  await page.getByLabel("Email").fill("cliente@equipomatero.test");
  await page.getByLabel("Contraseña").fill("demo1234");
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page.getByText("Tu usuario no tiene acceso al panel")).toBeVisible();
});
