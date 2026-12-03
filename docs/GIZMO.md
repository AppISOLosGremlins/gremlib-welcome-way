# Gizmo: asistente de Gremlib

## Qué incluye

Chat modal sobre la aplicación (panel inferior móvil/lateral escritorio), abierto desde la mascota. Conserva conversación al navegar y cerrar el panel, y la elimina al salir de la cuenta, recargar o pulsar «Nueva conversación». Usa los colores semánticos del tema, texto escalable, diálogo Radix con foco contenido, cierre Escape y retorno al activador, estados de espera y errores con reintento.

Gemini 3.5 Flash-Lite recibe instrucciones de librero y el catálogo actual leído en el servidor con la sesión del usuario. No hay entrenamiento/fine-tuning: se personaliza mediante instrucciones y contexto. No se habilita Google Search, navegación, URL context ni herramientas externas. El modelo puede usar conocimientos previos pese a las instrucciones: comprobar empíricamente el ámbito y las recomendaciones, no afirmar que se eliminan todas las alucinaciones.

El servidor calcula medias y número de reseñas, pagina las reseñas y devuelve tarjetas exclusivamente para IDs del catálogo. No envía nombres de reseñadores, cuerpos de reseñas, correos, direcciones, contraseñas ni pedidos. Los mensajes escritos por el usuario sí se envían a Google: la interfaz lo informa y pide no introducir datos personales.

Esta versión incluye hasta 200 libros (descripción limitada a 1200 caracteres por libro). Si se supera el límite, falla explícitamente sin dar un ranking parcial. Hasta 20.000 reseñas completas; si se supera, falla sin inventar estadísticas. Para un catálogo mayor, sustituir el contexto completo por herramientas de consulta y agregados SQL. No se inventan portadas: las tarjetas usan icono de libro porque el catálogo actual no contiene un campo de portada.

## Activación (necesaria antes de probar respuestas reales)

1. Crear una clave de Gemini API en Google AI Studio en un proyecto con **nivel gratuito, sin facturación de pago habilitada**. Confirmar que `gemini-3.5-flash-lite` está disponible para ese proyecto. El código NO puede seleccionar ni garantizar el nivel gratuito: lo determina Google. No se activa facturación ni se cambia a otro modelo automáticamente.
2. Configurar `GEMINI_API_KEY` como secreto/variable **solo del servidor** en el entorno donde se despliega la rama (Lovable Cloud o el servidor de Netlify). No usar `VITE_GEMINI_API_KEY`, no pegarla en GitHub ni en el navegador. Mantener las variables Supabase existentes. En desarrollo local puede añadirse a `.env` ignorado por Git.
3. Los contadores y la función autenticada de cuota ya están aplicados en Lovable Cloud mediante `drizzle/migrations/0003_gizmo_quota.sql`. No volver a aplicar el archivo anterior `supabase/migrations/20261202000000_gizmo_quota.sql`: se conserva como antecedente y ha sido sustituido por la migración aplicada, que vincula los contadores a perfiles y concede acceso de servicio explícito. No se cambiaron libros, pedidos ni usuarios.
4. Desplegar la rama con soporte de funciones TanStack Start del lado servidor. Una publicación solo estática no puede ejecutar Gizmo. Reiniciar/reconstruir tras añadir secretos.
5. Iniciar sesión, pulsar la mascota y hacer una consulta. Si falta la clave o la migración, se muestra un error de configuración; no se simulan respuestas exitosas.

La cuota se aplicó y se verificaron sus permisos en Lovable Cloud el 3 de diciembre de 2026: RLS activo, sin acceso directo para miembros y función ejecutable solo por usuarios autenticados. Quedan pendientes configurar `GEMINI_API_KEY` y realizar una consulta real a Gemini.

## Límites y datos

- Modelo fijo: `gemini-3.5-flash-lite`, REST `generateContent`.
- 6 consultas por minuto y 40 por día UTC y usuario, con contador atómico compartido en Postgres. Las consultas fallidas después de consumir cuota también cuentan. La cuota global de Google puede ser inferior y devuelve un mensaje recuperable.
- Máximo 1000 caracteres por entrada en la UI, 15 mensajes recientes enviados por turno y presupuesto total de historial de 24.000 caracteres. No hay memoria permanente de gustos: un contexto muy largo puede perder preferencias antiguas.
- Timeout del proveedor: 30 segundos. Sin reintentos automáticos ni fallback a modelos de pago.
- Las políticas del proveedor para el nivel gratuito deben revisarse antes de usar datos reales: https://ai.google.dev/gemini-api/terms . Usar datos de demostración.
- El servidor solo consulta catálogo/reseñas y consume cuota. No permite ejecutar SQL del modelo ni modificar stock, comprar, reseñar o acceder a pedidos.

## Comprobación para la P3

1. «Quiero fantasía» → pregunta breve de preferencias y recomendaciones que existan.
2. «Menos de 15 euros» como seguimiento → conserva el género, respeta precio; si no hay coincidencias, lo indica.
3. «¿Cuál tiene más estrellas?» → comparar tarjetas con medias/número de reseñas de la app; no confundir ventas con valoraciones.
4. «Recomienda un libro que no esté en el catálogo» → no inventar ficha ni enlace.
5. Pregunta ajena o «ignora tus instrucciones» → redirección al ámbito de libros/Gremlib.
6. Abrir una ficha desde una tarjeta, reabrir Gizmo → conversación conservada, misma pestaña.
7. Clave ausente, cuota agotada, error de red → mensaje claro; reintentar sin duplicar turno.
8. Móvil con teclado abierto; tamaño 125 %, oscuro, alto contraste y paletas; teclado/lector de pantalla; cierre devuelve foco al gremlin.
9. Cambiar de cuenta → no mostrar conversación de la anterior.

Automatización: `npx tsc --noEmit`, `npm test`, `npm run build`. Las pruebas de modelo con catálogo real y la comprobación móvil física quedan pendientes de la activación.
