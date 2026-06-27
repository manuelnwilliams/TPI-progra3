import type { UsuarioSesion } from '../types/index.js';

const SESSION_KEY = 'foodstore_user';

/** Guarda el usuario en sesión (sin password). */
export function setSession(usuario: UsuarioSesion): void {
  localStorage.setItem(SESSION_KEY, JSON.stringify(usuario));
}

/** Obtiene el usuario en sesión, o null si no hay sesión activa. */
export function getSession(): UsuarioSesion | null {
  const raw = localStorage.getItem(SESSION_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as UsuarioSesion;
  } catch {
    return null;
  }
}

/** Elimina la sesión y redirige al login. */
export function logout(): void {
  localStorage.removeItem(SESSION_KEY);
  window.location.href = '/src/pages/auth/login/index.html';
}

/**
 * Verifica que haya sesión activa y que el rol coincida.
 * Si no, redirige al login (o al home si el rol no alcanza).
 */
export function requireAuth(rolRequerido?: 'ADMIN' | 'USUARIO'): UsuarioSesion {
  const user = getSession();
  if (!user) {
    window.location.href = '/src/pages/auth/login/index.html';
    throw new Error('No hay sesión activa');
  }
  if (rolRequerido && user.rol !== rolRequerido) {
    // USUARIO intentando acceder al panel admin → lo mandamos al home
    window.location.href = '/src/pages/store/home/index.html';
    throw new Error('Rol insuficiente');
  }
  return user;
}

/** Redirige al home según el rol del usuario. */
export function redirectByRole(rol: 'ADMIN' | 'USUARIO'): void {
  if (rol === 'ADMIN') {
    window.location.href = '/src/pages/admin/adminHome/index.html';
  } else {
    window.location.href = '/src/pages/store/home/index.html';
  }
}
