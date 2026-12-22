# Subir la tienda de Equipo Matero a producción

Cinco pasos, en orden. Lo ideal es que las cuentas (Firebase, Vercel, Mercado Pago) queden **a nombre de Equipo Matero**, así el dinero y los datos son del cliente.

## 1. Firebase (base de datos y login del panel)

> La web actual usa el proyecto de Firebase `voz-arg-2c418`, colección `mates` (3 productos). La tienda nueva usa sus propias colecciones (`products`, `orders`, `config`...), así que puede vivir en ese mismo proyecto sin tocar la web vieja, o en uno nuevo a nombre de la marca. Los 3 mates se cargan desde el panel (o se migran con un script, previa confirmación). Falta confirmar que ese proyecto es de Equipo Matero.


1. En console.firebase.google.com: **Crear proyecto** (plan gratuito Spark alcanza, Analytics no hace falta).
2. **Firestore Database > Crear base de datos**: ubicación `southamerica-east1`, modo producción. Las reglas que trae (todo bloqueado) son las correctas: la tienda lee la base desde el servidor. Quedan documentadas en `firestore.rules`.
3. **Authentication > Comenzar**: activar "Correo electrónico/contraseña". En **Configuración > Acciones del usuario** destildar "Habilitar creación (registro)".
4. **Configuración del proyecto > General > Agregar app web** (sin Hosting): anotar `apiKey`, `authDomain` y el ID del proyecto.
5. **Configuración del proyecto > Cuentas de servicio > Generar nueva clave privada**: baja un JSON con `client_email` y `private_key`. Ese archivo da acceso total: no se sube al repo ni se manda por chat; sus dos valores van directo a Vercel.

## 2. Vercel

1. **Add New > Project**, repo `equipomatero`, **Root Directory** `tienda`. Conviene un proyecto nuevo de Vercel: el actual (equipomatero.vercel.app) publica la web vieja de la raíz.
2. **Storage > Blob > Create** y conectarlo al proyecto (crea `BLOB_READ_WRITE_TOKEN`, para las fotos).
3. Variables (**Settings > Environment Variables**):

| Variable | Valor |
| --- | --- |
| `NEXT_PUBLIC_FIREBASE_PROJECT_ID` | ID del proyecto Firebase |
| `NEXT_PUBLIC_FIREBASE_API_KEY` | `apiKey` de la app web (pública) |
| `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN` | `authDomain` de la app web |
| `FIREBASE_CLIENT_EMAIL` | `client_email` del JSON |
| `FIREBASE_PRIVATE_KEY` | `private_key` del JSON, sin las comillas de los extremos (secreta, marcar Sensitive) |
| `ADMIN_UIDS` | UID de los usuarios que entran al panel, separados por coma |
| `NEXT_PUBLIC_SITE_URL` | dirección final sin barra, por ejemplo `https://equipomatero.com.ar` |
| `MP_ACCESS_TOKEN` | Access Token **de producción** de Mercado Pago (secreta) |
| `MP_WEBHOOK_SECRET` | clave secreta de las notificaciones de Mercado Pago (secreta) |
| `NEXT_PUBLIC_META_PIXEL_ID` | opcional, ID del píxel de Meta |
| `ANDREANI_USER`, `ANDREANI_PASSWORD`, `ANDREANI_CONTRACT`, `ANDREANI_CLIENT` | opcional, del contrato con Andreani |
| `ANDREANI_ENV` | `produccion` cuando Andreani habilite; si no, usa su ambiente de pruebas |
| `CORREO_AR_USER`, `CORREO_AR_PASSWORD`, `CORREO_AR_CUSTOMER_ID` | opcional, de la cuenta MiCorreo con API |
| `CORREO_AR_ENV` | `produccion` cuando el Correo habilite |

4. Deploy (las variables nuevas se aplican recién en el siguiente deploy). Si después cambia el dominio, actualizar `NEXT_PUBLIC_SITE_URL` y la URL de notificaciones de Mercado Pago.

## 3. Primer administrador

En Firebase, **Authentication > Usuarios > Agregar usuario** con el email y una clave del dueño. Copiar su **UID** a `ADMIN_UIDS` en Vercel y volver a desplegar. (Alternativa por consola: `node --env-file=.env.local scripts/crear-admin.mjs dueno@equipomatero.com "una-clave-segura"`, que crea el usuario y lo habilita en la colección `admins`.)

Entrar a `/admin` y completar **Ajustes** (WhatsApp, Instagram, transferencia, retiro, dirección de despacho) y **Envíos** (provincias habilitadas y precios). Después cargar los productos con sus fotos. La tienda arranca vacía: no trae productos.

## 4. Mercado Pago

1. En mercadopago.com.ar/developers > **Tus integraciones**: crear una aplicación (Checkout Pro) con la cuenta de Equipo Matero.
2. Copiar el **Access Token de producción** a `MP_ACCESS_TOKEN`.
3. **Webhooks / Notificaciones**: URL `https://<dominio>/api/mp/webhook`, evento **Pagos**. Copiar la clave secreta a `MP_WEBHOOK_SECRET`.
4. Probar una compra real chica y devolverla desde Mercado Pago.

Sin `MP_ACCESS_TOKEN` la tienda funciona igual con transferencia (si está activada en Ajustes) y no ofrece Mercado Pago.

## 5. Andreani y Correo Argentino (cuando haya cuenta)

Las dos integraciones están programadas pero se prueban recién con credenciales reales:

- **Andreani**: requiere contrato comercial. Andreani entrega usuario, contraseña, número de contrato y código de cliente, primero para su ambiente de pruebas. Con eso: cargar las variables, en **Envíos** elegir "Cotizar con Andreani", hacer un pedido de prueba y en el panel tocar **Generar envío con Andreani** y **Descargar etiqueta**. Las rutas usadas (`/login`, `/v1/tarifas`, `/v2/ordenes-de-envio`, `/v2/ordenes-de-envio/{n}/etiquetas`, `/v2/envios/{n}/trazas`) hay que confirmarlas con la documentación que manda Andreani junto con el contrato.
- **Correo Argentino**: cuenta MiCorreo con acceso a la API (se pide al Correo). Con usuario, contraseña y `customerId`: cotiza (`/rates`) y da de alta el envío (`/shipping/import`). La etiqueta y el número de seguimiento final se imprimen desde el panel web de MiCorreo; cargá el número en el pedido para que el cliente lo vea. Confirmar el formato de medidas con la documentación del Correo.
- Si el operador no responde, la tienda usa la tarifa por provincia para no frenar ventas.

## Dominio

Comprar el dominio (por ejemplo en NIC Argentina), agregarlo en Vercel (**Settings > Domains**) y cargar los registros DNS que indique Vercel.
