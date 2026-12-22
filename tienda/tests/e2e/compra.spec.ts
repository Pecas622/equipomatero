import { expect, test } from "@playwright/test";

test("compra completa sin cuenta y el admin la ve", async ({ page, isMobile }, info) => {
  const size = info.project.name === "celular" ? "32" : "36"; // talles distintos para no pisar el stock entre proyectos
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /made for the coast/i })).toBeVisible();
  await page.getByRole("link", { name: /explorar colección/i }).click();

  if (isMobile) await page.getByRole("button", { name: /^Filtros/ }).click();
  await page.getByRole("button", { name: "34", exact: true }).click();
  await expect(page).toHaveURL(/talle=34/);
  await expect(page.getByText("Producto de prueba 3")).toHaveCount(0); // su 34 está agotado

  await page.goto("/producto/producto-de-prueba-3");
  await expect(page.getByRole("radio", { name: "Talle 34, agotado" })).toBeDisabled();
  await page.getByRole("button", { name: "Agregar al carrito" }).click();
  await expect(page.getByText("Elegí un talle para seguir.")).toBeVisible();
  await page.getByRole("radio", { name: `Talle ${size}` }).click();
  await page.getByRole("button", { name: "Sumar uno" }).click();
  await page.getByRole("button", { name: "Agregar al carrito" }).click();

  const drawer = page.getByRole("dialog", { name: "Carrito" });
  await expect(drawer.getByText(`Talle ${size}`)).toBeVisible();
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
  // 2 × 64.000 = 128.000; -10% cupón = 115.200; -10% transferencia sobre eso = 103.680; envío 9.000
  await expect(page.locator("dl").getByText("$ 112.680")).toBeVisible();
  if (isMobile) await page.mouse.wheel(0, 2000);
  await page.getByRole("button", { name: "Confirmar pedido" }).click();

  await expect(page.getByRole("heading", { name: "Falta la transferencia" })).toBeVisible();
  await expect(page.getByText("Alias de prueba: WCOAST.PRUEBA")).toBeVisible();
  const number = (await page.getByText(/^Pedido #\d+$/).first().textContent())!.replace(/\D/g, "");

  // Panel
  await page.goto("/admin");
  await expect(page).toHaveURL(/admin\/login/);
  await page.getByLabel("Email").fill("admin@wcoast.test");
  await page.getByLabel("Contraseña").fill("demo1234");
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page.getByRole("heading", { name: "Tablero" })).toBeVisible();
  await page.goto("/admin/pedidos");
  await page.getByRole("link", { name: `#${number}` }).click();
  await page.getByRole("button", { name: "pagado", exact: true }).click();
  await expect(page.getByText("Estado: pagado.")).toBeVisible();
});

test("un cliente sin permiso no entra al panel", async ({ page }) => {
  await page.goto("/admin/login");
  await page.getByLabel("Email").fill("cliente@wcoast.test");
  await page.getByLabel("Contraseña").fill("demo1234");
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page.getByText("Tu usuario no tiene acceso al panel")).toBeVisible();
});
