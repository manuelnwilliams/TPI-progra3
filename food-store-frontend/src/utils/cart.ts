import type { ItemCarrito } from '../types/index.js';

const CART_KEY = 'foodstore_cart';

export function getCart(): ItemCarrito[] {
  try {
    return JSON.parse(localStorage.getItem(CART_KEY) ?? '[]') as ItemCarrito[];
  } catch {
    return [];
  }
}

export function saveCart(items: ItemCarrito[]): void {
  localStorage.setItem(CART_KEY, JSON.stringify(items));
}

export function addToCart(item: Omit<ItemCarrito, 'cantidad'> & { cantidad: number }): void {
  const cart = getCart();
  const existing = cart.find(i => i.productoId === item.productoId);
  if (existing) {
    existing.cantidad = Math.min(existing.cantidad + item.cantidad, item.stock);
  } else {
    cart.push({ ...item });
  }
  saveCart(cart);
}

export function getCartCount(): number {
  return getCart().reduce((sum, i) => sum + i.cantidad, 0);
}

export function clearCart(): void {
  localStorage.removeItem(CART_KEY);
}
