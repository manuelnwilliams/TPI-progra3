import type {
  Usuario,
  Producto,
  Categoria,
  Pedido,
} from '../types/index.js';

const BASE = '/data';

async function fetchJSON<T>(path: string): Promise<T> {
  const res = await fetch(path);
  if (!res.ok) throw new Error(`Error al cargar ${path}: ${res.status}`);
  return res.json() as Promise<T>;
}

export const fetchUsuarios  = () => fetchJSON<Usuario[]>(`${BASE}/usuarios.json`);
export const fetchProductos = () => fetchJSON<Producto[]>(`${BASE}/productos.json`);
export const fetchCategorias = () => fetchJSON<Categoria[]>(`${BASE}/categorias.json`);
export const fetchPedidos   = () => fetchJSON<Pedido[]>(`${BASE}/pedidos.json`);
