import { z } from 'zod';
import { Timestamp } from 'firebase-admin/firestore';

/**
 * Global application settings stored in Firestore.
 * Path: settings/global
 */
export const SettingsGlobalSchema = z.object({
  /** Array of predefined payment condition strings. */
  opcionesCondicionPago: z.array(z.string()),
  /** Array of predefined order statuses. */
  opcionesEstado: z.array(z.string()),
  /** Array of predefined priority levels. */
  opcionesPrioridad: z.array(z.string()),
  /** Array of predefined authorization statuses. */
  opcionesAutorizacion: z.array(z.string()),
  /** The starting day of the week. */
  semanaInicio: z.literal('saturday'),
  /** How to label the week. */
  etiquetaSemana: z.enum(['rango', 'ordinal']),
  /** Default percentage of sales to be used for purchase budget. */
  porcentajeComprasSobreVentas: z.number().min(0).max(1),
  /** The application's primary timezone. */
  timezone: z.string(),
  /** Timestamp of the document creation. */
  creadoAt: z.instanceof(Timestamp),
  /** Timestamp of the last document update. */
  actualizadoAt: z.instanceof(Timestamp),
});
export type SettingsGlobal = z.infer<typeof SettingsGlobalSchema>;

/**
 * Represents a supplier or vendor.
 * Path: proveedores/{proveedorId}
 */
export const ProveedorSchema = z.object({
  /** The name of the provider. */
  nombre: z.string().min(1, 'El nombre es requerido.'),
  /** Whether the provider is currently active. */
  activo: z.boolean().default(true),
  /** Timestamp of the document creation. */
  creadoAt: z.instanceof(Timestamp),
  /** Timestamp of the last document update. */
  actualizadoAt: z.instanceof(Timestamp),
});
export type Proveedor = z.infer<typeof ProveedorSchema>;

/**
 * Represents a purchase budget/order.
 * Path: presupuestos/{presupuestoId}
 */
export const PresupuestoSchema = z.object({
  /** Reference to the provider document. */
  proveedorRef: z.any().optional().nullable(),
  /** Name of the provider (denormalized). */
  proveedorNombre: z.string(),
  /** The purchase order number. */
  nroPedido: z.string(),
  /** Timestamp of the order date, set to 12:00 local time. */
  fechaPedidoTS: z.instanceof(Timestamp),
  /** Local date string of the order (YYYY-MM-DD). */
  fechaPedidoLocal: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  /** Total amount of the budget. */
  importeTotal: z.number().positive(),
  /** Payment terms. Must be one of the predefined options. */
  condicionPago: z.string(),
  /** Current status of the budget. Must be one of the predefined options. */
  estado: z.string(),
  /** Priority of the budget. Must be one of the predefined options. */
  prioridad: z.string(),
  /** Authorization status. Must be one of the predefined options. */
  autorizacion: z.string(),
  /** Timestamp of the last update. */
  ultimaActualizacionTS: z.instanceof(Timestamp).optional().nullable(),
  /** Availability status for purchases. */
  disponibilidadCompras: z.string(),
  /** General observations or notes. */
  observaciones: z.string(),
  /** UID of the user who created the document. */
  creadoPorUid: z.string(),
  /** UID of the user who last updated the document. */
  actualizadoPorUid: z.string(),
  /** Timestamp of the document creation. */
  creadoAt: z.instanceof(Timestamp),
  /** Timestamp of the last document update. */
  actualizadoAt: z.instanceof(Timestamp),
});
export type Presupuesto = z.infer<typeof PresupuestoSchema>;

/**
 * Represents a single installment of a purchase budget.
 * Path: presupuestos/{presupuestoId}/installments/{installmentId}
 */
export const InstallmentSchema = z.object({
  /** The index of the installment (1-based). */
  index: z.number().int().min(1),
  /** The amount of the installment. */
  amount: z.number().positive(),
  /** The payment term in days for this installment. */
  termDays: z.number().int(),
  /** Timestamp of the due date, set to 12:00 local time. */
  dueDateTS: z.instanceof(Timestamp),
  /** Local date string of the due date (YYYY-MM-DD). */
  dueDateLocal: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  /** The payment terms description. */
  terms: z.string(),
  /** Name of the provider (denormalized). */
  proveedorNombre: z.string(),
  /** Current status of the installment. */
  estado: z.string(),
  /** Priority of the installment. */
  prioridad: z.string(),
  /** Authorization status of the installment. */
  autorizacion: z.string(),
  /** Timestamp of the document creation. */
  creadoAt: z.instanceof(Timestamp),
  /** Timestamp of the last document update. */
  actualizadoAt: z.instanceof(Timestamp),
});
export type Installment = z.infer<typeof InstallmentSchema>;

/**
 * Represents a financial commitment (e.g., check, bill, tax).
 * Path: compromisos/{compromisoId}
 */
export const CompromisoSchema = z.object({
  /** The account associated with the commitment. */
  cuenta: z.string().optional(),
  /** The supplier or entity for the payment. */
  proveedor: z.string(),
  /** The type of payment. */
  tipoPago: z.enum(['cheque', 'transferencia', 'efectivo', 'servicio', 'impuesto', 'otro']),
  /** The bank associated with the payment, if any. */
  banco: z.string().optional(),
  /** The check number, if applicable. */
  nroCheque: z.string().optional(),
  /** The amount of the commitment. */
  importe: z.number().positive(),
  /** The current status of the commitment. */
  estado: z.enum(['pendiente', 'pagado']),
  /** Timestamp of the due date, set to 12:00 local time. */
  fechaVencTS: z.instanceof(Timestamp),
  /** Local date string of the due date (YYYY-MM-DD). */
  fechaVencLocal: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  /** General observations or notes. */
  observaciones: z.string().optional(),
  /** UID of the user who created the document. */
  creadoPorUid: z.string(),
  /** UID of the user who last updated the document. */
  actualizadoPorUid: z.string(),
  /** Timestamp of the document creation. */
  creadoAt: z.instanceof(Timestamp),
  /** Timestamp of the last document update. */
  actualizadoAt: z.instanceof(Timestamp),
});
export type Compromiso = z.infer<typeof CompromisoSchema>;

/**
 * Represents the monthly budget overview.
 * Path: presupuestoMensual/{yyyy-mm}
 */
export const PresupuestoMensualSchema = z.object({
  /** The year and month in YYYY-MM format. */
  yearMonth: z.string().regex(/^\d{4}-\d{2}$/),
  /** Total sales for the month. */
  ventas: z.number().default(0),
  /** The calculated purchase budget for the month. */
  presupuestoCompras: z.number().default(0),
  /** Amount used for commitments. */
  usadoCompromisos: z.number().default(0),
  /** Amount used for projected purchases. */
  usadoProyeccionCompras: z.number().default(0),
  /** The available amount for purchases. */
  disponibleCompras: z.number().default(0),
  /** Timestamp of the last document update. */
  actualizadoAt: z.instanceof(Timestamp),
});
export type PresupuestoMensual = z.infer<typeof PresupuestoMensualSchema>;
