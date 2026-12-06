# Escáner de libros (reto 18)

Desde **Catálogo → Escanear libro → Activar cámara**, el usuario puede leer el código EAN-13 de la contraportada. El ISBN se valida y se busca en el catálogo cargado desde la base de datos. Una coincidencia abre su ficha dentro de Gremlib; si hay varias, se permite elegir. Los códigos desconocidos muestran un mensaje y no crean libros.

También se puede escribir un ISBN-10 o ISBN-13, con espacios o guiones. Los QR que contienen únicamente un ISBN válido se admiten; no se abren enlaces arbitrarios contenidos en un QR.

## Libros de demostración

| Edición | Autor | ISBN | Editorial | Stock inicial | Precio del prototipo |
| --- | --- | --- | --- | ---: | ---: |
| La psicología del dinero. Cómo piensan los ricos | Morgan Housel | 9788408268130 | Booket | 100 | 10,95 € |
| Padre rico, padre pobre | Robert T. Kiyosaki | 9788466373005 | Debolsillo | 90 | 11,95 € |

Ambos se han insertado en la base de datos compartida. La migración `supabase/migrations/20261206000000_scanner_books.sql` permite repetir la instalación en otro entorno sin duplicar los ISBN ni restablecer las existencias. Los precios y existencias son datos del prototipo, no información sincronizada con las tiendas externas. Las descripciones son resúmenes propios.

Los dos libros se priorizan explícitamente al presentar los resultados del catálogo; esta posición no depende del stock y respeta los filtros de búsqueda. Las existencias conservan el funcionamiento habitual de compras y reposiciones.

## Portadas y fuentes

Las portadas se sirven desde `public/covers/` y se utilizan tanto en catálogo como en ficha. Si una imagen falla, aparece la portada ilustrada habitual. Los demás libros mantienen sus ilustraciones.

- Datos y portada de La psicología del dinero: https://www.casadellibro.com/libro-la-psicologia-del-dinero-como-piensan-los-ricos/9788408268130/13344376
- Datos y portada de Padre rico, padre pobre: https://www.imosver.com/es/libros/padre-rico-padre-pobre-0010379706
- Biblioteca de lectura: https://github.com/zxing-js/browser

Las imágenes de portada pertenecen a sus respectivos titulares; su inclusión identifica las ediciones del prototipo académico y no supone una licencia libre.

## Ejecución y prueba en móvil

Instalar las nuevas dependencias con `bun install --frozen-lockfile` (el repositorio mantiene `bun.lock`). Si se utiliza npm, `npm install --legacy-peer-deps` es la alternativa utilizada en la validación. Arrancar con `npm run dev -- --host 0.0.0.0 --port 5173`.

**La cámara necesita HTTPS**, salvo el contexto local permitido por el navegador. Entrar desde un móvil a `http://IP_DEL_PC:5173` normalmente no habilita la cámara: usar una previsualización desplegada por HTTPS. La búsqueda manual funciona sin permiso de cámara. No se necesita una clave API adicional.

1. Abrir la versión de la rama y comprobar ambos libros al principio del catálogo sin filtros.
2. Entrar en Escanear libro y activar la cámara. Dar permiso cuando lo solicite el navegador.
3. Enfocar la contraportada con buena iluminación, sin reflejos y dejando visible el código completo. Se solicita preferentemente la cámara trasera.
4. Comprobar la apertura de la ficha correcta con cada ISBN. Otra edición del mismo título puede tener un ISBN diferente y no coincidir.
5. Probar un código desconocido y la búsqueda manual, incluida una entrada incorrecta.
6. Cerrar el escáner y comprobar que la cámara se apaga; repetir abandonando la pestaña. Probar también el permiso denegado.
7. Revisar la presentación en móvil con modo oscuro, texto ampliado y las paletas disponibles.

El diálogo utiliza los colores semánticos de Gremlib, controles etiquetados, mensajes de estado y gestión del foco de Radix Dialog. El vídeo se procesa localmente; no se suben ni guardan sus fotogramas. Leer un código no compra ni repone unidades.

## Validación automatizada y límites

Las pruebas cubren la decodificación de patrones EAN-13 de ambos ISBN con ZXing, la validación y equivalencia ISBN-10/13, la selección del libro, la prioridad de las ediciones, la búsqueda manual, la ausencia de coincidencias, los permisos denegados y el cierre antes de que se conceda el permiso de cámara. Se comprueban además TypeScript y la compilación de producción.

Estas pruebas no sustituyen la comprobación con una cámara física: el enfoque, la iluminación y los permisos dependen del dispositivo y navegador. Esa comprobación queda pendiente en los móviles de la demostración.
