import '../../../style.css';
import './orders.css';
import { requireAuth } from '../../../utils/auth.js';
import { renderNavbar } from '../../../utils/navbar.js';
import { getOrdersForCurrentUser } from '../../../utils/orders.js';
import type { Pedido, EstadoPedido } from '../../../types/index.js';

requireAuth();
renderNavbar({ active: 'orders', showCart: true, showOrders: true });

// ─── Estado ───────────────────────────────────────────────────────────────────
let allOrders: Pedido[] = [];
let activeFilter: string = '';

// ─── DOM refs ─────────────────────────────────────────────────────────────────
const loadingEl   = document.getElementById('loading-state') as HTMLElement;
const emptyEl     = document.getElementById('empty-state')   as HTMLElement;
const listEl      = document.getElementById('orders-list')   as HTMLElement;
const filterChips = document.getElementById('filter-chips')  as HTMLElement;
const modal       = document.getElementById('order-modal')   as HTMLElement;
const btnClose    = document.getElementById('btn-modal-close') as HTMLButtonElement;

// ─── Badge helpers ────────────────────────────────────────────────────────────
const BADGE_CLASS: Record<EstadoPedido, string> = {
  PENDIENTE:      'badge-pendiente',
  CONFIRMADO:     'badge-confirmado',
  EN_PREPARACION: 'badge-preparacion',
  TERMINADO:      'badge-terminado',
  ENTREGADO:      'badge-entregado',
  CANCELADO:      'badge-cancelado',
};
const BADGE_LABEL: Record<EstadoPedido, string> = {
  PENDIENTE:      '⏳ Pendiente',
  CONFIRMADO:     '✔ Confirmado',
  EN_PREPARACION: '🔥 En preparación',
  TERMINADO:      '✅ Terminado',
  ENTREGADO:      '🚚 Entregado',
  CANCELADO:      '✖ Cancelado',
};
const STATUS_MSG: Record<EstadoPedido, string> = {
  PENDIENTE:      '⏳ Tu pedido está pendiente de confirmación.',
  CONFIRMADO:     '✔ Tu pedido fue confirmado y pronto comenzará a prepararse.',
  EN_PREPARACION: '🔥 ¡Tu pedido está en preparación! Ya casi llega.',
  TERMINADO:      '✅ Tu pedido está listo para ser entregado.',
  ENTREGADO:      '🎉 Tu pedido fue entregado. ¡Buen provecho!',
  CANCELADO:      '✖ Este pedido fue cancelado.',
};
const STATUS_CLASS: Record<EstadoPedido, string> = {
  PENDIENTE:      'status-info-pendiente',
  CONFIRMADO:     'status-info-confirmado',
  EN_PREPARACION: 'status-info-preparacion',
  TERMINADO:      'status-info-entregado',
  ENTREGADO:      'status-info-entregado',
  CANCELADO:      'status-info-cancelado',
};
const PAYMENT_LABEL: Record<string, string> = {
  EFECTIVO:      '💵 Efectivo',
  TARJETA:       '💳 Tarjeta',
  TRANSFERENCIA: '🏦 Transferencia',
};

function fmt(n: number): string { return '$' + n.toLocaleString('es-AR'); }

function formatDate(iso: string): string {
  const d = new Date(iso + 'T12:00:00');
  return d.toLocaleDateString('es-AR', { day: '2-digit', month: 'long', year: 'numeric' });
}

// ─── Init ─────────────────────────────────────────────────────────────────────
async function init(): Promise<void> {
  allOrders = await getOrdersForCurrentUser();
  // Ordenar: más recientes primero (por id descendente)
  allOrders.sort((a, b) => b.id - a.id);

  loadingEl.classList.add('hidden');

  // Banner si hay pedido recién creado
  const newOrderId = sessionStorage.getItem('new_order_id');
  if (newOrderId) {
    sessionStorage.removeItem('new_order_id');
    const banner = document.createElement('div');
    banner.className = 'new-order-banner';
    banner.innerHTML = `
      <span class="banner-icon">🎉</span>
      <div>
        <strong>¡Pedido #${newOrderId} confirmado!</strong>
        <p>Lo estamos procesando. Te notificaremos cuando esté listo.</p>
      </div>`;
    listEl.before(banner);
  }

  renderOrders();
}

// ─── Renderizar lista ─────────────────────────────────────────────────────────
function renderOrders(): void {
  const filtered = activeFilter
    ? allOrders.filter(o => o.estado === activeFilter)
    : allOrders;

  if (filtered.length === 0) {
    listEl.classList.add('hidden');
    emptyEl.classList.remove('hidden');
    return;
  }

  emptyEl.classList.add('hidden');
  listEl.classList.remove('hidden');
  listEl.innerHTML = filtered.map(buildOrderCard).join('');

  // Eventos: click en card o botón → abrir modal
  listEl.querySelectorAll<HTMLElement>('.order-card, .btn-view-detail').forEach(el => {
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      const id = Number(((el.closest('[data-order-id]') ?? el) as HTMLElement).dataset.orderId);
      const order = allOrders.find(o => o.id === id);
      if (order) openModal(order);
    });
  });
}

function buildOrderCard(o: Pedido): string {
  const firstThree = o.detalles.slice(0, 3);
  const remaining  = o.detalles.length - 3;

  const pills = firstThree.map(d =>
    `<span class="product-pill">${d.producto.nombre} ×${d.cantidad}</span>`
  ).join('');
  const morePill = remaining > 0
    ? `<span class="product-pill more">+${remaining} más</span>`
    : '';


  return `
    <article class="order-card" data-order-id="${o.id}" role="button" tabindex="0"
      aria-label="Ver detalle del pedido #${o.id}">
      <div class="order-card-top">
        <div>
          <div class="order-card-id">Pedido #${o.id}</div>
          <div class="order-card-date">${formatDate(o.fecha)}</div>
        </div>
        <span class="badge ${BADGE_CLASS[o.estado]}">${BADGE_LABEL[o.estado]}</span>
      </div>
      <div class="order-card-products">${pills}${morePill}</div>
      <div class="order-card-footer">
        <div class="flex gap-1 items-center">
          <span class="order-total">${fmt(o.total)}</span>
          <span class="order-payment-tag">${PAYMENT_LABEL[o.formaPago] ?? o.formaPago}</span>
        </div>
        <button class="btn-view-detail" data-order-id="${o.id}">Ver detalle →</button>
      </div>
    </article>`;
}

// ─── Filtros ──────────────────────────────────────────────────────────────────
filterChips.addEventListener('click', (e) => {
  const chip = (e.target as HTMLElement).closest<HTMLButtonElement>('.chip');
  if (!chip) return;
  filterChips.querySelectorAll('.chip').forEach(c => c.classList.remove('active'));
  chip.classList.add('active');
  activeFilter = chip.dataset.status ?? '';
  renderOrders();
});

// ─── Modal detalle ────────────────────────────────────────────────────────────
function openModal(o: Pedido): void {
  const subtotal = o.detalles.reduce((s, d) => s + d.subtotal, 0);
  const envio = o.total - subtotal;

  (document.getElementById('modal-order-id')   as HTMLElement).textContent = `Pedido #${o.id}`;
  (document.getElementById('modal-order-date') as HTMLElement).textContent = formatDate(o.fecha);
  (document.getElementById('modal-client')     as HTMLElement).textContent =
    `👤 ${o.usuarioDto.nombre} ${o.usuarioDto.apellido}`;
  (document.getElementById('modal-payment')    as HTMLElement).textContent =
    `${PAYMENT_LABEL[o.formaPago] ?? o.formaPago}`;

  // Productos
  const itemsEl = document.getElementById('modal-items')!;
  itemsEl.innerHTML = o.detalles.map(d => `
    <li>
      <img class="modal-item-img" src="${d.producto.imagen}"
           alt="${d.producto.nombre}"
           onerror="this.src='https://via.placeholder.com/40?text=?'" />
      <div class="modal-item-info">
        <div class="modal-item-name">${d.producto.nombre}</div>
        <div class="modal-item-qty">Cantidad: ${d.cantidad} · ${fmt(d.producto.precio)} c/u</div>
      </div>
      <span class="modal-item-sub">${fmt(d.subtotal)}</span>
    </li>`).join('');

  // Totales
  (document.getElementById('modal-subtotal') as HTMLElement).textContent = fmt(subtotal);
  (document.getElementById('modal-shipping') as HTMLElement).textContent =
    envio === 0 ? 'Gratis' : fmt(envio);
  (document.getElementById('modal-total')    as HTMLElement).textContent = fmt(o.total);

  // Info de estado
  const infoEl = document.getElementById('modal-status-info')!;
  infoEl.textContent = STATUS_MSG[o.estado];
  infoEl.className = `modal-status-info ${STATUS_CLASS[o.estado]}`;

  modal.classList.remove('hidden');
  document.body.style.overflow = 'hidden';
}

function closeModal(): void {
  modal.classList.add('hidden');
  document.body.style.overflow = '';
}

btnClose.addEventListener('click', closeModal);
modal.addEventListener('click', (e) => { if (e.target === modal) closeModal(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeModal(); });

// ─── Arrancar ─────────────────────────────────────────────────────────────────
init();
