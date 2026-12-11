# Configuración de clientes

Copia `src/clients/demo/` en `src/clients/<slug>/` y cambia `business.slug` para que coincida con el nombre de la carpeta. Usa minúsculas, números y guiones simples. Ejecuta `npm run validate` para revisar los cuatro archivos. Astro descubre el cliente y publica la ruta `/<slug>/` bajo la base elegida. Cada cambio publicado del catálogo requiere generar nuevamente los archivos estáticos.

| Archivo | Datos |
|---|---|
| `business.json` | `slug`, `locale`, `currency`, `timeZone` y, cuando existan, nombre, descripción, logo, portada, texto alternativo, WhatsApp, dirección, enlace de ubicación y horario. Usa `demo: false` para un cliente real. |
| `theme.json` | `mode` en `light` o `dark`, `palettes` con colores hexadecimales para los dos temas, `layout` en `list` o `grid`, `font` en `system` o `humanist`, radio de 8 a 32 px y sombra `subtle` o `none`. Ajusta `cover.enabled` y `cover.position` en `center`, `top` o `right`. |
| `menu.json` | Categorías y productos con IDs únicos, `order` ascendente y `enabled`. Los productos referencian su categoría con `categoryId`. Define `available: false` para visibilizar un agotado, y registra el precio como `priceCents`, por ejemplo 199 para USD 1,99. Las promociones referencian el producto con `productId` y heredan su precio. El banner usa la primera promoción activa por orden. |
| `settings.json` | `mode` en `informative` o `interactive`, banderas de búsqueda, fotos de catálogo, precios, notas, promociones, horarios y ubicación. `promotionFormat` admite `carousel` o `banner`. Habilita `methods.delivery`, `methods.pickup` y `methods.table` con independencia. Ajusta `deliveryNotice` al mensaje operativo del negocio. |

## Imágenes, ubicación y horario

- Guarda las imágenes del cliente en `images/`. Las referencias usan `images/archivo.webp`, en minúsculas. Se admiten WebP, JPEG, PNG y AVIF. Especifica `imageAlt` en cada producto con foto y `coverAlt` al usar una portada. La bandera `photos` controla el catálogo y el detalle. La portada y el logo tienen configuración independiente.
- Usa un enlace HTTPS sin credenciales en `mapUrl`. Los campos opcionales ausentes se pueden omitir.
- `hours` es una lista de siete días, lunes primero. Cada día contiene intervalos como `{"start":"12:00","end":"15:00"}`. Usa `[]` en días cerrados y `{"start":"20:00","end":"02:00"}` para cruzar medianoche. `24:00` se admite como cierre. Omite `hours` si el negocio carece de horarios definidos.
- La búsqueda siempre abarca todo el catálogo visible. Las categorías llevan a secciones y se ocultan al quedar sin coincidencias.

## Pedidos

El modo interactivo requiere precios visibles y al menos una modalidad. Permite hasta 99 unidades por línea, 200 líneas, 200 caracteres por observación de producto y 300 por observación general. El botón `+` agrega una unidad. El diálogo permite ajustar la cantidad y añadir observaciones. El carrito usa `menus:v1:<slug>:cart` y guarda líneas y referencias de precios para la reconciliación. Los campos personales del pedido se mantienen en memoria durante la visita.

Configura `whatsapp` con 8 a 15 dígitos internacionales, sin `+`, espacios ni separadores, y verifica que el negocio autorice el uso del número. Cuando se omite, la revisión ofrece copiar el mensaje, como en la demo.

Activa `tableQr` solo para menús interactivos que aceptan mesa. `?mesa=05` preselecciona la modalidad mesa y rellena el campo editable. Los códigos admiten hasta diez letras, números o guiones y empiezan con letra o número. El código indica el contexto del pedido y puede editarse.

La configuración es pública. Usa datos comerciales aprobados y mantén credenciales, claves y otros secretos fuera de estos archivos.
