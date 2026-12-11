# Alojamiento estático y códigos QR

## Publicar la demo en GitHub Pages

En **Settings → Pages → Build and deployment → Source**, selecciona **GitHub Actions**. Cada push a `main` valida la configuración, comprueba los tipos, ejecuta las pruebas unitarias y publica el sitio estático. La portada queda en `https://encantodigitalec.github.io/demo-menudigital/` y el menú en `https://encantodigitalec.github.io/demo-menudigital/demo/`. [Guía oficial de Astro para GitHub Pages](https://docs.astro.build/es/guides/deploy/github/).

## Preparar la publicación

Cuando se autorice el build, ejecuta `npm ci`, `npm run validate`, `npm run check`, `npm test` y `npm run build` con Node.js 22.23.4 o superior. Astro genera el sitio en `dist/`. `npm run preview` sirve ese artefacto localmente. El menú usa HTML, CSS, JavaScript e imágenes estáticas y puede alojarse en el mismo dominio con una ruta por cliente. [Rutas estáticas de Astro](https://docs.astro.build/en/guides/routing/).

La ruta base predeterminada es `/demo-menudigital`. Para un sitio montado en `https://menus.example.com/cartas/`, define `MENU_BASE=/cartas` **antes** del build y de cualquier prueba con `dev` o `preview`. En PowerShell usa `$env:MENU_BASE = '/cartas'`. Configura el alojamiento para servir el contenido de `dist/` bajo `/cartas/` y resolver los `index.html` de cada directorio. Para servir en la raíz del dominio, usa `MENU_BASE=/`. [Referencia de base de Astro](https://docs.astro.build/en/reference/configuration-reference/#base).

Después de desplegar, abre la ruta base y una ruta de cliente con y sin `?mesa=05`. Comprueba los recursos y el flujo de pedido en los dispositivos del negocio. Para revisar WhatsApp de extremo a extremo, usa un número autorizado y solicita confirmación humana del mensaje.

## Opciones de alojamiento

- **Cloudflare Pages.** Acepta `npm run build` con salida `dist`. Compara límites de despliegues, archivos y dominios, y confirma las condiciones del plan aplicable al proyecto comercial antes de contratar. [Configuración de build](https://developers.cloudflare.com/pages/configuration/build-configuration/) · [Límites de Pages](https://developers.cloudflare.com/pages/platform/limits/) · [Condiciones del servicio](https://www.cloudflare.com/terms/).
- **Netlify.** Permite publicar la misma salida. Evalúa consumo de créditos, topes y condiciones del nivel gratuito o de pago antes de elegir. [Configuración para Astro](https://docs.netlify.com/build/frameworks/framework-setup-guides/astro/) · [Precios por créditos](https://docs.netlify.com/manage/accounts-and-billing/billing/billing-for-credit-based-plans/credit-based-pricing-plans/) · [Acuerdo de autoservicio](https://www.netlify.com/pdf/self-serve-subscription-agreement.pdf).
- **Hosting estático del negocio.** Puede servir `dist/` bajo el dominio que ya administra, con HTTPS y archivos de índice por directorio. El costo y la operación dependen del contrato y el proveedor.
- **GitHub Pages.** Sus límites excluyen el hosting gratuito para negocios en línea o sitios principalmente orientados a facilitar transacciones comerciales. Para este menú comercial, evalúa otra opción. [Límites de GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits).

## Generar códigos QR

Ejecuta la utilidad local con la URL pública estable y el slug correcto. Un ejemplo con subruta y dos mesas:

```sh
npm run qr -- https://menus.example.com/cartas/demo/ --out qr-output --mesa 05 --mesa A-2
```

La utilidad crea un SVG general y un SVG por mesa, conserva los ceros a la izquierda y evita sobreescribir archivos. Usa solo la URL para generar el código general. En una prueba local puedes indicar `http://localhost:4321/demo-menudigital/demo/`; ese código abre el sitio en el dispositivo que ejecuta Astro. Genera los QR definitivos una vez fijado el dominio. Antes de imprimir, escanea las muestras, verifica la redirección HTTPS y confirma que se muestra la mesa esperada.
