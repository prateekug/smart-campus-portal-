/**
 * Smart Campus Portal — js/script.js
 * Student & Admin dashboard logic using fetch() API.
 * Supports image upload via FormData.
 *
 * NOTE: API, getToken(), and getSession() are defined in auth.js (loaded first).
 * Do NOT redefine them here — duplicate const declarations crash the page.
 */

// ── Toast ─────────────────────────────────────────────────────
function showToast(message, icon = '✅') {
  const container = document.getElementById('toastContainer');
  if (!container) return;
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.innerHTML = `<span>${icon}</span> ${message}`;
  container.appendChild(toast);
  setTimeout(() => toast.remove(), 3200);
}

// ── Helpers ───────────────────────────────────────────────────
function typePill(type) {
  const map = {
    'IT Issue':      ['type-it',          '💻'],
    'Maintenance':   ['type-maintenance', '🔧'],
    'Lab Equipment': ['type-lab',         '🔬'],
    'Other':         ['type-other',       '📌'],
  };
  const [cls, icon] = map[type] || map['Other'];
  return `<span class="type-pill ${cls}">${icon} ${type}</span>`;
}

function statusBadge(status) {
  if (status === 'Pending')     return `<span class="badge badge-pending">⏳ Pending</span>`;
  if (status === 'In Progress') return `<span class="badge badge-progress">🔧 In Progress</span>`;
  if (status === 'Resolved')    return `<span class="badge badge-resolved">✅ Resolved</span>`;
  return `<span class="badge">${status}</span>`;
}

function priorityLabel(p) {
  if (p === 'High')   return `<span class="priority-high">🔴 High</span>`;
  if (p === 'Medium') return `<span class="priority-medium">🟡 Medium</span>`;
  return `<span class="priority-low">🟢 Low</span>`;
}

function authHeader() {
  return { 'Authorization': `Bearer ${getToken()}` };
}

function resolutionNote(message) {
  const text = message && message.toString().trim();
  if (!text) {
    return `<span style="color:var(--text-muted);font-size:0.88rem;">No admin message</span>`;
  }
  return `<div style="font-size:0.88rem; color:var(--green-400); line-height:1.35; white-space:normal; word-break:break-word; max-width:240px;">🗣️ ${text}</div>`;
}

let pendingResolveId = null;
const resolutionModal = document.getElementById('resolutionModal');
const resolutionText = document.getElementById('resolutionText');
const closeModalBtn = document.getElementById('closeModal');
const submitResolutionBtn = document.getElementById('submitResolution');

function showResolutionModal(id) {
  pendingResolveId = id;
  if (resolutionText) {
    const req = allAdminRequests.find(r => r.id === id);
    resolutionText.value = req && req.resolution_message ? req.resolution_message : '';
  }
  if (resolutionModal) resolutionModal.classList.add('active');
}

function hideResolutionModal() {
  pendingResolveId = null;
  if (resolutionModal) resolutionModal.classList.remove('active');
}

if (closeModalBtn) {
  closeModalBtn.addEventListener('click', function (e) {
    e.preventDefault();
    hideResolutionModal();
  });
}

if (submitResolutionBtn) {
  submitResolutionBtn.addEventListener('click', async function (e) {
    e.preventDefault();
    if (!pendingResolveId) return;

    const message = resolutionText ? resolutionText.value.trim() : '';
    if (!message) {
      showToast('Please enter a resolution message.', '⚠️');
      return;
    }

    try {
      const res  = await fetch(`${API}/requests/${pendingResolveId}/status`, {
        method:  'PUT',
        headers: { ...authHeader(), 'Content-Type': 'application/json', 'Cache-Control': 'no-cache' },
        body:    JSON.stringify({ status: 'Resolved', resolution_message: message })
      });
      const data = await res.json();

      if (!res.ok) {
        showToast(data.error || 'Failed to resolve request.', '❌');
        return;
      }

      const req = allAdminRequests.find(r => r.id === pendingResolveId);
      if (req) {
        req.status = 'Resolved';
        req.resolution_message = message;
      }

      renderAdminTable();
      updateAdminStats(allAdminRequests);
      showToast(`Request #${pendingResolveId} resolved.`, '✅');
    } catch {
      showToast('Cannot reach server.', '⚠️');
    } finally {
      hideResolutionModal();
    }
  });
}

// Render a small image thumbnail (or dash if none)
function imgThumb(image_url) {
  if (!image_url) return '<span style="color:var(--text-muted);font-size:0.8rem;">—</span>';
  const src = `http://localhost:3000${image_url}`;
  return `<a href="${src}" target="_blank" title="View full image">
    <img src="${src}" alt="proof"
      style="width:48px;height:48px;object-fit:cover;border-radius:6px;border:1px solid rgba(16,185,129,0.3);cursor:pointer;" />
  </a>`;
}

// ── LOGOUT ─────────────────────────────────────────────────────
document.querySelectorAll('.btn-logout').forEach(btn => {
  btn.addEventListener('click', function (e) {
    e.preventDefault();
    localStorage.removeItem('cp_token');
    localStorage.removeItem('cp_user');
    window.location.href = 'index.html';
  });
});

// ═══════════════════════════════════════════════════════════════
// STUDENT DASHBOARD
// ═══════════════════════════════════════════════════════════════

const requestForm = document.getElementById('requestForm');
if (requestForm) {

  // ── Auth Guard ───────────────────────────────────────────────
  const session = getSession();
  if (!session || !getToken()) { window.location.href = 'index.html'; }
  else if (session.role !== 'student') { window.location.href = 'admin.html'; }

  // Show user name in navbar
  const nameEl = document.getElementById('navUserName');
  if (nameEl && session) nameEl.textContent = session.name;

  // Load requests on page load
  loadMyRequests();

  // ── Image preview ────────────────────────────────────────────
  const imgInput   = document.getElementById('imageUpload');
  const imgPreview = document.getElementById('imagePreview');
  if (imgInput && imgPreview) {
    imgInput.addEventListener('change', function () {
      const file = this.files[0];
      if (!file) { imgPreview.innerHTML = ''; return; }
      if (file.size > 5 * 1024 * 1024) {
        showToast('Image is too large. Max 5 MB.', '⚠️');
        this.value = '';
        imgPreview.innerHTML = '';
        return;
      }
      const url = URL.createObjectURL(file);
      imgPreview.innerHTML = `<img src="${url}" alt="preview"
        style="max-width:100%;max-height:160px;border-radius:10px;margin-top:0.4rem;border:1px solid rgba(16,185,129,0.3);" />`;
    });
  }

  // ── Submit form ───────────────────────────────────────────────
  requestForm.addEventListener('submit', async function (e) {
    e.preventDefault();

    const type     = document.getElementById('type').value;
    const priority = document.getElementById('priority').value;
    const location = document.getElementById('location').value.trim();
    const desc     = document.getElementById('description').value.trim();
    const imgFile  = imgInput ? imgInput.files[0] : null;

    if (!desc) { showToast('Please enter a description.', '⚠️'); return; }

    const token = getToken();
    console.log('[Debug] Submitting request. Token:', token ? 'YES' : 'NO TOKEN - will fail!');
    if (!token) { showToast('You are not logged in. Please sign in first.', '❌'); return; }

    const btn = document.getElementById('submitBtn');
    btn.disabled    = true;
    btn.innerHTML   = '<span>⏳</span> Submitting…';

    // Use FormData so we can send both text fields + file
    const fd = new FormData();
    fd.append('type',        type);
    fd.append('priority',    priority);
    fd.append('location',    location);
    fd.append('description', desc);
    if (imgFile) fd.append('image', imgFile);

    try {
      const res  = await fetch(`${API}/requests`, {
        method:  'POST',
        headers: authHeader(), // NO Content-Type header — browser sets multipart boundary automatically
        body:    fd
      });
      const data = await res.json();

      if (!res.ok) {
        showToast(data.error || 'Failed to submit.', '❌');
      } else {
        requestForm.reset();
        if (imgPreview) imgPreview.innerHTML = '';
        showToast('Request submitted!', '📤');
        loadMyRequests();
      }
    } catch {
      showToast('Cannot reach server. Is the backend running?', '⚠️');
    } finally {
      btn.disabled  = false;
      btn.innerHTML = '<span>📤</span> Submit Request';
    }
  });
}

async function loadMyRequests() {
  const tbody = document.getElementById('requestBody');
  if (!tbody) return;
  tbody.innerHTML = `<tr><td colspan="7"><div class="empty-state"><div class="empty-icon">⏳</div><p>Loading…</p></div></td></tr>`;

  const token = getToken();
  console.log('[Debug] Token found in localStorage:', token ? 'YES (' + token.substring(0,20) + '...)' : 'NO TOKEN');

  if (!token) {
    tbody.innerHTML = `<tr><td colspan="7"><div class="empty-state"><div class="empty-icon">🔐</div><p>Not logged in. <a href="index.html" style="color:var(--green-400)">Sign in</a> to see your requests.</p></div></td></tr>`;
    return;
  }

  try {
    const res  = await fetch(`${API}/requests/my`, { headers: authHeader(), cache: 'no-store' });
    console.log('[Debug] GET /api/requests/my status:', res.status);
    const data = await res.json();
    console.log('[Debug] Response data:', JSON.stringify(data));

    if (!res.ok) {
      if (res.status === 401) {
        tbody.innerHTML = `<tr><td colspan="7"><div class="empty-state"><div class="empty-icon">🔐</div><p>Session expired. <a href="index.html" style="color:var(--green-400)">Sign in again</a>.</p></div></td></tr>`;
        return;
      }
      showToast(data.error || 'Error loading requests.', '❌');
      tbody.innerHTML = `<tr><td colspan="7"><div class="empty-state"><div class="empty-icon">❌</div><p>${data.error || 'Error loading requests.'}</p></div></td></tr>`;
      return;
    }

    renderStudentTable(data.requests);
    updateStudentStats(data.requests);
  } catch (err) {
    console.error('[Debug] Fetch error:', err);
    tbody.innerHTML = `<tr><td colspan="7"><div class="empty-state"><div class="empty-icon">⚠️</div><p>Cannot reach server. Make sure backend is running.</p></div></td></tr>`;
  }
}

function renderStudentTable(requests) {
  const tbody = document.getElementById('requestBody');
  if (!tbody) return;

  if (!requests || requests.length === 0) {
    tbody.innerHTML = `<tr><td colspan="7"><div class="empty-state"><div class="empty-icon">📭</div><p>No requests yet. Submit one above!</p></div></td></tr>`;
    return;
  }

  tbody.innerHTML = requests.map((r, i) => `
    <tr>
      <td><strong>#${i + 1}</strong></td>
      <td>${typePill(r.type)}</td>
      <td style="max-width:200px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;" title="${r.description}">${r.description}</td>
      <td>${priorityLabel(r.priority)}</td>
      <td>${imgThumb(r.image_url)}</td>
      <td>${statusBadge(r.status)}</td>
      <td>${resolutionNote(r.resolution_message)}</td>
    </tr>
  `).join('');
}

function updateStudentStats(requests) {
  const el = id => document.getElementById(id);
  if (!el('statTotal') || !requests) return;
  el('statTotal').textContent    = requests.length;
  el('statPending').textContent  = requests.filter(r => r.status === 'Pending').length;
  el('statProgress').textContent = requests.filter(r => r.status === 'In Progress').length;
  el('statResolved').textContent = requests.filter(r => r.status === 'Resolved').length;
}

// ═══════════════════════════════════════════════════════════════
// ADMIN DASHBOARD
// ═══════════════════════════════════════════════════════════════

let allAdminRequests = [];
let currentFilter   = 'All';

const adminBody = document.getElementById('adminBody');
if (adminBody) {

  // ── Auth Guard ───────────────────────────────────────────────
  const session = getSession();
  if (!session || !getToken()) { window.location.href = 'index.html'; }
  else if (session.role !== 'admin') { window.location.href = 'dashboard.html'; }

  const nameEl = document.getElementById('navUserName');
  if (nameEl && session) nameEl.textContent = session.name;

  loadAllRequests();
  setInterval(loadAllRequests, 15000); // auto-refresh every 15 s
}

function filterRequests(filter) {
  currentFilter = filter;
  const note = document.getElementById('filterNote');
  if (note) note.textContent = `Showing: ${filter}`;
  renderAdminTable();
}

async function loadAllRequests() {
  try {
    const res  = await fetch(`${API}/requests/all`, { headers: authHeader(), cache: 'no-store' });
    const data = await res.json();
    console.log('[Debug] Admin GET /api/requests/all status:', res.status);
    console.log('[Debug] Admin response:', JSON.stringify(data));

    if (!res.ok) {
      if (res.status === 401 || res.status === 403) { window.location.href = 'index.html'; return; }
      showToast(data.error || 'Error loading requests.', '❌');
      return;
    }

    allAdminRequests = data.requests;
    renderAdminTable();
    updateAdminStats(data.requests);
  } catch {
    showToast('Cannot reach server.', '⚠️');
  }
}

function renderAdminTable() {
  const tbody = document.getElementById('adminBody');
  if (!tbody) return;

  let requests = [...allAdminRequests];
  if (currentFilter !== 'All') {
    requests = requests.filter(r => r.status === currentFilter);
  }

  if (requests.length === 0) {
    tbody.innerHTML = `<tr><td colspan="10"><div class="empty-state"><div class="empty-icon">📭</div><p>No requests match this filter.</p></div></td></tr>`;
    return;
  }

  tbody.innerHTML = requests.map((r, i) => `
    <tr id="row-${r.id}">
      <td><strong>#${i + 1}</strong></td>
      <td style="font-size:0.78rem;">
        <div style="font-weight:600;color:var(--text-primary);">${r.student_name}</div>
        <div style="color:var(--text-muted);">${r.student_email}</div>
      </td>
      <td>${typePill(r.type)}</td>
      <td style="max-width:170px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;" title="${r.description}">${r.description}</td>
      <td style="font-size:0.8rem;color:var(--text-secondary);">${r.location || '—'}</td>
      <td>${priorityLabel(r.priority)}</td>
      <td>${imgThumb(r.image_url)}</td>
      <td>${statusBadge(r.status)}</td>
      <td>${resolutionNote(r.resolution_message)}</td>
      <td>
        <div style="display:flex;gap:0.4rem;flex-wrap:wrap;">
          ${r.status !== 'In Progress' && r.status !== 'Resolved'
            ? `<button class="btn btn-sm btn-progress" onclick="updateStatus(${r.id},'In Progress')">🔧 Start</button>` : ''}
          ${r.status !== 'Resolved'
            ? `<button class="btn btn-sm btn-resolve" onclick="updateStatus(${r.id},'Resolved')">✅ Resolve</button>`
            : `<button class="btn btn-sm btn-ghost" onclick="updateStatus(${r.id},'Resolved')">✏️ Edit note</button>`}
          ${r.status === 'Resolved' ? `<span style="color:var(--green-400);font-size:0.78rem;">Done ✓</span>` : ''}
        </div>
      </td>
    </tr>
  `).join('');
}

async function updateStatus(id, newStatus) {
  if (newStatus === 'Resolved') {
    if (resolutionModal) {
      showResolutionModal(id);
      return;
    }

    const resolution_message = prompt("Please enter a resolution message for the student:");
    if (resolution_message === null) return; // User cancelled

    try {
      const res  = await fetch(`${API}/requests/${id}/status`, {
        method:  'PUT',
        headers: { ...authHeader(), 'Content-Type': 'application/json' },
        body:    JSON.stringify({ status: newStatus, resolution_message })
      });
      const data = await res.json();

      if (!res.ok) { showToast(data.error || 'Failed to update.', '❌'); return; }

      const req = allAdminRequests.find(r => r.id === id);
      if (req) {
        req.status = newStatus;
        req.resolution_message = resolution_message;
      }

      renderAdminTable();
      updateAdminStats(allAdminRequests);
      showToast(`Request #${id} → "${newStatus}"`, '✅');

    } catch {
      showToast('Cannot reach server.', '⚠️');
    }

    return;
  }

  try {
    const res  = await fetch(`${API}/requests/${id}/status`, {
      method:  'PUT',
      headers: { ...authHeader(), 'Content-Type': 'application/json' },
      body:    JSON.stringify({ status: newStatus })
    });
    const data = await res.json();

    if (!res.ok) { showToast(data.error || 'Failed to update.', '❌'); return; }

    const req = allAdminRequests.find(r => r.id === id);
    if (req) {
      req.status = newStatus;
    }

    renderAdminTable();
    updateAdminStats(allAdminRequests);
    showToast(`Request #${id} → "${newStatus}"`, '🔧');

  } catch {
    showToast('Cannot reach server.', '⚠️');
  }
}

function updateAdminStats(requests) {
  const el = id => document.getElementById(id);
  if (!el('aStatTotal') || !requests) return;
  el('aStatTotal').textContent    = requests.length;
  el('aStatPending').textContent  = requests.filter(r => r.status === 'Pending').length;
  el('aStatProgress').textContent = requests.filter(r => r.status === 'In Progress').length;
  el('aStatResolved').textContent = requests.filter(r => r.status === 'Resolved').length;
  el('aStatHigh').textContent     = requests.filter(r => r.priority === 'High').length;
}