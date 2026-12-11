# Registro de implementación

Directorio inicial con el plan maestro como único archivo y sin repositorio Git. Entorno Windows, Node.js 26.13.1 y npm 11.20.0. La regla de trabajo prohíbe ejecutar el build después de cambios. Las verificaciones sobre el artefacto de producción quedan pendientes.

## Fase 1 · Arquitectura y configuración

Astro 7.5.0 estático, TypeScript estricto, configuración Zod por negocio y rutas generadas con `getStaticPaths()`. `npm install` creó el lockfile. `npm run validate`, dos pruebas unitarias y `npm run check` pasaron. El servidor de desarrollo respondió 200 en `/` y `/demo/`.

## Fase 2 · Sistema de diseño

Tokens por negocio, componentes de interfaz, tema cálido claro y variante oscura, foco visible, enlace de salto y movimiento reducido. Se eligió la cuadrícula para la demo. En Chrome se comprobó a 320 px el salto al catálogo con Tab y Enter, la ausencia de desborde y el contraste de ambos temas con axe.

## Fase 3 · Catálogo responsive

13 productos en cuatro categorías, con agotado y foto ausente, y dos promociones manuales. Las fotos WebP locales se sirven con tamaños explícitos, `srcset` y carga diferida, con prioridad para la portada. Se verificaron en Chrome 320, 390, 768, 1440 y 1920 px, búsqueda de «SANDWICH», estado vacío, limpieza, ancla sticky, carrusel, fotos y estados. La configuración temporal en lista omitió buscador, promociones, horarios y fotos. Se revisaron capturas de móvil y PC. `npm run validate` y `npm run check` pasaron.

## Fase 4 · Detalle e interacciones

Diálogo nativo y reutilizable, desplazamiento interno, selector de cantidad, nota opcional y acción al pie. La altura toma en cuenta el viewport visual cuando aparece el teclado.

En Chrome se verificaron toque emulado, activación con Enter, cierre con Escape y botón, foco inicial y restaurado, bloqueo y recuperación del scroll, notas, cantidades inválidas, agotados y acción visible a 320 px de altura. `npm run check` pasó. Queda por probar un teclado virtual físico.

## Fase 5 · Carrito

Un estado para el panel y la barra. El botón «+» suma una unidad y el diálogo permite agregar observaciones. Límites de 99 unidades por línea y 200 líneas. Las observaciones de línea se limitan a 200 caracteres. Los precios actuales se calculan en centavos y las diferencias se presentan para aceptación explícita.

Pasaron las cinco pruebas unitarias acumuladas y `npm run check`. Chrome comprobó cálculo de 597 centavos, persistencia tras recarga, edición, eliminación, confirmación de vaciado, foco, agotados y funcionamiento con almacenamiento corrupto o bloqueado. La clave depende del slug. Se prueba aislamiento entre rutas en la fase 7.

## Fase 6 · Checkout y WhatsApp

Modalidades, errores junto a cada campo, datos de contacto en memoria y mensaje de texto. La URL con texto se limita a 1800 caracteres como medida de compatibilidad. Las URL largas ofrecen copiar y pegar, ya que el límite efectivo varía según plataforma. La demo carece de un destinatario configurado y ofrece vista previa y copia.

Pasaron ocho pruebas unitarias acumuladas y `npm run check`. En Chrome se verificaron las tres modalidades, QR `05`, edición de mesa, enfoque de errores, campos exclusivos por modalidad, copia con selección de respaldo, ausencia de destinatario y carrito conservado. Las pruebas unitarias verificaron codificación reversible, longitud y horarios en Guayaquil. [Documentación de WhatsApp](https://faq.whatsapp.com/5913398998672934/).

## Fase 7 · Parametrización y reutilización

La carga de configuraciones e imágenes descubre los clientes por directorio. Los errores de JSON incluyen cliente y archivo, también en la ruta generada.

Pasó la prueba E2E de un segundo cliente temporal, incluida la carga independiente de imágenes, lista y tema oscuro, banner, modalidad única, QR desactivado, horarios en Guayaquil, ubicación, modo informativo y ausencia de controles incompatibles. También se verificó que cambios de precio y disponibilidad bloquean el checkout hasta su resolución, que cada slug retiene su carrito y que una combinación inválida devuelve HTTP 500 y un diagnóstico en el validador. La prueba retiró la configuración temporal al terminar.

## Fase 8 · Optimización y pruebas

Las variantes de imagen se limitan a la resolución del original. Los diálogos respetan el movimiento reducido y restauran el foco al catálogo si el disparador dejó de estar disponible.

Se probaron los anchos de 320, 375, 390, 768, 1024, 1440 y 1920 px, teclado, Escape, foco, lectura sin JavaScript, texto al 200 % y acción visible a 320 px de altura. Se corrigió el espacio vertical del diálogo en la combinación de texto ampliado y poca altura. axe no detectó infracciones en el catálogo ni en el diálogo de producto en el perfil de Chrome usado. La navegación comprobó respuestas HTTP y errores inesperados de consola.

### Medición en desarrollo

Tres cargas de `/demo/` el 11 de diciembre de 2026. Windows, Google Chrome 158.0.8127.108, perfil Pixel 7, caché del navegador desactivada, CPU a 4× de ralentización, 150 ms de latencia, 1,6 Mbps de bajada y 0,75 Mbps de subida. La interfaz reserva desde el HTML el espacio del buscador, el carrito de escritorio y las acciones de tarjetas. El salto observado de 0,083 en la muestra inicial desapareció en las tres mediciones posteriores.

| Métrica | Resultado en desarrollo |
|---|---|
| LCP | 2584, 2472 y 2480 ms. Mediana de 2480 ms. |
| CLS | 0 en las tres cargas. |
| Transferencia inicial | 864 826 bytes incluidos los recursos de desarrollo. Las imágenes sumaron 283 670 bytes. |
| Interacción | 56–136 ms en tres secuencias de agregar, abrir carrito y continuar. |
| Renderizado externo | Cero solicitudes a otros orígenes en las tres cargas. |

Una de las tres cargas superó 2,5 s. El servidor de desarrollo sirve módulos y recursos de depuración, y su transferencia no valida el presupuesto de 500 KB comprimidos en producción. Las duraciones observadas de interacción son medidas de laboratorio. Quedan pendientes Lighthouse, TBT, INP de campo y la verificación del artefacto estático. [Referencia de LCP y métricas de interacción](https://web.dev/articles/vitals).

### Resultado de las pruebas

- `npm ci --no-audit` reinstaló las dependencias del lockfile. Tras la última corrección, `npm run validate`, `npm test` y `npm run check` pasaron. Resultado de lógica de 8 pruebas aprobadas y verificación de tipos con 0 errores, advertencias o sugerencias en 49 archivos. `npm audit` reportó cero vulnerabilidades en la instalación.
- `npm run test:e2e` comprobó 18 combinaciones de escenario y perfil bajo `/cartas/`. La primera pasada dejó 17 aprobadas y detectó una carrera de foco en Firefox al actualizar el carrito. Después de corregirla, `npm run test:e2e -- --grep "detalle accesible"` aprobó las cinco repeticiones del flujo de edición y vaciado. Las 12 omisiones deliberadas de la pasada completa corresponden a comprobaciones específicas de Chrome.
- Perfiles ejecutados en Windows con Chrome 158, Firefox 162 y WebKit 27.2. También se ejecutaron Chromium con emulación Pixel 7 y WebKit con emulación iPhone 13. Para esta ejecución se usó Chrome instalado y `npx playwright install firefox webkit`.

## Fase 9 · Documentación y publicación

Se completaron el arranque, la guía de configuración, la guía de hosting estático, la procedencia de las imágenes y la utilidad local de QR. Se generó y decodificó por software una muestra general y dos muestras de mesa, `05` y `A-2`, con Sharp y jsQR 1.4.0 instalado fuera del proyecto. Se verificó el rechazo de un código inválido, HTTP público y sobreescritura. Las muestras se eliminaron después de probarlas.

Se comprobó en desarrollo `MENU_BASE=/cartas` con navegación desde el índice, imágenes y favicon bajo la subruta, pedido de mesa y copia al portapapeles. El texto del portapapeles coincide con la revisión tras normalizar los saltos de línea de Windows. También se comprobó la vista horizontal a 844 × 390 px.

[Catálogo en escritorio](capturas/demo-escritorio.jpg) · [Catálogo en móvil](capturas/demo-movil.jpg) · [Revisión del pedido en móvil](capturas/revision-movil.jpg).

### Dependencias

| Dependencia | Uso |
|---|---|
| Astro 7.5.0 | Rutas y salida estática, integración de imágenes mediante Sharp. |
| Zod 4.6.7 | Contratos y mensajes de validación de los catálogos. |
| TypeScript 5.9.3, `@astrojs/check` 0.9.12 y `@types/node` 22.20.8 | Comprobación estricta de código y plantillas. Las pruebas de lógica usan `node:test`. |
| Playwright 1.66.0 y axe-core 4.14.1 | Flujos de navegador, emulación de dispositivos y revisión automática de accesibilidad. |
| qrcode 1.5.4 | Generación de QR en SVG desde la utilidad local. |

Se fijó `css-what` 8.1.0 dentro de `svgo` para cerrar avisos del árbol de Astro. Se comprobó la optimización del SVG del proyecto con la dependencia fijada. [Aviso y versión corregida](https://github.com/advisories/GHSA-4x64-245j-54h4).

### Pendientes de publicación

La regla «Never build after changes» dejó pendientes `npm run build`, `npm run preview`, el artefacto `dist/` y sus métricas. La prueba de subruta se hizo con `npm run dev`. Quedan pendientes pruebas físicas en iPhone y Android, el flujo real de WhatsApp con un número autorizado, y los QR definitivos para la URL pública. La preparación quedó local.
