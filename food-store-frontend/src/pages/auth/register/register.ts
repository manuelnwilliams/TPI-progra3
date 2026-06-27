import '../../../style.css';
import { fetchUsuarios } from '../../../utils/fetchData.js';
import { setSession, getSession } from '../../../utils/auth.js';
import type { Usuario, UsuarioSesion } from '../../../types/index.js';

// ─── Si ya hay sesión, redirigir ──────────────────────────────────────────────
const existing = getSession();
if (existing) {
  window.location.href = existing.rol === 'ADMIN'
    ? '/src/pages/admin/adminHome/index.html'
    : '/src/pages/store/home/index.html';
}

// ─── Referencias DOM ──────────────────────────────────────────────────────────
const form            = document.getElementById('form-register')    as HTMLFormElement;
const nombreInput     = document.getElementById('nombre')           as HTMLInputElement;
const apellidoInput   = document.getElementById('apellido')         as HTMLInputElement;
const emailInput      = document.getElementById('email')            as HTMLInputElement;
const celularInput    = document.getElementById('celular')          as HTMLInputElement;
const passInput       = document.getElementById('password')         as HTMLInputElement;
const confirmInput    = document.getElementById('confirm-password') as HTMLInputElement;
const togglePass      = document.getElementById('toggle-pass')      as HTMLButtonElement;
const toggleConfirm   = document.getElementById('toggle-confirm')   as HTMLButtonElement;
const btnSubmit       = document.getElementById('btn-submit')       as HTMLButtonElement;
const btnText         = document.getElementById('btn-text')         as HTMLElement;
const btnSpinner      = document.getElementById('btn-spinner')      as HTMLElement;
const alertError      = document.getElementById('alert-error')      as HTMLElement;
const alertMsg        = document.getElementById('alert-msg')        as HTMLElement;
const alertSuccess    = document.getElementById('alert-success')    as HTMLElement;
const strengthBar     = document.getElementById('pass-strength-bar') as HTMLElement;
const strengthLabel   = document.getElementById('pass-strength-label') as HTMLElement;

const errorFields: Record<string, HTMLElement> = {
  nombre:   document.getElementById('error-nombre')   as HTMLElement,
  apellido: document.getElementById('error-apellido') as HTMLElement,
  email:    document.getElementById('error-email')    as HTMLElement,
  celular:  document.getElementById('error-celular')  as HTMLElement,
  password: document.getElementById('error-password') as HTMLElement,
  confirm:  document.getElementById('error-confirm')  as HTMLElement,
};

// ─── Toggle passwords ─────────────────────────────────────────────────────────
function makeToggle(btn: HTMLButtonElement, input: HTMLInputElement): void {
  btn.addEventListener('click', () => {
    const show = input.type === 'text';
    input.type = show ? 'password' : 'text';
    btn.textContent = show ? '👁️' : '🙈';
  });
}
makeToggle(togglePass, passInput);
makeToggle(toggleConfirm, confirmInput);

// ─── Fortaleza de contraseña ──────────────────────────────────────────────────
passInput.addEventListener('input', () => {
  const val = passInput.value;
  const score = getPasswordScore(val);
  const levels = ['', 'Muy débil', 'Débil', 'Regular', 'Fuerte', 'Muy fuerte'];
  const colors = ['', '#EF4444', '#F97316', '#EAB308', '#22C55E', '#16A34A'];
  strengthBar.style.width  = `${(score / 5) * 100}%`;
  strengthBar.style.background = colors[score];
  strengthLabel.textContent = val ? levels[score] : '';
  strengthLabel.style.color = colors[score];
});

function getPasswordScore(pass: string): number {
  let score = 0;
  if (pass.length >= 6)  score++;
  if (pass.length >= 10) score++;
  if (/[A-Z]/.test(pass)) score++;
  if (/[0-9]/.test(pass)) score++;
  if (/[^a-zA-Z0-9]/.test(pass)) score++;
  return score;
}

// ─── Validación ───────────────────────────────────────────────────────────────
function clearErrors(): void {
  Object.values(errorFields).forEach(el => el.textContent = '');
  [nombreInput, apellidoInput, emailInput, celularInput, passInput, confirmInput]
    .forEach(i => i.classList.remove('error'));
  alertError.classList.add('hidden');
  alertSuccess.classList.add('hidden');
}

function fieldError(input: HTMLInputElement, key: string, msg: string): void {
  input.classList.add('error');
  errorFields[key].textContent = msg;
}

async function validateForm(): Promise<boolean> {
  clearErrors();
  let valid = true;

  if (!nombreInput.value.trim()) {
    fieldError(nombreInput, 'nombre', 'El nombre es requerido.');
    valid = false;
  }
  if (!apellidoInput.value.trim()) {
    fieldError(apellidoInput, 'apellido', 'El apellido es requerido.');
    valid = false;
  }

  const email = emailInput.value.trim();
  if (!email) {
    fieldError(emailInput, 'email', 'El email es requerido.');
    valid = false;
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    fieldError(emailInput, 'email', 'Ingresá un email con formato válido.');
    valid = false;
  } else {
    // Verificar que el email no esté ya registrado
    try {
      const usuarios = await fetchUsuarios();
      const existe = usuarios.some(u => u.mail.toLowerCase() === email.toLowerCase());
      if (existe) {
        fieldError(emailInput, 'email', 'Este email ya está registrado.');
        valid = false;
      }
    } catch {
      // Si no se puede verificar, dejamos pasar (error de red)
    }
  }

  if (passInput.value.length < 6) {
    fieldError(passInput, 'password', 'La contraseña debe tener al menos 6 caracteres.');
    valid = false;
  }

  if (passInput.value !== confirmInput.value) {
    fieldError(confirmInput, 'confirm', 'Las contraseñas no coinciden.');
    valid = false;
  }

  return valid;
}

// ─── Loading state ────────────────────────────────────────────────────────────
function setLoading(on: boolean): void {
  btnSubmit.disabled = on;
  btnText.classList.toggle('hidden', on);
  btnSpinner.classList.toggle('hidden', !on);
}

// ─── Submit ───────────────────────────────────────────────────────────────────
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const valid = await validateForm();
  if (!valid) return;

  setLoading(true);

  try {
    // Construir nuevo usuario (en memoria/localStorage, sin persistencia real)
    const nuevosUsuarios: Usuario[] = JSON.parse(
      localStorage.getItem('foodstore_extra_users') ?? '[]'
    );

    const todosLosUsuarios = await fetchUsuarios();
    const nextId = Math.max(...todosLosUsuarios.map(u => u.id), ...nuevosUsuarios.map(u => u.id), 0) + 1;

    const nuevoUsuario: Usuario = {
      id: nextId,
      nombre:   nombreInput.value.trim(),
      apellido: apellidoInput.value.trim(),
      mail:     emailInput.value.trim(),
      celular:  celularInput.value.trim() || '',
      rol:      'USUARIO',
      password: passInput.value,
    };

    // Persistir en localStorage para que el login pueda encontrarlo
    nuevosUsuarios.push(nuevoUsuario);
    localStorage.setItem('foodstore_extra_users', JSON.stringify(nuevosUsuarios));

    // Auto-login: guardar sesión sin password
    const { password: _pw, ...sesion } = nuevoUsuario;
    setSession(sesion as UsuarioSesion);

    // Mostrar éxito y redirigir
    alertSuccess.classList.remove('hidden');
    btnText.classList.remove('hidden');
    btnText.textContent = '✅ Cuenta creada…';
    btnSpinner.classList.add('hidden');

    setTimeout(() => {
      window.location.href = '/src/pages/store/home/index.html';
    }, 1000);

  } catch (err) {
    console.error(err);
    alertMsg.textContent = 'Ocurrió un error al crear la cuenta. Intentá de nuevo.';
    alertError.classList.remove('hidden');
    setLoading(false);
  }
});

// ─── Limpiar errores al escribir ──────────────────────────────────────────────
[nombreInput, apellidoInput, emailInput, celularInput, passInput, confirmInput].forEach(input => {
  input.addEventListener('input', () => {
    input.classList.remove('error');
    alertError.classList.add('hidden');
  });
});
