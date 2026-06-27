import '../../../style.css';
import './home.css';
import { requireAuth } from '../../../utils/auth.js';
import { fetchProductos, fetchCategorias } from '../../../utils/fetchData.js';
import { addToCart } from '../../../utils/cart.js';
import { renderNavbar, updateCartBadge } from '../../../utils/navbar.js';
import type { Producto, Categoria } from '../../../types/index.js';

// ─── Guard: requiere sesión activa ────────────────────────────────────────────
requireAuth();

// ─── Estado global ────────────────────────────────────────────────────────────
let allProducts: Producto[]     = [];
let categories: Categoria[]     = [];
let selectedCatId: number       = 0;   // 0 = todos
let searchTerm: string          = '';
let sortOrder: string           = '';

// ─── Referencias DOM ──────────────────────────────────────────────────────────
const categoryList  = document.getElementById('category-list')  as HTMLUListElement;
const searchInput   = document.getElementById('search-input')   as HTMLInputElement;
const searchClear   = document.getElementById('search-clear')   as HTMLButtonElement;
const sortSelect    = document.getElementById('sort-select')    as HTMLSelectElement;
const sectionTitle  = document.getElementById('section-title')  as HTMLHeadingElement;
const resultsCount  = document.getElementById('results-count')  as HTMLSpanElement;
const productGrid   = document.getElementById('product-grid')   as HTMLDivElement;
const loadingState  = document.getElementById('loading-state')  as HTMLDivElement;
const emptyState    = document.getElementById('empty-state')    as HTMLDivElement;
const btnClearFilters = document.getElementById('btn-clear-filters') as HTMLButtonElement;

// ─── Íconos por categoría ─────────────────────────────────────────────────────
const CAT_ICONS: Record<string, string> = {
  'hamburguesas': '🍔',
  'pizzas':       '🍕',
  'empanadas':    '🥟',
  'bebidas':      '🥤',
  'papas fritas': '🍟',
};
function getCatIcon(nombre: string): string {
  return CAT_ICONS[nombre.toLowerCase()] ?? '🍽️';
}

// ─── Navbar ───────────────────────────────────────────────────────────────────
renderNavbar({ active: 'home', showCart: true, showOrders: true });

// ─── Inicialización ───────────────────────────────────────────────────────────
async function init(): Promise<void> {
  try {
    [allProducts, categories] = await Promise.all([fetchProductos(), fetchCategorias()]);
    renderCategories();
    renderProducts();
    showGrid();
  } catch (err) {
    console.error('Error cargando datos:', err);
    loadingState.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">⚠️</div>
        <h3>Error al cargar productos</h3>
        <p>No se pudo conectar. Revisá que los archivos JSON estén en <code>public/data/</code>.</p>
      </div>`;
  }
}

// ─── Renderizar sidebar de categorías ─────────────────────────────────────────
function renderCategories(): void {
  const items = categories.map(cat => `
    <li>
      <button class="cat-btn" data-id="${cat.id}">
        <span class="cat-icon">${getCatIcon(cat.nombre)}</span>
        <span>${cat.nombre}</span>
      </button>
    </li>
  `).join('');

  // Insertar después del primer <li> (Todos los productos)
  const firstLi = categoryList.querySelector('li')!;
  firstLi.insertAdjacentHTML('afterend', items);

  // Evento delegado en el <ul>
  categoryList.addEventListener('click', (e) => {
    const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('.cat-btn');
    if (!btn) return;
    selectedCatId = Number(btn.dataset.id);
    categoryList.querySelectorAll('.cat-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    renderProducts();
  });
}

// ─── Filtrado + ordenamiento ──────────────────────────────────────────────────
function getFiltered(): Producto[] {
  let list = allProducts.filter(p => p.disponible && !p.eliminado);

  // Filtro categoría
  if (selectedCatId !== 0) {
    list = list.filter(p => p.categoria.id === selectedCatId);
  }

  // Búsqueda
  if (searchTerm) {
    const q = searchTerm.toLowerCase();
    list = list.filter(p =>
      p.nombre.toLowerCase().includes(q) ||
      p.descripcion.toLowerCase().includes(q)
    );
  }

  // Ordenamiento
  switch (sortOrder) {
    case 'name-asc':   list.sort((a, b) => a.nombre.localeCompare(b.nombre)); break;
    case 'name-desc':  list.sort((a, b) => b.nombre.localeCompare(a.nombre)); break;
    case 'price-asc':  list.sort((a, b) => a.precio - b.precio);              break;
    case 'price-desc': list.sort((a, b) => b.precio - a.precio);              break;
  }

  return list;
}

// ─── Renderizar cards ─────────────────────────────────────────────────────────
function renderProducts(): void {
  const products = getFiltered();

  // Actualizar encabezado
  const catName = selectedCatId === 0
    ? 'Todos los Productos'
    : (categories.find(c => c.id === selectedCatId)?.nombre ?? 'Productos');
  sectionTitle.textContent = catName;
  resultsCount.textContent = `${products.length} producto${products.length !== 1 ? 's' : ''}`;

  if (products.length === 0) {
    productGrid.classList.add('hidden');
    emptyState.classList.remove('hidden');
    return;
  }

  emptyState.classList.add('hidden');
  productGrid.classList.remove('hidden');

  productGrid.innerHTML = products.map(p => buildCard(p)).join('');

  // Eventos en las cards
  productGrid.querySelectorAll<HTMLElement>('.product-card').forEach(card => {
    const id = Number(card.dataset.id);

    // Click en la card → detalle (excepto si hace click en el botón del carrito)
    card.addEventListener('click', (e) => {
      const target = e.target as HTMLElement;
      if (target.closest('.btn-add-cart')) return;
      goToDetail(id);
    });
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') goToDetail(id);
    });
  });

  // Botones agregar al carrito
  productGrid.querySelectorAll<HTMLButtonElement>('.btn-add-cart').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const id = Number(btn.dataset.id);
      const product = allProducts.find(p => p.id === id);
      if (!product) return;

      addToCart({
        productoId: product.id,
        nombre:     product.nombre,
        precio:     product.precio,
        imagen:     product.imagen,
        cantidad:   1,
        stock:      product.stock,
      });

      updateCartBadge();
      showToast(`🛒 "${product.nombre}" agregado al carrito`);

      // Feedback visual breve
      btn.textContent = '✅';
      btn.disabled = true;
      setTimeout(() => {
        btn.textContent = '＋';
        btn.disabled = false;
      }, 1200);
    });
  });
}

function buildCard(p: Producto): string {
  const available = p.disponible && p.stock > 0;
  const price = formatPrice(p.precio);

  return `
    <article
      class="product-card${!available ? ' unavailable' : ''}"
      data-id="${p.id}"
      tabindex="${available ? '0' : '-1'}"
      role="button"
      aria-label="Ver detalle de ${p.nombre}"
    >
      <div class="card-img-wrap">
        <img
          class="card-img"
          src="${p.imagen}"
          alt="${p.nombre}"
          loading="lazy"
          onerror="this.src='https://via.placeholder.com/300x165?text=Sin+imagen'"
        />
        <span class="card-badge ${available ? 'avail' : 'unavail'}">
          ${available ? '✔ Disponible' : '✖ No disponible'}
        </span>
        <span class="card-cat-tag">${p.categoria.nombre}</span>
      </div>
      <div class="card-body">
        <h3 class="card-name">${p.nombre}</h3>
        <p class="card-desc">${p.descripcion}</p>
        <div class="card-footer">
          <div class="card-price">
            ${price}
            <small>Stock: ${p.stock}</small>
          </div>
          <button
            class="btn-add-cart"
            data-id="${p.id}"
            title="Agregar al carrito"
            aria-label="Agregar ${p.nombre} al carrito"
            ${!available ? 'disabled' : ''}
          >＋</button>
        </div>
      </div>
    </article>`;
}

function goToDetail(id: number): void {
  window.location.href = `/src/pages/store/productDetail/index.html?id=${id}`;
}

function formatPrice(n: number): string {
  return '$' + n.toLocaleString('es-AR');
}

function showGrid(): void {
  loadingState.classList.add('hidden');
  productGrid.classList.remove('hidden');
}

// ─── Toast notification ───────────────────────────────────────────────────────
let toastTimeout: ReturnType<typeof setTimeout> | null = null;

function showToast(msg: string): void {
  // Remover toast anterior si existe
  document.querySelector('.toast')?.remove();
  if (toastTimeout) clearTimeout(toastTimeout);

  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.textContent = msg;
  document.body.appendChild(toast);

  toastTimeout = setTimeout(() => {
    toast.classList.add('hide');
    toast.addEventListener('animationend', () => toast.remove());
  }, 2500);
}

// ─── Búsqueda en tiempo real ──────────────────────────────────────────────────
let searchDebounce: ReturnType<typeof setTimeout>;

searchInput.addEventListener('input', () => {
  searchTerm = searchInput.value.trim();
  searchClear.classList.toggle('hidden', !searchTerm);
  clearTimeout(searchDebounce);
  searchDebounce = setTimeout(renderProducts, 220);
});

searchClear.addEventListener('click', () => {
  searchInput.value = '';
  searchTerm = '';
  searchClear.classList.add('hidden');
  searchInput.focus();
  renderProducts();
});

// ─── Ordenamiento ─────────────────────────────────────────────────────────────
sortSelect.addEventListener('change', () => {
  sortOrder = sortSelect.value;
  renderProducts();
});

// ─── Limpiar filtros ──────────────────────────────────────────────────────────
function clearFilters(): void {
  searchInput.value = '';
  searchTerm = '';
  sortSelect.value = '';
  sortOrder = '';
  selectedCatId = 0;
  searchClear.classList.add('hidden');
  categoryList.querySelectorAll('.cat-btn').forEach((b, i) => {
    b.classList.toggle('active', i === 0);
  });
  renderProducts();
}

btnClearFilters.addEventListener('click', clearFilters);

// ─── Arrancar ─────────────────────────────────────────────────────────────────
init();
