import type { Pedido, ItemCarrito, FormaPago } from '../types/index.js';
import { getSession } from './auth.js';

const ORDERS_KEY = 'foodstore_orders';

/** Constante de envío (documentar en README). 0 = envío gratis. */
export const COSTO_ENVIO = 500;

export function getOrders(): Pedido[] {
  try {
    return JSON.parse(localStorage.getItem(ORDERS_KEY) ?? '[]') as Pedido[];
  } catch {
    return [];
  }
}

export function saveOrders(orders: Pedido[]): void {
  localStorage.setItem(ORDERS_KEY, JSON.stringify(orders));
}

/** Crea un pedido nuevo a partir del carrito y lo persiste en localStorage. */
export function createOrder(
  items: ItemCarrito[],
  formaPago: FormaPago,
): Pedido {
  const user = getSession();
  if (!user) throw new Error('Sin sesión activa');

  const existing = getOrders();
  const nextId = existing.length > 0 ? Math.max(...existing.map(o => o.id)) + 1 : 100;

  const subtotal = items.reduce((s, i) => s + i.precio * i.cantidad, 0);
  const total    = subtotal + COSTO_ENVIO;

  const pedido: Pedido = {
    id:       nextId,
    fecha:    new Date().toISOString().split('T')[0],
    estado:   'PENDIENTE',
    total,
    formaPago,
    detalles: items.map(i => ({
      cantidad: i.cantidad,
      subtotal: i.precio * i.cantidad,
      producto: {
        id:          i.productoId,
        nombre:      i.nombre,
        precio:      i.precio,
        descripcion: '',
        stock:       i.stock,
        imagen:      i.imagen,
        disponible:  true,
        categoria:   { id: 0, nombre: '', descripcion: '' },
      },
    })),
    usuarioDto: user,
  };

  existing.push(pedido);
  saveOrders(existing);
  return pedido;
}

/** Devuelve los pedidos del usuario en sesión (localStorage + JSON base). */
export async function getOrdersForCurrentUser(): Promise<Pedido[]> {
  const user = getSession();
  if (!user) return [];

  // Pedidos guardados en localStorage (creados desde el frontend)
  const local = getOrders().filter(o => o.usuarioDto.id === user.id);

  // Pedidos base del JSON (solo si el usuario coincide)
  let base: Pedido[] = [];
  try {
    const res = await fetch('/data/pedidos.json');
    const all = await res.json() as Pedido[];
    base = all.filter(o => o.usuarioDto.id === user.id);
  } catch { /* sin conexión al JSON */ }

  // Unir: base primero, luego los locales más recientes
  const baseIds = new Set(base.map(o => o.id));
  return [...base, ...local.filter(o => !baseIds.has(o.id))];
}
