# Panel de administración — maqueta

Rama feature/admin-panel. Ruta /admin.

- Tickets con identificador, hora, cliente de ejemplo, artículos, cantidades, total y tres estados.
- Filtro y contadores locales para probar la interfaz.
- Menú desplegable con formularios de categoría, producto e información del negocio.
- Misma paleta, logo y configuración tipográfica de la tienda.
- Formularios sin persistencia; guardar está deshabilitado.
- Sin acceso administrativo real, sin API, sin nanoState, sin envíos de WhatsApp. No usar esta maqueta con datos personales reales.

## Integración posterior
El backend deberá registrar pedidos con un identificador único y verificar la aceptación del pedido. Abrir WhatsApp no demuestra que el mensaje se haya enviado. Una vez aceptado, el ticket pasa por En preparación, Enviando y Entregado. Las modificaciones al catálogo y avisos deberán persistirse y reflejarse en el menú público. Antes de producción será necesario autenticar al personal y autorizar las operaciones en el servidor.
