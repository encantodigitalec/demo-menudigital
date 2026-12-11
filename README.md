# Menús digitales

Catálogo rápido y responsive para restaurantes, con un carrito por negocio y pedido preparado para WhatsApp. La demo genérica está en `/demo-menudigital/demo/`.

## Ejecutar

Requiere Node.js **22.23.4 o superior** y npm **9.6.5 o superior**.

```sh
npm ci
npm run dev
```

Usa la dirección que muestra Astro. Para probar desde otro dispositivo en la misma red, inicia con `npm run dev -- --host` y abre la dirección de red que informa Astro.

## Comprobar

```sh
npm run validate
npm run check
npm test
npx playwright install chromium firefox webkit
npm run test:e2e
```

Las pruebas de navegador levantan un servidor de desarrollo. Para reutilizar uno existente, define `MENU_TEST_URL` con su URL base, incluida la barra final. Puedes usar Google Chrome instalado con `MENU_CHROME_CHANNEL=chrome`.

## Configurar y publicar

- [Configurar otro negocio](docs/CONFIGURACION_CLIENTES.md).
- [Preparar alojamiento estático y generar QR](docs/DESPLIEGUE.md).
- [Procedencia de imágenes y condiciones de uso](docs/IMAGENES_Y_LICENCIAS.md).
- [Implementación, pruebas, capturas y pendientes](docs/IMPLEMENTACION.md).
