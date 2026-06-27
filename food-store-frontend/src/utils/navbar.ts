import { getSession, logout } from './auth.js';
import { getCartCount } from './cart.js';

export interface NavbarOptions {
  /** Página activa para resaltar links */
  active?: 'home' | 'orders' | 'admin';
  /** Mostrar link del carrito */
  showCart?: boolean;
  /** Mostrar link "Mis Pedidos" */
  showOrders?: boolean;
  /** Mostrar link "Panel Admin" (solo admin) */
  showAdminPanel?: boolean;
}

/**
 * Inyecta la barra de navegación en el elemento con id="navbar".
 * Debe existir <div id="navbar"></div> en el HTML.
 */
export function renderNavbar(opts: NavbarOptions = {}): void {
  const container = document.getElementById('navbar');
  if (!container) return;

  const user = getSession();
  const cartCount = getCartCount();
  const isAdmin = user?.rol === 'ADMIN';

  const cartBadge = opts.showCart !== false
    ? `<a href="/src/pages/store/cart/index.html" class="navbar-cart-badge" title="Mi carrito">
         🛒
         <span class="cart-count" id="cart-count">${cartCount > 0 ? cartCount : ''}</span>
       </a>`
    : '';

  const ordersLink = opts.showOrders !== false && !isAdmin
    ? `<a href="/src/pages/client/orders/index.html">Mis Pedidos</a>`
    : '';

  const adminLink = isAdmin
    ? `<a href="/src/pages/admin/adminHome/index.html">Panel Admin</a>`
    : '';

  const storeLink = isAdmin
    ? `<a href="/src/pages/store/home/index.html">Ver Tienda</a>`
    : '';

  container.innerHTML = `
    <nav class="navbar">
      <a href="/src/pages/store/home/index.html" class="navbar-brand">
        <span>🍔</span> Food Store
      </a>
      <div class="navbar-links">
        <a href="/src/pages/store/home/index.html">Inicio</a>
        ${ordersLink}
        ${adminLink}
        ${storeLink}
        ${cartBadge}
        ${user ? `<span class="user-chip">👤 ${user.nombre}</span>` : ''}
        <button id="btn-logout">Cerrar sesión</button>
      </div>
    </nav>
  `;

  document.getElementById('btn-logout')?.addEventListener('click', logout);
}

/** Actualiza solo el badge del carrito sin re-renderizar el navbar. */
export function updateCartBadge(): void {
  const el = document.getElementById('cart-count');
  if (!el) return;
  const count = getCartCount();
  el.textContent = count > 0 ? String(count) : '';
}
