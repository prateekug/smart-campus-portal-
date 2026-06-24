# 🌿 Smart Campus Service Portal

> A web-based service request system for college students and admins.
> Built with: **HTML + CSS + JavaScript** (frontend) · **Node.js + Express** (backend) · **MySQL** (database)

---

## 📖 What Does This Project Do?

Students can log in, submit a service request (e.g., "AC not working in Lab 3"), and track its status.
Admins can see all requests, update their status (Pending → In Progress → Resolved).

No Firebase. No cloud. Everything runs locally on your machine with a MySQL database.

---

## 🗂️ Project Folder Structure

```
PBL 4th sem/
│
├── schema.sql                  ← MySQL table definitions (run once to set up DB)
│
├── backend/                    ← Node.js server (the "brain" of the app)
│   ├── server.js               ← Main entry point. Starts the Express server on port 3000
│   ├── db.js                   ← Connects to MySQL database
│   ├── .env                    ← Secret config: DB password, JWT secret, port
│   ├── package.json            ← Lists all npm packages used
│   │
│   ├── routes/
│   │   ├── auth.js             ← Handles login & signup API
│   │   └── requests.js         ← Handles submit/view/update request APIs
│   │
│   └── uploads/                ← Stores uploaded photos from students
│
└── smart campus portal/        ← Frontend HTML/CSS/JS files
    ├── index.html              ← Login page
    ├── signup.html             ← Create account page
    ├── dashboard.html          ← Student dashboard (submit + view own requests)
    ├── admin.html              ← Admin panel (view all requests, update status)
    │
    ├── css/
    │   └── style.css           ← All styles (dark theme, green colors, animations)
    │
    └── js/
        ├── auth.js             ← Login/signup form logic + session management
        └── script.js           ← Dashboard & admin panel logic (fetch requests, etc.)
```

---

## ⚙️ How Each File Works (Simple Explanation)

### 🗄️ `schema.sql`
Defines the MySQL database structure.
- Creates a `users` table (stores name, email, hashed password, role)
- Creates a `requests` table (stores each service request with status)
- Seeds a default admin account: `admin@campus.edu` / `Admin@123`
- **Run this ONCE** when setting up the project.

---

### 🚀 `backend/server.js`
The **main server file**. When you run `npm start`, this file runs.
- Starts Express on port 3000
- Tells Express to also serve your HTML files → so `http://localhost:3000` opens `index.html`
- Registers two route groups: `/api/auth` and `/api/requests`
- Handles CORS (allows browser to talk to server)

---

### 🔌 `backend/db.js`
Creates a **connection pool** to MySQL.
- Reads the DB credentials from `.env`
- Exports the pool so other files can run SQL queries
- Tests the connection on startup; crashes with an error if DB is unreachable

---

### 🔐 `backend/.env`
Stores **secret configuration** — never share this file publicly.
```
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=smart_campus
JWT_SECRET=some_long_random_string
PORT=3000
```

---

### 🔑 `backend/routes/auth.js`
Handles **user accounts**. Three endpoints:

| Endpoint | What it does |
|----------|-------------|
| `POST /api/auth/signup` | Creates a new account. Hashes password with bcrypt before saving. |
| `POST /api/auth/login` | Checks email + password. Returns a JWT token if correct. |
| `GET /api/auth/me` | Returns the logged-in user's profile (requires token). |

Also exports the `verifyToken` middleware — used by `requests.js` to protect routes.

---

### 📋 `backend/routes/requests.js`
Handles **service requests**. Four endpoints:

| Endpoint | Who uses it | What it does |
|----------|------------|-------------|
| `POST /api/requests` | Student | Submits a new request (with optional photo) |
| `GET /api/requests/my` | Student | Gets only that student's own requests |
| `GET /api/requests/all` | Admin only | Gets ALL requests from all students |
| `PUT /api/requests/:id/status` | Admin only | Updates a request to Pending / In Progress / Resolved |

Photos are saved in the `uploads/` folder using **Multer** (a file upload library).

---

### 🌐 `smart campus portal/index.html`
The **Login Page**.
- Has email, password, and role (Student / Admin) inputs
- On submit, calls `POST /api/auth/login`
- On success, saves token to localStorage and redirects:
  - Student → `dashboard.html`
  - Admin → `admin.html`

---

### ✏️ `smart campus portal/signup.html`
The **Sign Up Page**.
- Has name, email, role, password, confirm password inputs
- Calls `POST /api/auth/signup`
- On success, logs the user in automatically and redirects to their dashboard

---

### 🎓 `smart campus portal/dashboard.html`
The **Student Dashboard**.
- Left side: Form to submit a service request (type, priority, location, description, photo)
- Right side: Table showing all requests submitted by this student with their status
- Stats at top: Total, Pending, In Progress, Resolved counts

---

### 🛡️ `smart campus portal/admin.html`
The **Admin Control Panel**.
- Table showing ALL requests from ALL students
- Filter buttons: All / Pending / In Progress / Resolved
- Each row has buttons: "🔧 Start" and "✅ Resolve"
- Auto-refreshes every 15 seconds
- Also shows an OS Concepts section (for PBL demo — explains concurrency, scheduling, etc.)

---

### 🎨 `smart campus portal/css/style.css`
All the visual styling:
- Dark background with green (#10b981) as the accent color (Green Campus theme)
- Glassmorphism cards, glowing buttons, floating leaf animations
- Responsive layout using CSS Grid

---

### 🔐 `smart campus portal/js/auth.js`
Handles **login and signup forms** in the browser:
- Sends form data to the backend API using `fetch()`
- Saves JWT token and user info in `localStorage` on success
- Redirects to correct dashboard based on role
- Also handles logout (clears localStorage, goes to `index.html`)

---

### 📊 `smart campus portal/js/script.js`
Handles the **dashboard and admin panel logic** in the browser:
- Loads and displays requests from the API using `fetch()`
- Shows a toast notification on submit success/failure
- Student: submits form, loads own requests, updates stats
- Admin: loads all requests, handles status update buttons, filters, auto-refresh

---

## 🔄 How Data Flows (Simple Diagram)

```
[Browser]  →  fetch() with JWT token  →  [Node.js / Express]  →  SQL query  →  [MySQL]
[Browser]  ←  JSON response           ←  [Node.js / Express]  ←  DB results ←  [MySQL]
```

### Example: Student submits a request
1. Student fills the form on `dashboard.html` and clicks Submit
2. `script.js` sends `POST http://localhost:3000/api/requests` with the form data + JWT token
3. `backend/routes/requests.js` verifies the token, then runs `INSERT INTO requests ...`
4. MySQL saves the row. Server responds with `{ message: "Request submitted!" }`
5. `script.js` calls `loadMyRequests()` which fetches and re-renders the table

### Example: Admin updates a status
1. Admin clicks "✅ Resolve" on a row in `admin.html`
2. `script.js` sends `PUT http://localhost:3000/api/requests/5/status` with `{ status: "Resolved" }`
3. Server verifies token + checks admin role, then runs `UPDATE requests SET status = 'Resolved' WHERE id = 5`
4. Table re-renders with updated status

---

## 🔐 Authentication (How Login Works)

1. You enter email + password → sent to server
2. Server checks password against the **bcrypt hash** stored in MySQL (never stored as plain text)
3. If correct, server generates a **JWT token** — a encoded string like `eyJhbGci...`
4. Token is saved in browser `localStorage` as `cp_token`
5. Every future request includes this token in the header: `Authorization: Bearer <token>`
6. Server decodes the token to know who you are (no session on server side)

---

## 🏃 How to Run the Project

### Prerequisites
- Node.js installed
- MySQL installed and running
- Database set up (run `schema.sql` once)

### Step 1 — Install dependencies
```bash
cd backend
npm install
```

### Step 2 — Start the server
```bash
npm start
```
You should see:
```
🚀 Server running on http://localhost:3000
✅ MySQL connected successfully
```

### Step 3 — Open the app
Open your browser and go to: **http://localhost:3000**

### Default Admin Login
- Email: `admin@campus.edu`
- Password: `Admin@123`

---

## 📦 NPM Packages Used

| Package | Why it's used |
|---------|--------------|
| `express` | Web server framework |
| `mysql2` | Connect to MySQL database |
| `bcryptjs` | Hash passwords securely |
| `jsonwebtoken` | Create & verify JWT tokens |
| `multer` | Handle file (photo) uploads |
| `cors` | Allow browser to call the API |
| `dotenv` | Read secrets from `.env` file |
| `nodemon` | Auto-restart server on code change (dev only) |

---

## 🧠 OS Concepts Demonstrated (For PBL)

| OS Concept | How it's shown in this project |
|------------|-------------------------------|
| **Concurrency** | Multiple students submit requests simultaneously — each is a separate HTTP request handled concurrently by Express |
| **Scheduling (Priority)** | Admin panel sorts High priority requests first — like CPU scheduling |
| **Resource Allocation** | Each request is assigned to a staff member (a resource) |
| **Client-Server Model** | Browser (client) sends HTTP requests to Express (server) |
| **File System** | Uploaded photos stored in `uploads/` folder on disk |
| **Access Control** | Students can only see their own data; admins can see everything (role-based) |

---

*Smart Campus Service Portal — PBL Project, 4th Semester*
