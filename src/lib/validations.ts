import { z } from 'zod';

// ============================================
// EDIFICIO - Building
// ============================================
export const BuildingSchema = z.object({
  id: z.string().optional(),
  nombre: z.string().min(1, 'Nombre requerido'),
  direccion: z.string().optional(),
  notas: z.string().optional(),
});

export type BuildingInput = z.infer<typeof BuildingSchema>;

// ============================================
// EDIFICIO - Apartment
// ============================================
export const ApartmentSchema = z.object({
  id: z.string().optional(),
  buildingId: z.string().optional(), // Opcional porque se agrega en el payload
  numero: z.string().min(1, 'Número requerido'),
  piso: z.number().int().optional(),
  habitaciones: z.number().int().min(1).default(1),
  estado: z.enum(['DISPONIBLE', 'OCUPADO', 'MANTENIMIENTO']).default('DISPONIBLE'),
  notas: z.string().optional(),
});

export type ApartmentInput = z.infer<typeof ApartmentSchema>;

// ============================================
// EDIFICIO - Tenant
// ============================================
export const TenantSchema = z.object({
  id: z.string().optional(),
  apartmentId: z.string().min(1, 'Departamento requerido'),
  nombre: z.string().min(1, 'Nombre requerido'),
  telefono: z.string().optional(),
  email: z.string().email().optional().or(z.literal('')),
  documentoId: z.string().optional(),
  fechaIngreso: z.coerce.date(),
  fechaSalida: z.coerce.date().optional().nullable(),
  montoRenta: z.number().min(0),
  estado: z.enum(['ACTIVO', 'INACTIVO']).default('ACTIVO'),
  notas: z.string().optional(),
});

export type TenantInput = z.infer<typeof TenantSchema>;

// ============================================
// EDIFICIO - Payment
// ============================================
export const PaymentSchema = z.object({
  id: z.string().optional(),
  tenantId: z.string().min(1, 'Inquilino requerido'),
  monto: z.number().min(0),
  fecha: z.coerce.date(),
  mesCorrespondiente: z.string().min(1, 'Mes requerido'),
  estado: z.enum(['PAGADO', 'PENDIENTE']).default('PENDIENTE'),
  notas: z.string().optional(),
});

export type PaymentInput = z.infer<typeof PaymentSchema>;

// ============================================
// INVENTARIO - Product
// ============================================
export const ProductSchema = z.object({
  id: z.string().optional(),
  nombre: z.string().min(1, 'Nombre requerido'),
  sku: z.string().optional(),
  categoria: z.string().optional(),
  descripcion: z.string().optional(),
  precioCompra: z.number().min(0).optional(),
  precioVenta: z.number().min(0).optional(),
  stockActual: z.number().int().min(0).default(0),
  stockMinimo: z.number().int().min(0).default(0),
  unidadMedida: z.string().optional(),
});

export type ProductInput = z.infer<typeof ProductSchema>;

// ============================================
// INVENTARIO - StockMovement
// ============================================
export const StockMovementSchema = z.object({
  id: z.string().optional(),
  productId: z.string().min(1, 'Producto requerido'),
  tipo: z.enum(['ENTRADA', 'SALIDA']),
  cantidad: z.number().int().min(1, 'Cantidad mínima 1'),
  fecha: z.coerce.date().default(() => new Date()),
  motivo: z.string().optional(),
});

export type StockMovementInput = z.infer<typeof StockMovementSchema>;
