# Plan maestro de implementación — MVP de menús digitales

**Destinatario:** Codex (VS Code)  
**Objetivo:** implementar un MVP funcional, atractivo, rápido y responsive para restaurantes con comida rápida, platos a la carta y postres.  
**Alcance:** catálogo estático configurable, selección de productos, carrito y preparación de pedidos por WhatsApp, sin backend ni base de datos.

## 1. Instrucciones de ejecución para Codex

- Inspeccionar primero el directorio actual, Git, Node.js y los archivos existentes. Si está vacío, inicializar el proyecto; si contiene código útil, preservarlo e integrarlo. No eliminar archivos ajenos ni sobrescribir cambios del usuario.
- Ejecutar las fases en orden, implementando código real y verificando cada criterio de aceptación antes de avanzar. No limitarse a generar ejemplos o documentación.
- Consultar la documentación oficial correspondiente a las versiones instaladas; usar versiones estables compatibles, registrar versiones y conservar el lockfile. No asumir una versión concreta sin verificarla.
- Utilizar npm, Astro con salida estática, TypeScript estricto, HTML semántico y CSS nativo. No incorporar React, Angular, Tailwind, Bootstrap ni un framework adicional de estado. Usar dependencias pequeñas solo si justifican una necesidad (por ejemplo, validación de esquemas, QR y pruebas).
- No instalar servicios de pago, crear cuentas, publicar repositorios ni modificar infraestructura externa sin autorización. Preparar el despliegue y documentarlo.
- Mantener el proyecto fácil de ejecutar en un equipo con recursos limitados. Evitar Docker, procesos de fondo innecesarios y herramientas duplicadas.
- Resolver detalles menores con los valores propuestos en este documento, registrar decisiones y no inventar datos comerciales reales. Detenerse únicamente ante impedimentos técnicos reales o acciones destructivas que requieran autorización.
- Al finalizar cada fase ejecutar las comprobaciones pertinentes, registrar resultados y pendientes en `docs/IMPLEMENTACION.md`. No afirmar que una prueba pasó si no se ejecutó.

## 2. Decisiones de producto

| Aspecto | Definición |
|---|---|
| Experiencia | Estilo Delivery, Mobile First, visualmente atractivo y rápido |
| Dispositivos | Teléfonos, tablets y computadoras |
| Catálogo | Comida rápida, platos a la carta, postres; bebidas y promociones opcionales |
| Identidad | Demo genérica, sin nombre comercial, logo inventado ni datos de un restaurante real |
| Distribución | Lista horizontal o cuadrícula, configurable por restaurante y adaptable al ancho disponible |
| Detalle | Bottom Sheet en móvil; diálogo centrado en tablet/computadora |
| Encabezado | Portada compacta; priorizar acceso al catálogo |
| Tarjetas | Bordes redondeados, sombras sutiles y fotos gastronómicas |
| Promociones | Carrusel manual; banner fijo como alternativa configurable; sección desactivable |
| Temas | Claro y oscuro configurables por negocio |
| Personalización de pedido | Cantidades y observaciones; sin extras ni variantes avanzadas |
| Modalidades | Domicilio, retiro y mesa, habilitables individualmente |
| Carrito | LocalStorage aislado por restaurante |
| Comercialización | Menú informativo o interactivo, configurable |
| Publicación | Un sitio estático, rutas independientes por negocio |
| Domicilio | Costo por confirmar por WhatsApp |
| Horarios | Estado abierto/cerrado automático; consultar menú siempre; no bloquear pedidos automáticamente |
| Integración | Enlace de WhatsApp con mensaje prellenado; confirmación humana |
| Infraestructura | Sin base de datos, backend ni servicios obligatorios de pago |

### Límites del MVP

No implementar administración web, autenticación, pagos, historial de pedidos, inventario en tiempo real, seguimiento de entregas, notificaciones, extras complejos, analítica comercial, impresión de comandas ni una plataforma SaaS. Diseñar interfaces modulares para poder evolucionar a estas funcionalidades sin construirlas ahora. No simular que WhatsApp confirma el envío o que el restaurante recibe el pedido automáticamente.

## 3. Arquitectura y estructura de carpetas

Un solo núcleo de código genera páginas estáticas a partir de archivos de configuración independientes. No duplicar componentes por restaurante. Cada cliente queda identificado mediante un `slug` estable y único. Usar `getStaticPaths()` de Astro para generar las rutas durante el build. La edición de un catálogo implica reconstruir y publicar; no existe actualización remota en tiempo real.

```text
menus-digitales/
├── astro.config.mjs
├── package.json
├── package-lock.json
├── tsconfig.json
├── src/
│   ├── pages/
│   │   ├── index.astro
│   │   └── [slug]/index.astro
│   ├── layouts/
│   │   ├── BaseLayout.astro
│   │   └── MenuLayout.astro
│   ├── components/
│   │   ├── business/       # portada, información, horarios, pie
│   │   ├── catalog/        # búsqueda, categorías, promociones, tarjetas
│   │   ├── product/        # detalle y selector de cantidad
│   │   ├── cart/           # barra móvil, panel escritorio, resumen
│   │   ├── checkout/       # modalidades, formulario, revisión
│   │   └── ui/             # botones, iconos, diálogo, estados vacíos
│   ├── core/
│   │   ├── config/         # carga y validación de configuración
│   │   ├── catalog/        # búsqueda, filtros y disponibilidad
│   │   ├── cart/           # estado, operaciones, persistencia
│   │   ├── pricing/        # operaciones monetarias
│   │   ├── checkout/       # reglas y validación de pedido
│   │   └── hours/          # cálculo de estado comercial
│   ├── integrations/
│   │   └── whatsapp.ts
│   ├── scripts/            # controladores DOM e inicialización
│   ├── styles/             # tokens, base, componentes, responsive, temas
│   ├── types/              # contratos TypeScript
│   └── clients/
│       └── demo/
│           ├── business.json
│           ├── theme.json
│           ├── menu.json
│           ├── settings.json
│           └── images/     # fotos importables y optimizables por Astro
├── public/
│   └── icons/              # recursos estáticos comunes
├── scripts/                # utilidades de validación y QR
├── tests/                  # unitarias, integración y E2E
├── docs/
│   ├── IMPLEMENTACION.md
│   ├── CONFIGURACION_CLIENTES.md
│   ├── IMAGENES_Y_LICENCIAS.md
│   └── DESPLIEGUE.md
└── README.md
```

La estructura es orientativa: si Astro exige una variante de ubicación para importar imágenes o configuraciones, ajustarla manteniendo la separación de responsabilidades. Los archivos de configuración son públicos por naturaleza; nunca guardar claves, secretos o credenciales en ellos.

### Rutas

- `/`: acceso simple a la demo, sin construir una landing comercial completa.
- `/demo/`: menú de demostración genérico.
- `/<slug>/`: futuros clientes generados desde sus configuraciones.
- `/<slug>/?mesa=05`: contexto de mesa por QR.
- Respetar la ruta base de despliegue (incluido alojamiento en subdirectorios). No hardcodear rutas absolutas a recursos.

## 4. Contratos de configuración

Definir tipos TypeScript y validación de los JSON durante el build. Dar mensajes de error claros con cliente, archivo y campo. Evitar valores comerciales escritos directamente dentro de los componentes.

| Archivo | Campos previstos |
|---|---|
| `business.json` | slug, nombre opcional, logo opcional, portada, descripción, teléfono WhatsApp opcional, dirección opcional, enlace de ubicación opcional, zona horaria, moneda, horarios |
| `theme.json` | modo claro/oscuro, paleta de ambos temas, tipografía, radios, sombras, distribución lista/cuadrícula, opciones de portada |
| `menu.json` | categorías, productos, promociones, orden, disponibilidad y referencias a imágenes |
| `settings.json` | modo informativo/interactivo, buscador, fotos, precios, observaciones, promociones, formato promocional, modalidades, horarios, ubicación, opciones de QR y aviso de domicilio |

### Modelo de catálogo

- Categoría: `id`, `name`, `order`, `enabled`, imagen/icono opcional.
- Producto: `id`, `categoryId`, `name`, `description`, `priceCents`, `image`, `imageAlt`, `available`, `enabled`, `order`, `featured`.
- Promoción: referencia a un producto real del catálogo (un combo puede ser un producto), título opcional, imagen, orden y estado. No duplicar precios ni inventar descuentos.
- Validar IDs únicos, referencias existentes, precios enteros no negativos, rutas de imágenes y coherencia entre flags. Si el modo interactivo está activo, los precios deben ser visibles y existir al menos una modalidad de pedido.
- Moneda demo: USD, formato local `es-EC`, zona horaria `America/Guayaquil`; parametrizables. Valores de demostración, no datos de un negocio real.
- Horarios: por día de la semana, intervalos múltiples, días cerrados y franjas que cruzan medianoche. Si faltan horarios, no inventar estado de apertura.
- Permitir nombre/logo/dirección/WhatsApp ausentes en demo. Omitir los elementos vacíos; nunca mostrar `undefined`, iconos rotos ni números falsos.

### Catálogo demo

Utilizar textos descriptivos genéricos e imágenes gastronómicas, sin marca comercial. Incluir suficientes productos de comida rápida (hamburguesas, papas, hot dogs o alitas), platos a la carta (por ejemplo, pollo a la plancha o churrasco) y postres (por ejemplo, brownie o helado), además de bebidas opcionales. Los nombres de platos y precios necesarios para comprobar el carrito son únicamente datos de prueba, no una carta comercial aprobada. Identificar la página como demostración con discreción. Incluir al menos un producto agotado, una promoción, un producto sin foto para validar el fallback y varias categorías. Propuesta de volumen: 12–18 productos, ajustable sin afectar arquitectura.

## 5. Sistema de diseño UX/UI

### Dirección visual

Estilo Delivery moderno: fotografías protagonistas, jerarquía clara, superficies limpias, precio y acción fáciles de encontrar. Evitar una portada gigante, decoración excesiva, apariencia de PDF, textos diminutos y animaciones invasivas. Inspirarse en patrones de apps de pedidos, sin copiar marcas ni interfaces propietarias.

### Tokens y temas

- Variables CSS para fondo, superficie, texto, texto secundario, acento, contraste del acento, borde, éxito/error, espaciado, radios, sombras y capas.
- Base demo propuesta (no identidad definitiva): fondo claro cálido `#F8F7F4`, superficie `#FFFFFF`, texto `#202124`, acento terracota oscuro `#B94718`; tema oscuro con fondo `#151515`, superficie `#222222`, texto `#F5F5F5` y acento cálido ajustado al contraste. Comprobar contraste antes de cerrar.
- Tipografía sans serif de sistema o una sola familia local optimizada; no depender de fuentes remotas. Texto principal de aproximadamente 16 px y títulos jerarquizados.
- Usar SVG consistentes, no emojis como iconos principales. Botón de WhatsApp identificable, con texto explícito y contraste adecuado.
- Escala de espaciado de 4/8 px; tarjetas con radios aproximados de 12–16 px, sombras discretas; ajustar según evaluación visual.
- Tema definido por negocio, sin obligar a implementar un selector de tema para el usuario final.

### Orden de pantalla

1. Portada compacta con fotografía gastronómica; logo y nombre únicamente si existen.
2. Información comercial breve: horario, estado y ubicación si están habilitados y configurados.
3. Buscador instantáneo.
4. Categorías horizontales sticky, con categoría activa y acceso a todas.
5. Promociones opcionales.
6. Catálogo organizado por categorías.
7. Carrito accesible en modo interactivo.
8. Pie de página con información disponible, sin marca inventada.

### Diseño responsive

Usar CSS Grid, Flexbox, `clamp()`, tamaños fluidos y media queries. Los umbrales son propuestas de implementación, no obligaciones rígidas si el contenido necesita ajustes.

| Elemento | Móvil (<768px) | Tablet (768–1023px) | Computadora (≥1024px) |
|---|---|---|---|
| Portada | Compacta, aprox. 120–160 px | Mediana | Panorámica, contenida |
| Categorías | Scroll horizontal táctil | Horizontal | Horizontal, accesible con teclado |
| Lista | 1 columna | 1–2 columnas | Hasta 2 columnas |
| Cuadrícula | 2 columnas si caben; 1 en pantallas estrechas | 2–3 | 3–4 según ancho real |
| Detalle | Bottom Sheet | Diálogo centrado | Diálogo centrado |
| Carrito | Barra inferior fija | Barra inferior | Panel lateral sticky, si hay espacio |

- Contenedor de escritorio con ancho máximo aproximado de 1440 px; área del catálogo y panel de carrito proporcionados. Si el panel reduce excesivamente el espacio, usar comportamiento compacto.
- En móviles contemplar `env(safe-area-inset-bottom)`, barras del navegador, teclado virtual, orientación horizontal y altura dinámica. Añadir espacio inferior al contenido para que el carrito no tape productos.
- No introducir scroll horizontal de toda la página. El único desplazamiento horizontal intencional será el de categorías y carrusel.
- Probar desde 320 px hasta 1920 px; el diseño debe seguir funcionando al ampliar texto y al usar teclado.

## 6. Especificación de componentes

### Encabezado y estado comercial

Portada con proporción reservada para impedir saltos. Mostrar campos opcionales solo si existen. Calcular abierto/cerrado con zona horaria del restaurante y actualizar al volver a la pestaña y periódicamente mientras esté visible. Si está cerrado, mostrar aviso de que el pedido será confirmado por el negocio; no impedir navegar ni enviar solicitudes. El horario es orientativo: no implica disponibilidad real.

### Categorías y buscador

- Navegación por anclas o filtrado coherente: propuesta, mostrar catálogo agrupado, con acceso por anclas y resaltado de la sección visible. Al buscar, filtrar productos y ocultar grupos vacíos; ofrecer limpiar búsqueda. Si se combina con categoría, definir claramente el alcance y permitir volver a todas.
- Búsqueda insensible a mayúsculas y acentos, por nombre y descripción. Sin solicitudes de red ni recargas.
- Sticky sin cubrir títulos: compensar altura con `scroll-margin` y respetar movimiento reducido.
- Indicador visible de categoría activa, foco de teclado y desplazamiento horizontal natural.

### Promociones

Carrusel manual con CSS scroll-snap, sin reproducción automática ni librería pesada; controles cuando sean útiles. Banner fijo alternativo. Al seleccionar una promoción en modo interactivo, abrir el detalle del producto asociado. Si no existen promociones, omitir la sección y su espacio.

### Tarjetas

Lista: texto, precio y acción con fotografía lateral cuadrada. Cuadrícula: fotografía superior, título, descripción breve, precio y acción. Limitar descripción visualmente sin perder acceso a su contenido completo. Mantener dimensiones estables con `aspect-ratio` y `object-fit: cover`.

- Tocar la tarjeta abre el detalle. Usar controles semánticos sin botones anidados; evitar dobles activaciones.
- Botón `+`: para productos disponibles sin observaciones, añadir una unidad directamente; el detalle permite cantidades y notas. Si se prefiere consistencia visual, el botón puede abrir el detalle, pero registrar la decisión y probarla.
- Producto agotado: visible con indicación clara, acción de agregar desactivada. Producto deshabilitado: no se muestra.
- Imagen ausente o fallida: placeholder local neutro, sin romper diseño.
- Modo informativo: ocultar acciones de pedido, carrito y checkout; el detalle sigue mostrando información y precio solo si corresponde.

### Detalle de producto

Bottom Sheet móvil con imagen, título, descripción completa, precio, selector de cantidad, observación opcional y botón `Agregar · $X.XX`. En pantallas amplias, diálogo centrado. Usar `<dialog>` o implementación accesible equivalente, con foco inicial, contención del foco, Escape, cierre explícito, restauración del foco y bloqueo de scroll de fondo. No depender de gestos para cerrar. Si se edita un producto del carrito, guardar los cambios en la línea correspondiente. Las notas se muestran como texto, nunca HTML.

### Carrito

En móvil, barra inferior visible solo cuando hay productos: cantidad total, importe y `Ver pedido`. En escritorio, panel lateral persistente cuando el espacio lo permite, con estado vacío discreto. Resumen con foto pequeña opcional, productos, cantidades, notas, subtotales, eliminar y continuar. Permitir vaciar con confirmación. Mantener el usuario en contexto al cerrar el carrito. No duplicar estado entre componentes.

### Microanimaciones

Transiciones de aproximadamente 120–250 ms: confirmación al agregar, cambio de cantidad, entrada/salida de diálogo y cambio de categoría. Preferir opacity/transform; respetar `prefers-reduced-motion`. No usar preloader artificial, video de fondo, autoplay ni animaciones que retrasen el acceso al menú.

## 7. Motor de carrito y reglas de negocio

Implementar funciones puras, separadas de DOM y almacenamiento. Modelo propuesto: `CartLine { lineId, productId, quantity, note }`; resolver nombre/precio/disponibilidad contra catálogo actual. Guardar versión de esquema y slug con las líneas. No almacenar datos personales del checkout en LocalStorage.

- Cantidad entera positiva; límite configurable o constante documentada (propuesta: 99 por línea). Restar a cero elimina o solicita confirmación según contexto; no admitir cantidades negativas.
- Un mismo producto con observación equivalente (trim) acumula cantidades; observaciones diferentes generan líneas independientes. Preservar el texto original normalizado para el mensaje. Limitar longitud razonable de observaciones (propuesta: 200 caracteres por producto y 300 generales).
- Calcular subtotales y total en centavos enteros. Formatear solo al presentar mediante `Intl.NumberFormat`. No sumar importes de punto flotante.
- Clave de almacenamiento: `menus:v1:<slug>:cart`. Cargar con validación y tolerancia a JSON corrupto, cuota agotada o almacenamiento deshabilitado; si falla, continuar en memoria y avisar sin bloquear la compra.
- Al restaurar, reconciliar productos con catálogo actual: actualizar precios, señalar cambios y productos no disponibles, impedir checkout hasta resolverlos. No confiar en precios guardados por el navegador.
- El carrito persiste tras recargar y es independiente por restaurante. Si se implementa sincronización entre pestañas, evitar bucles y documentarla; no es esencial.
- No borrar al abrir WhatsApp. Permitir que el usuario vacíe el carrito explícitamente.
- Estado vacío: CTA para volver al menú, sin botón de envío activo.
- Precios y pedidos son calculados del lado cliente y pueden alterarse; el negocio debe verificar el pedido. No afirmar que son transacciones verificadas.

## 8. Checkout y WhatsApp

### Flujo

Catálogo → carrito → modalidad habilitada → datos mínimos → revisión → abrir WhatsApp. Si solo existe una modalidad, preseleccionarla. El usuario puede volver sin perder el carrito. No pedir registro ni cuenta.

| Modalidad | Campos |
|---|---|
| Domicilio | Nombre y dirección obligatorios; referencia y nota general opcionales; envío por confirmar |
| Retiro | Nombre obligatorio; nota general opcional; tiempo por confirmar |
| Mesa | Nombre y número de mesa obligatorios; nota general opcional; QR puede prellenar mesa |

- El parámetro `mesa` solo debe prellenar cuando la modalidad mesa está habilitada; validar longitud y caracteres, conservar ceros a la izquierda y permitir corregir. No usarlo como autenticación ni prueba de ubicación. No exponer datos personales en URL.
- Validar campos al continuar, mostrar errores junto al campo, enfocar el primer error y evitar envíos vacíos. Limpiar campos de modalidades anteriores al construir el mensaje (no incluir dirección en retiro/mesa).
- Mostrar subtotal de productos. En domicilio indicar que el costo de envío y total final están pendientes de confirmación; no mostrar un total definitivo que excluya entrega sin aclararlo.
- Generar el mensaje como texto plano; codificar con `encodeURIComponent` en `https://wa.me/<numero>?text=<mensaje>`. Validar teléfono internacional en dígitos sin `+`, espacios ni guiones; no crear enlaces con números ficticios.
- Abrir por acción explícita del usuario; WhatsApp solo prepara el mensaje y el usuario debe enviarlo. Mostrar aviso de que el restaurante debe confirmar disponibilidad, precio, pago y entrega. No mostrar un estado falso de pedido enviado.
- Si WhatsApp no está configurado (demo), ofrecer vista previa y copiar mensaje mediante acción explícita, con fallback seleccionable si clipboard falla. Deshabilitar envío real y explicar el motivo discretamente. Permitir verificar integración real posteriormente con un número autorizado.
- Si el mensaje se vuelve demasiado largo, ofrecer copiarlo y un enlace sin texto para que pueda pegarse manualmente; documentar que los límites varían entre plataformas.

### Ejemplo de formato (datos de prueba)

```text
NUEVO PEDIDO
Cliente: [nombre]
Modalidad: Domicilio
Dirección: [dirección]
Referencia: [si existe]

DETALLE
2 × Hamburguesa clásica — $7.00
  Observación: Sin cebolla
1 × Brownie — $2.50

Subtotal productos: $9.50
Envío: Por confirmar
Total final: Por confirmar
Observaciones generales: [si existen]

Por favor confirmar disponibilidad, valor final y tiempo de entrega.
```

Adaptar encabezado y campos a modalidad; omitir vacíos. Evitar duplicar subtotal por línea o incluir información irrelevante. Las cantidades y valores del ejemplo no son precios comerciales.

## 9. Fotografías, iconos y rendimiento

- Usar fotografías de comida rápida, platos a la carta y postres de calidad consistente; luz natural o de estudio, encuadre atractivo, sin marcas ni textos incrustados. Utilizar imágenes propias, con licencia verificable o recursos de demostración permitidos. Registrar fuente, autor y licencia en `docs/IMAGENES_Y_LICENCIAS.md`. Si no hay acceso a fuentes verificables, usar placeholders locales y dejar constancia; no fingir que se descargaron fotos.
- Guardar recursos localmente; generar variantes WebP/AVIF mediante la integración de imágenes de Astro cuando sea posible. Usar `srcset`, `sizes`, dimensiones y proporciones explícitas. Cargar de inmediato únicamente imagen principal visible, lazy load para las demás. No precargar todo el catálogo.
- Evitar llamadas de red a terceros para renderizar el menú. Solo navegar a WhatsApp o mapas por acción del usuario. No usar mapas embebidos de carga automática.
- Mantener CSS y JS pequeños; no enviar datos duplicados innecesariamente. Renderizar catálogo en HTML estático; JavaScript solo para búsqueda, navegación dinámica, carrito, diálogos, horario y checkout. El catálogo debe ser legible aunque falle JS; mostrar aviso si pedidos no funcionan.
- Objetivos medibles (no resultados garantizados): Lighthouse móvil ≥90, LCP ≤2.5 s, INP ≤200 ms, CLS ≤0.1 y transferencia inicial comprimida <500 KB en ruta demo. Lighthouse de laboratorio no mide INP real de campo; usar pruebas de interacción y TBT como señal complementaria. Registrar dispositivo, emulación/red, versión y resultados. Si no se alcanzan metas, investigar y documentar causas.
- Accesibilidad: WCAG 2.2 AA como objetivo; contraste normal ≥4.5:1, foco visible, botones táctiles preferentemente ≥44×44 px, textos alternativos, etiquetas de formulario, estados no dependientes solo del color, anuncios `aria-live` moderados para carrito. Probar teclado, zoom y movimiento reducido.
- Seguridad básica: evitar `innerHTML` con contenido de datos/usuario, validar URLs externas y permitir esquemas seguros, no guardar secretos, no registrar direcciones o nombres en consola, no usar rastreadores en el MVP.

## 10. Fases de ejecución y aceptación

### Fase 1 — Arquitectura y configuración

Inicializar Astro estático con TypeScript, scripts npm, configuración por negocio, contratos, validador, rutas, catálogo demo y documentación de arranque. Preparar `npm run dev`, `npm run build`, `npm run preview`, `npm run check` y scripts de test. Añadir `.gitignore`.

**Aceptación:** instalación reproducible con lockfile; build y comprobación de tipos correctos; `/demo/` funciona; datos inválidos fallan con error útil; no hay backend.

### Fase 2 — Sistema de diseño

Implementar tokens CSS, ambos temas, componentes semánticos, iconos, botones, estados, layouts responsive, foco y motion reducido. Definir recursos de demo sin identidad comercial.

**Aceptación:** ambos temas legibles, colores desde configuración, sin desbordamiento a 320 px, navegación por teclado y estructura visual consistente.

### Fase 3 — Catálogo responsive

Construir encabezado, información, buscador, categorías sticky, promociones manuales/banner, lista/cuadrícula y pie. Integrar imágenes optimizadas, estados vacíos y agotados.

**Aceptación:** categorías y búsqueda funcionan sin recarga; lista y cuadrícula se cambian por configuración; secciones deshabilitadas desaparecen sin huecos; pruebas visuales en móvil/tablet/PC.

### Fase 4 — Detalle e interacciones

Construir Bottom Sheet/dialog, selector de cantidad, observaciones, microanimaciones, foco y scroll.

**Aceptación:** apertura/cierre táctil y teclado, notas editables, cantidades válidas, no se pierde foco, no se bloquea scroll tras cierre, teclado móvil no oculta acción principal.

### Fase 5 — Carrito

Implementar funciones puras, persistencia, reconciliación, resumen, barra móvil, panel escritorio, edición, eliminación y estado vacío.

**Aceptación:** cálculos exactos; notas diferentes separan líneas; recarga conserva carrito; otro slug no comparte estado; almacenamiento dañado no rompe página; agotados no se pueden pedir.

### Fase 6 — Checkout y WhatsApp

Implementar modalidades configurables, formulario condicional, QR de mesa, validación, revisión, mensaje codificado y fallback demo. Preparar aviso de horario cerrado.

**Aceptación:** todos los flujos válidos e inválidos funcionan; mesa QR conserva ceros; envío no tiene costo inventado; mensaje contiene únicamente campos aplicables; no se borra carrito ni se simula confirmación; demo no envía a números desconocidos.

### Fase 7 — Parametrización y reutilización

Verificar tema, layout, promociones, fotos, horarios, ubicación, modo informativo/interactivo, modalidades y observaciones. Crear fixture temporal de segundo cliente sin marca para probar aislamiento y generación; no es necesario publicarlo como demo comercial.

**Aceptación:** nuevo cliente se crea copiando/configurando datos e imágenes, sin editar componentes; rutas independientes; configuración inválida se detecta; modo informativo sin controles de compra; horarios funcionan en zona horaria definida.

### Fase 8 — Optimización y pruebas

Optimizar assets, CSS y JS; ejecutar pruebas unitarias e integración, E2E y revisión responsive/accesible. Preferir Vitest para lógica pura y Playwright para flujos si el entorno lo permite; instalar únicamente las dependencias necesarias. Ejecutar Lighthouse sobre build de producción si está disponible.

**Aceptación:** build sin errores, sin errores inesperados en consola, pruebas aprobadas o bloqueos explícitos, objetivos de rendimiento evaluados, sin enlaces rotos ni desplazamiento horizontal accidental.

### Fase 9 — Documentación y preparación de publicación

Completar README, guía de configuración, guía de despliegue, licencias, utilidades QR y registro de ejecución. Preparar hosting estático centralizado con rutas por cliente. Verificar condiciones del proveedor para uso comercial antes de decidirlo; no asumir que GitHub Pages permite alojar cualquier servicio comercial. Documentar alternativas de hosting estático y costos/condiciones a verificar. No publicar sin permiso.

**Aceptación:** otra persona puede instalar, ejecutar, generar build, configurar un cliente y generar QR con la documentación. El artefacto de producción es estático y funciona bajo la base URL elegida.

## 11. Matriz mínima de pruebas

| Caso | Resultado esperado |
|---|---|
| 320, 375, 390, 768, 1024, 1440 y 1920 px | Sin desbordes ni elementos tapados; diseño adaptado |
| Chrome/Edge, Firefox, Safari/iOS y Android | Flujos compatibles; registrar plataformas realmente verificadas |
| Lista/cuadrícula y ambos temas | Cambios por configuración sin romper componentes |
| Búsqueda `hamburguesa` y texto con/sin tildes | Coincidencias correctas; estado vacío recuperable |
| Categorías sticky, carrusel táctil y teclado | Navegación clara, sin tapar títulos |
| 3 × 199 centavos | Total 597 centavos ($5.97) |
| Mismo producto con notas distintas | Líneas independientes |
| Editar cantidad, nota, eliminar y vaciar | Estado y totales coherentes |
| Recargar, JSON corrupto y almacenamiento bloqueado | Persistencia cuando posible; fallback seguro |
| Cambiar de restaurante | Carritos aislados |
| Cambiar precio o disponibilidad tras build | Reconciliación correcta y aviso |
| Producto agotado o foto ausente | Sin compra de agotados; placeholder estable |
| Domicilio/retiro/mesa | Campos correctos y validación correspondiente |
| URL `?mesa=05` y valores inválidos | Prellenado válido; inválidos ignorados o informados |
| Horario abierto/cerrado, medianoche y día cerrado | Estado correcto en zona horaria del negocio |
| Modo informativo y flags deshabilitados | No aparecen controles incompatibles |
| WhatsApp con tildes, saltos, &, # y emojis | Codificación reversible correcta |
| Demo sin teléfono | Vista previa/copiar, sin envío real |
| Volver desde WhatsApp | Carrito conservado |
| Teclado, Escape, foco, zoom y movimiento reducido | Interacciones accesibles |
| Build bajo subruta | Recursos y navegación correctos |

Probar manualmente en iPhone/Safari y Android si hay dispositivos disponibles; no considerar la emulación de navegador equivalente a una prueba física. Registrar cualquier restricción del entorno.

## 12. Entregables finales y definición de terminado

- Código completo del MVP, sin dependencias de backend ni cuentas externas.
- Demo genérica con catálogo, fotos permitidas o placeholders documentados, lista/cuadrícula, temas y flujo de pedido funcional hasta vista previa de WhatsApp.
- Configuración de negocio separada y validada, README y guías de alta de nuevos clientes.
- Utilidad de QR para URL general y mesas (generación local, no servicios externos obligatorios). Generar QR definitivos únicamente cuando exista una URL pública estable; probar escaneo.
- Build estático de producción, scripts de instalación y validación, pruebas y registro de resultados.
- Informe final de Codex con cambios por fase, comandos ejecutados, resultados reales, capturas si se dispone de navegador, dependencias añadidas y justificación, limitaciones y próximos pasos. No presentar métricas no medidas como logradas.

El MVP se considera terminado cuando se puede abrir el menú en un teléfono y computadora, navegar y buscar comida rápida/platos a la carta/postres, agregar productos con cantidades y observaciones, conservar el carrito, elegir modalidad y preparar el mensaje correcto; y cuando la misma plantilla permite configurar otro negocio sin modificar el núcleo.

## 13. Decisiones de implementación propuestas y no comerciales

Los umbrales responsive, paleta de demo, número de productos, nombres genéricos de platos, precios de prueba, límites de cantidad/texto y dependencias de pruebas son valores de partida, no identidad comercial definitiva. El número de WhatsApp, marca, datos de contacto, fotografías finales, hosting comercial y dominio quedan pendientes de datos reales/autorización; no bloquean la construcción del MVP. No ampliar alcance a administración ni base de datos durante esta ejecución.
