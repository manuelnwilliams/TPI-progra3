import '../../../style.css';
import { fetchUsuarios } from '../../../utils/fetchData.js';
import { setSession, redirectByRole, getSession } from '../../../utils/auth.js';
import type { Usuario } from '../../../types/index.js';

// ─── Si ya hay sesión, redirigir ──────────────────────────────────────────────
const existing = getSession();
if (existing) redirectByRole(existing.rol);

// ─── Referencias DOM ──────────────────────────────────────────────────────────
const form        = document.getElementById('form-login')     as HTMLFormElement;
const emailInput  = document.getElementById('email')          as HTMLInputElement;
const passInput   = document.getElementById('password')       as HTMLInputElement;
const togglePass  = document.getElementById('toggle-pass')    as HTMLButtonElement;
const btnSubmit   = document.getElementById('btn-submit')     as HTMLButtonElement;
const btnText     = document.getElementById('btn-text')       as HTMLElement;
const btnSpinner  = document.getElementById('btn-spinner')    as HTMLElement;
const alertError  = document.getElementById('alert-error')    as HTMLElement;
const alertMsg    = document.getElementById('alert-msg')      as HTMLElement;
const errorEmail  = document.getElementById('error-email')    as HTMLElement;
const errorPass   = document.getElementById('error-password') as HTMLElement;

// ─── Toggle mostrar/ocultar contraseña ───────────────────────────────────────
togglePass.addEventListener('click', () => {
  const isText = passInput.type === 'text';
  passInput.type = isText ? 'password' : 'text';
  togglePass.textContent = isText ? '👁️' : '🙈';
});

// ─── Chips de demo ────────────────────────────────────────────────────────────
document.querySelectorAll<HTMLElement>('.demo-chip').forEach(chip => {
  chip.addEventListener('click', () => {
    emailInput.value = chip.dataset.mail ?? '';
    passInput.value  = chip.dataset.pass ?? '';
    clearErrors();
  });
});

// ─── Validación ───────────────────────────────────────────────────────────────
function validateForm(): boolean {
  let valid = true;
  clearErrors();

  if (!emailInput.value.trim()) {
    showFieldError(emailInput, errorEmail, 'El email es requerido.');
    valid = false;
  } else if (!isValidEmail(emailInput.value.trim())) {
    showFieldError(emailInput, errorEmail, 'Ingresá un email válido.');
    valid = false;
  }

  if (!passInput.value) {
    showFieldError(passInput, errorPass, 'La contraseña es requerida.');
    valid = false;
  }

  return valid;
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function showFieldError(input: HTMLInputElement, errorEl: HTMLElement, msg: string): void {
  input.classList.add('error');
  errorEl.textContent = msg;
}

function clearErrors(): void {
  [emailInput, passInput].forEach(i => i.classList.remove('error'));
  [errorEmail, errorPass].forEach(e => e.textContent = '');
  alertError.classList.add('hidden');
}

function showGlobalError(msg: string): void {
  alertMsg.textContent = msg;
  alertError.classList.remove('hidden');
}

// ─── Estado loading ───────────────────────────────────────────────────────────
function setLoading(on: boolean): void {
  btnSubmit.disabled = on;
  btnText.classList.toggle('hidden', on);
  btnSpinner.classList.toggle('hidden', !on);
}

// ─── Submit ───────────────────────────────────────────────────────────────────
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!validateForm()) return;

  setLoading(true);

  try {
    const usuarios: Usuario[] = await fetchUsuarios();
    const mail = emailInput.value.trim().toLowerCase();
    const pass = passInput.value;

    const match = usuarios.find(
      u => u.mail.toLowerCase() === mail && u.password === pass
    );

    if (!match) {
      showGlobalError('Email o contraseña incorrectos. Verificá tus datos.');
      setLoading(false);
      return;
    }

    // Guardar sesión sin la contraseña
    const { password: _pw, ...sesion } = match;
    setSession(sesion);

    // Feedback breve antes de redirigir
    btnText.classList.remove('hidden');
    btnText.textContent = '✅ Ingresando…';
    btnSpinner.classList.add('hidden');

    setTimeout(() => redirectByRole(sesion.rol), 600);

  } catch (err) {
    console.error(err);
    showGlobalError('No se pudo conectar con el servidor. Intentá de nuevo.');
    setLoading(false);
  }
});

// ─── Limpiar error al escribir ────────────────────────────────────────────────
emailInput.addEventListener('input', () => {
  emailInput.classList.remove('error');
  errorEmail.textContent = '';
  alertError.classList.add('hidden');
});
passInput.addEventListener('input', () => {
  passInput.classList.remove('error');
  errorPass.textContent = '';
  alertError.classList.add('hidden');
});
