# Wordtec · Factibilidad de fibra óptica

Sitio web inicial para Wordtec, contratista de instalaciones de fibra óptica en Venezuela.

## Estado de esta versión

- Interfaz pública responsive.
- Formulario validado para solicitudes de factibilidad.
- Mapa interactivo para marcar una ubicación aproximada (clic o marcador arrastrable).
- Envío provisional: abre WhatsApp con la plantilla preparada para que el usuario confirme el envío.
- Estados comerciales definidos para la futura base privada.
- Confirmación visual con número de solicitud y respuesta estimada en 5 minutos.
- Modo demostración: la foto de la cédula todavía no se envía ni se guarda; en WhatsApp solo se muestra la cédula enmascarada.

## Próximo paso técnico

El archivo `supabase/schema.sql` deja preparada la tabla de solicitudes, el historial de estados, los roles de administradora/CEO, las políticas RLS y el bucket privado de documentos. Después se conectará Supabase con autenticación para la administradora/CEO y una función segura para recibir la foto. La imagen de la cédula no debe publicarse en GitHub, Netlify ni `localStorage`.
