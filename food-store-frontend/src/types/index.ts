// ─── Entidades del dominio ────────────────────────────────────────────────────

export interface Categoria {
  id: number;
  nombre: string;
  descripcion: string;
  imagen?: string;
  eliminado?: boolean;
}

export interface Producto {
  id: number;
  nombre: string;
  precio: number;
  descripcion: string;
  stock: number;
  imagen: string;
  disponible: boolean;
  eliminado?: boolean;
  categoria: Categoria;
}

export interface Usuario {
  id: number;
  nombre: string;
  apellido: string;
  mail: string;
  celular: string;
  rol: 'ADMIN' | 'USUARIO';
  password?: string;
}

export interface DetalleProducto {
  id: number;
  nombre: string;
  precio: number;
  descripcion: string;
  stock: number;
  imagen: string;
  disponible: boolean;
  categoria: Categoria;
}

export interface DetallePedido {
  cantidad: number;
  subtotal: number;
  producto: DetalleProducto;
}

export interface Pedido {
  id: number;
  fecha: string;
  estado: EstadoPedido;
  total: number;
  formaPago: FormaPago;
  detalles: DetallePedido[];
  usuarioDto: Omit<Usuario, 'password'>;
}

// ─── Enumerados ───────────────────────────────────────────────────────────────

export type EstadoPedido =
  | 'PENDIENTE'
  | 'CONFIRMADO'
  | 'EN_PREPARACION'
  | 'TERMINADO'
  | 'ENTREGADO'
  | 'CANCELADO';

export type FormaPago = 'EFECTIVO' | 'TARJETA' | 'TRANSFERENCIA';

// ─── Carrito ──────────────────────────────────────────────────────────────────

export interface ItemCarrito {
  productoId: number;
  nombre: string;
  precio: number;
  imagen: string;
  cantidad: number;
  stock: number;
}

// ─── Session (localStorage) ───────────────────────────────────────────────────

export type UsuarioSesion = Omit<Usuario, 'password'>;
