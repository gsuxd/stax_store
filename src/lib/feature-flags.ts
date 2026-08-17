/**
 * Feature flags centralizados.
 *
 * Mantén un solo lugar donde encender/apagar funcionalidades sin tocar
 * el código de los componentes. Para reactivar, cambia a `true` y todo
 * el UI relacionado vuelve a aparecer (los handlers y server actions
 * nunca se eliminan — solo se ocultan detrás del flag).
 */

/**
 * Habilita el flujo completo de entrega:
 *  - Método de entrega (nacional / delivery / pickup) en el formulario de venta.
 *  - Sección "Entrega" en el detalle de venta del admin.
 *  - Botón "Editar entrega" en el detalle de venta.
 *  - Modal de datos de envío (tracking, motorizado) al cambiar status a "enviado".
 *  - Badge de método en la lista de ventas.
 *
 * El backend (`updateSaleDelivery`, `createSale`, columnas de la tabla
 * `sale`, validaciones de zod, etc.) sigue intacto y listo para usarse
 * cuando se vuelva a activar.
 */
export const DELIVERY_ENABLED = false
