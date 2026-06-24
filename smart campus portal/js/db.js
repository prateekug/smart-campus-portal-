/**
 * Smart Campus Portal — db.js
 * Firestore CRUD for service requests.
 * All requests are stored in the "requests" collection.
 */

// ─── Toast helper (reuse if auth.js not loaded) ───────────────────────────────

function dbToast(msg, icon = '✅') {
  const c = document.getElementById('toastContainer');
  if (!c) return;
  const t = document.createElement('div');
  t.className = 'toast';
  t.innerHTML = `<span>${icon}</span> ${msg}`;
  c.appendChild(t);
  setTimeout(() => t.remove(), 3200);
}

// ─── Firestore helpers ────────────────────────────────────────────────────────

/**
 * Add a new service request.
 * @param {object} data  - request fields (type, priority, location, description)
 * @param {object} session - current user session { uid, name, email }
 */
async function addRequest(data, session) {
  return db.collection('requests').add({
    ...data,
    status:          'Pending',
    submittedBy:     session.uid,
    submittedByName: session.name,
    submittedByEmail:session.email,
    submittedAt:     firebase.firestore.FieldValue.serverTimestamp()
  });
}

/**
 * Get all requests (for admin).
 * Returns a Promise<Array>.
 */
async function getAllRequests() {
  const snap = await db.collection('requests')
    .orderBy('submittedAt', 'desc')
    .get();
  return snap.docs.map(d => ({ id: d.id, ...d.data() }));
}

/**
 * Get requests submitted by a specific user (for students).
 * @param {string} uid
 */
async function getUserRequests(uid) {
  const snap = await db.collection('requests')
    .where('submittedBy', '==', uid)
    .orderBy('submittedAt', 'desc')
    .get();
  return snap.docs.map(d => ({ id: d.id, ...d.data() }));
}

/**
 * Update the status of a request (admin only).
 * @param {string} docId
 * @param {string} newStatus - 'Pending' | 'In Progress' | 'Resolved'
 */
async function updateRequestStatus(docId, newStatus) {
  return db.collection('requests').doc(docId).update({
    status:      newStatus,
    updatedAt:   firebase.firestore.FieldValue.serverTimestamp()
  });
}

// ─── Admin Management Helpers ─────────────────────────────────────────────────

/**
 * List all admin-whitelisted emails.
 */
async function listAdmins() {
  const snap = await db.collection('admins').get();
  return snap.docs.map(d => d.id);   // document IDs are emails
}

/**
 * Add an email to the admin whitelist.
 * @param {string} email
 */
async function addAdmin(email) {
  const norm = email.toLowerCase().trim();
  return db.collection('admins').doc(norm).set({
    addedAt: firebase.firestore.FieldValue.serverTimestamp(),
    addedBy: sessionStorage.getItem('cp_email') || 'system'
  });
}

/**
 * Remove an email from the admin whitelist.
 * @param {string} email
 */
async function removeAdmin(email) {
  const norm = email.toLowerCase().trim();
  return db.collection('admins').doc(norm).delete();
}

// ─── Real-time listener for admin dashboard ───────────────────────────────────

function listenRequests(callback) {
  return db.collection('requests')
    .orderBy('submittedAt', 'desc')
    .onSnapshot(snap => {
      const data = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      callback(data);
    }, err => {
      console.error('realtime listener error', err);
    });
}

/**
 * Real-time listener for a specific user's requests.
 */
function listenUserRequests(uid, callback) {
  return db.collection('requests')
    .where('submittedBy', '==', uid)
    .orderBy('submittedAt', 'desc')
    .onSnapshot(snap => {
      const data = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      callback(data);
    }, err => {
      console.error('user requests listener error', err);
    });
}
