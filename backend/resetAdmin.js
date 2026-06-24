require('dotenv').config();
const bcrypt = require('bcryptjs');
const mysql  = require('mysql2/promise');

async function resetAdmin() {
  const conn = await mysql.createConnection({
    host:     process.env.DB_HOST,
    user:     process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME
  });

  // Generate a fresh hash for Admin@123
  const hash = await bcrypt.hash('Admin@123', 10);
  console.log('New hash:', hash);

  // Check if admin exists
  const [rows] = await conn.query('SELECT id, email, role, password FROM users WHERE email = ?', ['admin@campus.edu']);

  if (rows.length > 0) {
    console.log('Admin found. Updating password...');
    await conn.query('UPDATE users SET password = ?, role = ? WHERE email = ?', [hash, 'admin', 'admin@campus.edu']);
    console.log('✅ Password reset to: Admin@123');
  } else {
    console.log('Admin not found. Creating...');
    await conn.query(
      'INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)',
      ['Campus Admin', 'admin@campus.edu', hash, 'admin']
    );
    console.log('✅ Admin created with password: Admin@123');
  }

  // Verify it works
  const [check] = await conn.query('SELECT * FROM users WHERE email = ?', ['admin@campus.edu']);
  const valid = await bcrypt.compare('Admin@123', check[0].password);
  console.log('🔐 Password verification test:', valid ? '✅ PASS' : '❌ FAIL');

  await conn.end();
}

resetAdmin().catch(console.error);
