/**
 * Smart Campus Portal — js/auth.js
 * Handles login and signup using fetch() to the Node.js backend.
 * Also provides session guards for dashboard/admin pages.
 */

const API = 'http://localhost:3000/api';

// ── Session helpers ───────────────────────────────────────────

function getToken()    { return localStorage.getItem('cp_token'); }
function getSession()  { return JSON.parse(localStorage.getItem('cp_user') || 'null'); }

function saveSession(token, user) {
  localStorage.setItem('cp_token', token);
  localStorage.setItem('cp_user', JSON.stringify(user));
}

function clearSession() {
  localStorage.removeItem('cp_token');
  localStorage.removeItem('cp_user');
}

// ── Toast helper ──────────────────────────────────────────────

function authToast(message, icon = '✅') {
  const container = document.getElementById('toastContainer');
  if (!container) return;
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.innerHTML = `<span>${icon}</span> ${message}`;
  container.appendChild(toast);
  setTimeout(() => toast.remove(), 3200);
}

// ── Page-specific logic ───────────────────────────────────────

const page = document.body.dataset.page; // set via data-page on <body>

// LOGIN PAGE (index.html)
const loginForm = document.getElementById('loginForm');
if (loginForm) {
  // If already logged in, redirect immediately
  const session = getSession();
  if (session && getToken()) {
    window.location.href = session.role === 'admin' ? 'admin.html' : 'dashboard.html';
  }

  loginForm.addEventListener('submit', async function (e) {
    e.preventDefault();
    const btn   = document.getElementById('loginBtn');
    const email = document.getElementById('loginEmail').value.trim();
    const pass  = document.getElementById('loginPassword').value;
    const role  = document.getElementById('role').value;

    btn.textContent = 'Signing in…';
    btn.disabled    = true;

    try {
      const res  = await fetch(`${API}/auth/login`, {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ email, password: pass, role })
      });
      const data = await res.json();

      if (!res.ok) {
        authToast(data.error || 'Login failed.', '❌');
        btn.textContent = '🔐 Sign In';
        btn.disabled    = false;
        return;
      }

      saveSession(data.token, data.user);
      authToast('Welcome back, ' + data.user.name + '!', '🌿');

      setTimeout(() => {
        window.location.href = data.user.role === 'admin' ? 'admin.html' : 'dashboard.html';
      }, 600);

    } catch (err) {
      authToast('Cannot reach server. Is the backend running?', '⚠️');
      btn.textContent = '🔐 Sign In';
      btn.disabled    = false;
    }
  });
}

// SIGNUP PAGE (signup.html)
const signupForm = document.getElementById('signupForm');
if (signupForm) {
  signupForm.addEventListener('submit', async function (e) {
    e.preventDefault();
    const btn     = document.getElementById('signupBtn');
    const name    = document.getElementById('sName').value.trim();
    const email   = document.getElementById('sEmail').value.trim();
    const role    = document.getElementById('sRole').value;
    const pass    = document.getElementById('sPassword').value;
    const confirm = document.getElementById('sConfirm').value;

    if (pass !== confirm) {
      authToast('Passwords do not match.', '❌');
      return;
    }
    if (pass.length < 6) {
      authToast('Password must be at least 6 characters.', '⚠️');
      return;
    }

    btn.textContent = 'Creating account…';
    btn.disabled    = true;

    try {
      const res  = await fetch(`${API}/auth/signup`, {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ name, email, password: pass, role })
      });
      const data = await res.json();

      if (!res.ok) {
        authToast(data.error || 'Signup failed.', '❌');
        btn.textContent = '✏️ Create Account';
        btn.disabled    = false;
        return;
      }

      saveSession(data.token, data.user);
      authToast('Account created! Redirecting…', '🌿');

      setTimeout(() => {
        window.location.href = data.user.role === 'admin' ? 'admin.html' : 'dashboard.html';
      }, 700);

    } catch (err) {
      authToast('Cannot reach server. Is the backend running?', '⚠️');
      btn.textContent = '✏️ Create Account';
      btn.disabled    = false;
    }
  });
}

// ── Logout ────────────────────────────────────────────────────

document.querySelectorAll('.btn-logout').forEach(btn => {
  btn.addEventListener('click', function (e) {
    e.preventDefault();
    clearSession();
    window.location.href = 'index.html';
  });
});

// ── Auth Guard (dashboard.html & admin.html) ──────────────────
// Redirect to login if no valid session

function guardPage(requiredRole) {
  const session = getSession();
  const token   = getToken();

  if (!session || !token) {
    window.location.href = 'index.html';
    return false;
  }
  if (requiredRole && session.role !== requiredRole) {
    // Wrong role — send to their correct page
    window.location.href = session.role === 'admin' ? 'admin.html' : 'dashboard.html';
    return false;
  }
  return true;
}
