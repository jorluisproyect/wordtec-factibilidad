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

Conectar Supabase con autenticación para administradora/CEO, tabla de solicitudes, almacenamiento privado de documentos y políticas RLS. La imagen de la cédula no debe publicarse en GitHub, Netlify ni `localStorage`.
