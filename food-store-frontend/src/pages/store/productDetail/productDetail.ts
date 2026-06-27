import '../../../style.css';
import './productDetail.css';
import { requireAuth } from '../../../utils/auth.js';
import { fetchProductos } from '../../../utils/fetchData.js';
import { addToCart } from '../../../utils/cart.js';
import { renderNavbar, updateCartBadge } from '../../../utils/navbar.js';
import type { Producto } from '../../../types/index.js';

requireAuth();
renderNavbar({ showCart: true, showOrders: true });

// ─── Leer ?id= de la URL ──────────────────────────────────────────────────────
const params    = new URLSearchParams(window.location.search);
const productId = Number(params.get('id'));

// ─── Referencias DOM ──────────────────────────────────────────────────────────
const loadingEl  = document.getElementById('loading-state') as HTMLElement;
const errorEl    = document.getElementById('error-state')   as HTMLElement;
const contentEl  = document.getElementById('detail-content') as HTMLElement;

const imgEl       = document.getElementById('detail-img')        as HTMLImageElement;
const catTagEl    = document.getElementById('detail-cat-tag')     as HTMLElement;
const availEl     = document.getElementById('detail-avail-badge') as HTMLElement;
const nameEl      = document.getElementById('detail-name')        as HTMLElement;
const descEl      = document.getElementById('detail-desc')        as HTMLElement;
const priceEl     = document.getElementById('detail-price')       as HTMLElement;
const stockEl     = document.getElementById('detail-stock')       as HTMLElement;
const qtyValueEl  = document.getElementById('qty-value')          as HTMLElement;
const btnMinus    = document.getElementById('btn-minus')          as HTMLButtonElement;
const btnPlus     = document.getElementById('btn-plus')           as HTMLButtonElement;
const btnAddCart  = document.getElementById('btn-add-cart')       as HTMLButtonElement;
const addSuccess  = document.getElementById('add-success')        as HTMLElement;
const qtyWrap     = document.getElementById('quantity-wrap')      as HTMLElement;

// ─── Estado de cantidad ───────────────────────────────────────────────────────
let quantity = 1;
let product: Producto | null = null;

function updateQtyUI(): void {
  qtyValueEl.textContent = String(quantity);
  btnMinus.disabled = quantity <= 1;
  btnPlus.disabled  = !product || quantity >= product.stock;
}

btnMinus.addEventListener('click', () => {
  if (quantity > 1) { quantity--; updateQtyUI(); }
});
btnPlus.addEventListener('click', () => {
  if (product && quantity < product.stock) { quantity++; updateQtyUI(); }
});

// ─── Cargar producto ──────────────────────────────────────────────────────────
async function init(): Promise<void> {
  if (!productId || isNaN(productId)) { showError(); return; }

  try {
    const products = await fetchProductos();
    product = products.find(p => p.id === productId) ?? null;

    if (!product) { showError(); return; }

    renderProduct(product);
  } catch {
    showError();
  }
}

function renderProduct(p: Producto): void {
  document.title = `${p.nombre} – Food Store`;

  const available = p.disponible && p.stock > 0;

  // Imagen
  imgEl.src = p.imagen;
  imgEl.alt = p.nombre;
  imgEl.onerror = () => { imgEl.src = 'https://via.placeholder.com/500?text=Sin+imagen'; };

  // Tags
  catTagEl.textContent = p.categoria.nombre;

  availEl.className = `badge ${available ? 'badge-terminado' : 'badge-cancelado'}`;
  availEl.textContent = available ? '✔ Disponible' : '✖ No disponible';

  // Textos
  nameEl.textContent = p.nombre;
  descEl.textContent = p.descripcion;
  priceEl.textContent = '$' + p.precio.toLocaleString('es-AR');
  stockEl.textContent = `${p.stock} unidad${p.stock !== 1 ? 'es' : ''} en stock`;

  // Controles según disponibilidad
  if (!available) {
    qtyWrap.classList.add('hidden');
    btnAddCart.disabled = true;
    btnAddCart.textContent = '✖ No disponible';
    btnAddCart.classList.add('btn-ghost');
    btnAddCart.classList.remove('btn-primary');
  } else {
    updateQtyUI();
  }

  // Mostrar contenido
  loadingEl.classList.add('hidden');
  contentEl.classList.remove('hidden');
}

function showError(): void {
  loadingEl.classList.add('hidden');
  errorEl.classList.remove('hidden');
}

// ─── Agregar al carrito ───────────────────────────────────────────────────────
btnAddCart.addEventListener('click', () => {
  if (!product || !product.disponible || product.stock === 0) return;

  addToCart({
    productoId: product.id,
    nombre:     product.nombre,
    precio:     product.precio,
    imagen:     product.imagen,
    cantidad:   quantity,
    stock:      product.stock,
  });

  updateCartBadge();

  // Feedback
  addSuccess.classList.remove('hidden');
  btnAddCart.textContent = '✅ Agregado';
  btnAddCart.disabled = true;

  setTimeout(() => {
    addSuccess.classList.add('hidden');
    btnAddCart.textContent = '🛒 Agregar al Carrito';
    btnAddCart.disabled = false;
    quantity = 1;
    updateQtyUI();
  }, 3000);
});

init();
