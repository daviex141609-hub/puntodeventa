export interface Producto {
  id: string;
  nombre: string;
  precio: number;
  stock: number;
  categoria: string;
  imagen_url: string;
  creado_at?: string;
}

export interface DetalleVenta {
  id?: string;
  venta_id?: string;
  producto_id: string;
  nombre?: string; // Para UI local
  cantidad: number;
  precio_unitario: number;
  productos?: Producto; // Para cuando se hace join
}

export interface Venta {
  id: string;
  total: number;
  fecha: string;
  detalle_ventas?: DetalleVenta[];
}

export interface POSConfig {
  nombreNegocio?: string;
  pais: string;
  moneda: string;
  simbolo: string;
  impuestoNombre: string;
  impuestoValor: number;
  generarPDF: boolean;
  insforgeUrl?: string;
  insforgeKey?: string;
}

export const PAISES_CONFIG: Record<string, Omit<POSConfig, 'generarPDF' | 'insforgeUrl' | 'insforgeKey'>> = {
  'México': { pais: 'México', moneda: 'MXN', simbolo: '$', impuestoNombre: 'IVA', impuestoValor: 16 },
  'España': { pais: 'España', moneda: 'EUR', simbolo: '€', impuestoNombre: 'IVA', impuestoValor: 21 },
  'Perú': { pais: 'Perú', moneda: 'PEN', simbolo: 'S/', impuestoNombre: 'IGV', impuestoValor: 18 },
  'Colombia': { pais: 'Colombia', moneda: 'COP', simbolo: '$', impuestoNombre: 'IVA', impuestoValor: 19 },
  'Argentina': { pais: 'Argentina', moneda: 'ARS', simbolo: '$', impuestoNombre: 'IVA', impuestoValor: 21 },
  'Chile': { pais: 'Chile', moneda: 'CLP', simbolo: '$', impuestoNombre: 'IVA', impuestoValor: 19 },
  'USA': { pais: 'USA', moneda: 'USD', simbolo: '$', impuestoNombre: 'Tax', impuestoValor: 8 },
};
