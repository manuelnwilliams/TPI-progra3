import '../../../style.css';
import './cart.css';
import { requireAuth } from '../../../utils/auth.js';
import { getCart, saveCart, clearCart } from '../../../utils/cart.js';
import { renderNavbar, updateCartBadge } from '../../../utils/navbar.js';
import { createOrder, COSTO_ENVIO } from '../../../utils/orders.js';
import type { ItemCarrito, FormaPago } from '../../../types/index.js';

requireAuth();
renderNavbar({ showCart: true, showOrders: true });

// ─── Estado ───────────────────────────────────────────────────────────────────
let cart: ItemCarrito[] = getCart();

// ─── DOM refs ─────────────────────────────────────────────────────────────────
const headerCount   = document.getElementById('header-count')    as HTMLElement;
const cartToolbar   = document.getElementById('cart-toolbar')    as HTMLElement;
const itemsList     = document.getElementById('cart-items-list') as HTMLElement;
const emptyCart     = document.getElementById('empty-cart')      as HTMLElement;
const summaryCol    = document.getElementById('cart-summary')    as HTMLElement;
const btnClearCart  = document.getElementById('btn-clear-cart')  as HTMLButtonElement;
const btnCheckout   = document.getElementById('btn-checkout')    as HTMLButtonElement;

// Summary
const sumSubtotal   = document.getElementById('summary-subtotal') as HTMLElement;
const sumShipping   = document.getElementById('summary-shipping') as HTMLElement;
const sumTotal      = document.getElementById('summary-total')    as HTMLElement;

// Checkout modal
const modal         = document.getElementById('checkout-modal')  as HTMLElement;
const btnModalClose = document.getElementById('btn-modal-close') as HTMLButtonElement;

// Steps
const steps = [1, 2, 3].map(n => document.getElementById(`step-${n}`)!);
const stepEls = document.querySelectorAll<HTMLElement>('.step');
const stepLines = document.querySelectorAll<HTMLElement>('.step-line');

// Step 1
const coPhone   = document.getElementById('co-phone')   as HTMLInputElement;
const coAddress = document.getElementById('co-address') as HTMLInputElement;
const coNotes   = document.getElementById('co-notes')   as HTMLTextAreaElement;
const errPhone   = document.getElementById('err-phone')   as HTMLElement;
const errAddress = document.getElementById('err-address') as HTMLElement;

// Step 2
const errPayment    = document.getElementById('err-payment') as HTMLElement;

// Step 3 confirm
const confirmPhone    = document.getElementById('confirm-phone')    as HTMLElement;
const confirmAddress  = document.getElementById('confirm-address')  as HTMLElement;
const confirmNotes    = document.getElementById('confirm-notes')    as HTMLElement;
const confirmPayment  = document.getElementById('confirm-payment')  as HTMLElement;
const confirmItemsEl  = document.getElementById('confirm-items')    as HTMLElement;
const confirmSubtotal = document.getElementById('confirm-subtotal') as HTMLElement;
const confirmShipping = document.getElementById('confirm-shipping') as HTMLElement;
const confirmTotal    = document.getElementById('confirm-total')    as HTMLElement;
const btnConfirm      = document.getElementById('btn-confirm-order') as HTMLButtonElement;
const confirmBtnText  = document.getElementById('confirm-btn-text') as HTMLElement;
const confirmBtnSpinner = document.getElementById('confirm-btn-spinner') as HTMLElement;

// ─── Helpers ──────────────────────────────────────────────────────────────────
function fmt(n: number): string { return '$' + n.toLocaleString('es-AR'); }

function getSubtotal(): number {
  return cart.reduce((s, i) => s + i.precio * i.cantidad, 0);
}

// ─── Toast ────────────────────────────────────────────────────────────────────
let toastTimer: ReturnType<typeof setTimeout> | null = null;
function showToast(msg: string, type: 'success' | 'error' | '' = ''): void {
  const t = document.getElementById('toast')!;
  t.textContent = msg;
  t.className = `toast ${type}`;
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    t.classList.add('hide');
    t.addEventListener('animationend', () => { t.className = 'toast hidden'; }, { once: true });
  }, 2800);
}

// ─── Renderizar carrito ───────────────────────────────────────────────────────
function renderCart(): void {
  const isEmpty = cart.length === 0;

  // Visibilidad secciones
  cartToolbar.classList.toggle('hidden', isEmpty);
  emptyCart.classList.toggle('hidden', !isEmpty);
  summaryCol.classList.toggle('hidden', isEmpty);
  itemsList.innerHTML = '';

  if (isEmpty) {
    headerCount.textContent = '';
    return;
  }

  const totalItems = cart.reduce((s, i) => s + i.cantidad, 0);
  headerCount.textContent = `${totalItems} producto${totalItems !== 1 ? 's' : ''} en tu carrito`;

  // Renderizar cada item
  cart.forEach((item, idx) => {
    const div = document.createElement('div');
    div.className = 'cart-item';
    div.dataset.idx = String(idx);
    div.innerHTML = `
      <img class="item-img" src="${item.imagen}" alt="${item.nombre}"
           onerror="this.src='https://via.placeholder.com/80?text=?'" />
      <div class="item-info">
        <div class="item-name">${item.nombre}</div>
        <div class="item-unit-price">${fmt(item.precio)} c/u · Stock: ${item.stock}</div>
        <div class="item-qty-row">
          <button class="qty-btn-sm btn-minus" data-idx="${idx}" aria-label="Restar">−</button>
          <span class="qty-display">${item.cantidad}</span>
          <button class="qty-btn-sm btn-plus" data-idx="${idx}" aria-label="Sumar">+</button>
        </div>
      </div>
      <div class="item-right">
        <span class="item-subtotal">${fmt(item.precio * item.cantidad)}</span>
        <button class="btn-remove" data-idx="${idx}" aria-label="Eliminar ${item.nombre}">
          🗑️ Eliminar
        </button>
      </div>
    `;
    div.querySelector<HTMLButtonElement>('.btn-minus')!.disabled = item.cantidad <= 1;
    div.querySelector<HTMLButtonElement>('.btn-plus')!.disabled  = item.cantidad >= item.stock;
    itemsList.appendChild(div);
  });

  updateSummary();
  updateCartBadge();
}

function updateSummary(): void {
  const subtotal = getSubtotal();
  const total    = subtotal + COSTO_ENVIO;
  sumSubtotal.textContent  = fmt(subtotal);
  sumShipping.textContent  = COSTO_ENVIO > 0 ? fmt(COSTO_ENVIO) : '🎁 Gratis';
  sumTotal.textContent     = fmt(total);
}

// ─── Eventos: +/- cantidad y eliminar ─────────────────────────────────────────
itemsList.addEventListener('click', (e) => {
  const target = e.target as HTMLElement;

  // Restar
  if (target.classList.contains('btn-minus')) {
    const idx = Number(target.dataset.idx);
    if (cart[idx].cantidad > 1) {
      cart[idx].cantidad--;
      saveCart(cart);
      renderCart();
    }
    return;
  }

  // Sumar
  if (target.classList.contains('btn-plus')) {
    const idx = Number(target.dataset.idx);
    if (cart[idx].cantidad < cart[idx].stock) {
      cart[idx].cantidad++;
      saveCart(cart);
      renderCart();
    } else {
      showToast(`⚠️ Stock máximo alcanzado para "${cart[idx].nombre}"`, 'error');
    }
    return;
  }

  // Eliminar
  if (target.classList.contains('btn-remove') || target.closest('.btn-remove')) {
    const btn = (target.closest('.btn-remove') ?? target) as HTMLElement;
    const idx = Number(btn.dataset.idx);
    const nombre = cart[idx].nombre;

    // Animación de salida
    const itemEl = btn.closest<HTMLElement>('.cart-item');
    if (itemEl) {
      itemEl.classList.add('removing');
      itemEl.addEventListener('animationend', () => {
        cart.splice(idx, 1);
        saveCart(cart);
        renderCart();
        showToast(`🗑️ "${nombre}" eliminado del carrito`);
      }, { once: true });
    }
  }
});

// ─── Vaciar carrito ───────────────────────────────────────────────────────────
btnClearCart.addEventListener('click', () => {
  if (!confirm('¿Vaciar el carrito? Esta acción no se puede deshacer.')) return;
  clearCart();
  cart = [];
  renderCart();
  showToast('🗑️ Carrito vaciado');
});

// ─── CHECKOUT MODAL ───────────────────────────────────────────────────────────
function openModal(): void {
  modal.classList.remove('hidden');
  document.body.style.overflow = 'hidden';
  goToStep(1);
  // Pre-cargar teléfono del usuario si está disponible
  const user = JSON.parse(localStorage.getItem('foodstore_user') ?? '{}');
  if (user.celular && !coPhone.value) coPhone.value = user.celular;
}

function closeModal(): void {
  modal.classList.add('hidden');
  document.body.style.overflow = '';
}

btnCheckout.addEventListener('click', openModal);
btnModalClose.addEventListener('click', closeModal);
modal.addEventListener('click', (e) => { if (e.target === modal) closeModal(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeModal(); });

// ─── Stepper navigation ───────────────────────────────────────────────────────
function goToStep(n: number): void {

  // Mostrar/ocultar pasos
  steps.forEach((el, i) => el.classList.toggle('hidden', i !== n - 1));

  // Actualizar stepper visual
  stepEls.forEach((el, i) => {
    el.classList.remove('active', 'done');
    if (i + 1 === n) el.classList.add('active');
    if (i + 1 < n)  el.classList.add('done');
  });
  stepLines.forEach((line, i) => {
    line.classList.toggle('done', i < n - 1);
  });

  // Si llegamos al paso 3, rellenar la confirmación
  if (n === 3) fillConfirmation();
}

// Paso 1 → 2
document.getElementById('btn-next-1')!.addEventListener('click', () => {
  if (!validateStep1()) return;
  goToStep(2);
});
document.getElementById('btn-cancel-step1')!.addEventListener('click', closeModal);

// Paso 2 → 3
document.getElementById('btn-next-2')!.addEventListener('click', () => {
  if (!validateStep2()) return;
  goToStep(3);
});
document.getElementById('btn-back-2')!.addEventListener('click', () => goToStep(1));

// Paso 3 → atrás
document.getElementById('btn-back-3')!.addEventListener('click', () => goToStep(2));

// ─── Validaciones ─────────────────────────────────────────────────────────────
function validateStep1(): boolean {
  let ok = true;
  errPhone.textContent = '';
  errAddress.textContent = '';
  coPhone.classList.remove('error');
  coAddress.classList.remove('error');

  if (!coPhone.value.trim()) {
    errPhone.textContent = 'El teléfono es requerido.';
    coPhone.classList.add('error');
    ok = false;
  } else if (!/^[\d\s\+\-\(\)]{6,20}$/.test(coPhone.value.trim())) {
    errPhone.textContent = 'Ingresá un número de teléfono válido.';
    coPhone.classList.add('error');
    ok = false;
  }

  if (!coAddress.value.trim() || coAddress.value.trim().length < 5) {
    errAddress.textContent = 'Ingresá una dirección de al menos 5 caracteres.';
    coAddress.classList.add('error');
    ok = false;
  }

  return ok;
}

function validateStep2(): boolean {
  errPayment.textContent = '';
  const selected = document.querySelector<HTMLInputElement>('input[name="payment"]:checked');
  if (!selected) {
    errPayment.textContent = 'Seleccioná un método de pago.';
    return false;
  }
  return true;
}

// ─── Rellenar confirmación ────────────────────────────────────────────────────
const PAYMENT_LABELS: Record<string, string> = {
  EFECTIVO:       '💵 Efectivo (al recibir)',
  TARJETA:        '💳 Tarjeta (al recibir)',
  TRANSFERENCIA:  '🏦 Transferencia bancaria',
};

function fillConfirmation(): void {
  const subtotal = getSubtotal();
  const total    = subtotal + COSTO_ENVIO;
  const payment  = document.querySelector<HTMLInputElement>('input[name="payment"]:checked')?.value ?? '';

  confirmPhone.textContent   = `📞 ${coPhone.value.trim()}`;
  confirmAddress.textContent = `📍 ${coAddress.value.trim()}`;
  confirmNotes.textContent   = coNotes.value.trim() ? `📝 ${coNotes.value.trim()}` : '';
  confirmPayment.textContent = PAYMENT_LABELS[payment] ?? payment;

  confirmItemsEl.innerHTML = cart.map(i => `
    <li>
      <span>${i.nombre} × ${i.cantidad}</span>
      <span>${fmt(i.precio * i.cantidad)}</span>
    </li>`).join('');

  confirmSubtotal.textContent = fmt(subtotal);
  confirmShipping.textContent = COSTO_ENVIO > 0 ? fmt(COSTO_ENVIO) : 'Gratis';
  confirmTotal.textContent    = fmt(total);
}

// ─── Confirmar pedido ─────────────────────────────────────────────────────────
btnConfirm.addEventListener('click', async () => {
  confirmBtnText.classList.add('hidden');
  confirmBtnSpinner.classList.remove('hidden');
  btnConfirm.disabled = true;

  try {
    const payment = document.querySelector<HTMLInputElement>(
      'input[name="payment"]:checked'
    )!.value as FormaPago;

    // Simular pequeño delay de procesamiento
    await new Promise(r => setTimeout(r, 800));

    const pedido = createOrder(cart, payment);

    clearCart();
    cart = [];
    updateCartBadge();
    closeModal();
    renderCart();

    // Redirigir a Mis Pedidos con el ID del pedido recién creado
    sessionStorage.setItem('new_order_id', String(pedido.id));
    showToast('🎉 ¡Pedido confirmado! Redirigiendo…', 'success');

    setTimeout(() => {
      window.location.href = '/src/pages/client/orders/index.html';
    }, 1500);

  } catch (err) {
    console.error(err);
    confirmBtnText.textContent = '🎉 Confirmar Pedido';
    confirmBtnText.classList.remove('hidden');
    confirmBtnSpinner.classList.add('hidden');
    btnConfirm.disabled = false;
    showToast('❌ Ocurrió un error al confirmar el pedido.', 'error');
  }
});

// ─── Init ─────────────────────────────────────────────────────────────────────
renderCart();
