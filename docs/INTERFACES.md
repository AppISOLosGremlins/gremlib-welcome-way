# Reto 15: interfaces escalares

## Alcance

La adaptación afecta a la bienvenida, inicio de sesión, registro, recuperación
de contraseña, inicio de cliente y administrador, catálogo y filtros, ficha y
reseñas, perfil, cesta, preparación de pedido, historial, gestión de stock,
panel de accesibilidad, escáner y Gizmo. `/resenar` conserva su redirección a
`/mis-resenas`.

Se conserva el sistema de colores semánticos, los modos de daltonismo, el modo
oscuro, el alto contraste y el texto ampliado. No se modifican los permisos,
la base de datos ni las operaciones de compra y reposición.

## Decisiones de diseño

| Área | Espacio reducido | Espacio amplio |
| --- | --- | --- |
| Bienvenida | Ilustración, texto y acciones en vertical | Ilustración junto al texto y las acciones |
| Acceso y perfil | Cabecera reorganizada, campos y etiquetas que se ajustan | Formulario con anchura limitada para facilitar la lectura |
| Catálogo y reseñas | Una columna; portada y datos con acciones debajo | Varias columnas cuando cabe el contenido |
| Ficha | Portada sobre los datos | Portada junto a los datos |
| Cesta y stock | Lista seguida del resumen; enlace para saltar a reposición | Lista y resumen en dos columnas |
| Preparar pedido | Datos de entrega y resumen apilados | Formulario junto al resumen y su confirmación |
| Escáner | Cámara y entrada manual apiladas | Cámara y entrada manual en paralelo |
| Gizmo | Panel superpuesto que aprovecha la pantalla | Panel lateral de anchura limitada |

La hoja `src/responsive.css`, cargada después de los estilos generales desde
la ruta raíz, concentra las reglas de distribución. Las cuadrículas utilizan
`minmax()` y `auto-fit`; las dimensiones de texto y controles siguen usando
`rem`. Los puntos de cambio principales son 48 y 64 rem. La navegación
inferior mantiene a Gizmo en su posición habitual.

El escáner mantiene su cabecera fuera del área desplazable. La cámara conserva
la proporción del vídeo con `object-fit: contain`, y no es necesario cerrar
la cámara para acceder al ISBN manual. Al abrir el diálogo se enfoca el título
para evitar que aparezca el teclado sin haber solicitado escribir.

En Gizmo, las sugerencias y los errores se desplazan con los mensajes, dejando
un área separada para escribir. El hook `useDialogViewport` adapta el escáner y
Gizmo al área visible que comunica `VisualViewport`, incluida su reducción al
abrirse el teclado. Si esa API no existe, se utiliza la altura dinámica CSS;
durante el zoom con los dedos se deja de imponer la medida del sensor para
permitir ampliar y desplazar la interfaz.

Cuando la altura del chat es pequeña, una consulta de contenedor compacta su
cabecera y el formulario. La descripción accesible del asistente se conserva,
aunque el subtítulo se oculta visualmente para dejar más espacio a los mensajes.

## Verificación de desarrollo

- TypeScript sin errores y 66 pruebas automatizadas superadas, incluidas las
  de actualización y limpieza de `VisualViewport`.
- Compilación de producción completada.
- Revisión de distribución de 14 pantallas en 320 × 640, 390 × 844,
  768 × 1024, 1366 × 768 y 844 × 390, más 320 × 640 con texto ampliado.
  Se detectó un desbordamiento en las tarjetas del catálogo con texto ampliado;
  tras corregirlo se volvió a comprobar ese caso en cuatro anchuras.
- Comprobación adicional del perfil, conservación de preferencias, filtros,
  selección de stock, paletas con contraste y modo oscuro, cámara simulada y
  chat con altura reducida. Sin escrituras sobre la base de datos real.

## Cómo comprobarlo en el despliegue de prueba

1. Abrir la bienvenida, acceso, registro y recuperación sin iniciar sesión.
2. Entrar como cliente y recorrer inicio, catálogo, filtros, ficha, reseñas,
   perfil, cesta, preparación de pedido e historial.
3. Entrar con una cuenta autorizada en modo administrador y seleccionar varios
   libros en gestión de stock. Comprobar el salto a la cesta de reposición.
4. Repetir en móvil vertical y horizontal, tableta y portátil. Comprobar que
   se puede llegar al último control mediante desplazamiento vertical y que
   no hay que desplazar horizontalmente la página.
5. Abrir el escáner, activar la cámara y leer un ISBN conocido. Girar el móvil,
   escribir un ISBN y comprobar que el botón de cerrar sigue disponible.
6. Abrir Gizmo, escribir con el teclado del móvil y comprobar que se puede
   enviar, leer la respuesta, usar las sugerencias y cerrar el chat.
7. Combinar texto ampliado, modo oscuro, alto contraste y cada paleta. Recargar
   para comprobar que se conservan las preferencias y después restablecerlas.

La comprobación automatizada de distribución usa componentes reales con datos
de prueba aislados del servidor. No acredita por sí sola el comportamiento
del teclado, los permisos o la cámara de cada teléfono: esos pasos requieren
la comprobación anterior en dispositivos físicos.

## Evidencias para la memoria

Bastan dos ilustraciones compuestas para mostrar las decisiones principales:

- Catálogo en móvil y portátil, con el mismo contenido y tamaño de letra.
- Escáner en vertical y horizontal, con el cierre y la entrada manual visibles.

Referenciar ambas ilustraciones en el texto y añadir un pie con «Fuente:
elaboración propia, capturas de Gremlib». Registrar las comprobaciones reales
en una tabla con dispositivo/navegador, tarea, resultado e incidencia. No
presentar las simulaciones de navegador como pruebas realizadas en teléfonos.

## Integración y reversión

Los cambios están agrupados en una sola rama, `feature/interfaces`, iniciada
desde `58e2d88a35b9c8c81efda9bd3a0768674fd3bc48`. Al preparar este cambio el
repositorio no tenía una rama remota `development`; la PR se dirige a `main`.
No se ha hecho la integración automáticamente.

Si una PR ya integrada no convence, crear una PR de reversión con **Revert**
en GitHub. Revisar y fusionar esa reversión en la misma rama donde se integró
el cambio, y volver a desplegar. Esto conserva el historial y los cambios
posteriores compatibles. No usar `reset --hard` ni un push forzado sobre la
rama compartida. Este cambio no necesita revertir migraciones o datos.
