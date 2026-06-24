require('dotenv').config();
const mysql = require('mysql2/promise');

async function checkDB() {
  const conn = await mysql.createConnection({
    host:     process.env.DB_HOST,
    user:     process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME
  });

  console.log('\n── USERS IN DATABASE ──────────────────────');
  const [users] = await conn.query('SELECT id, name, email, role FROM users');
  console.table(users);

  console.log('\n── REQUESTS IN DATABASE ───────────────────');
  const [requests] = await conn.query('SELECT * FROM requests');
  if (requests.length === 0) {
    console.log('❌ NO REQUESTS FOUND — requests table is empty!');
  } else {
    console.table(requests);
  }

  await conn.end();
}

checkDB().catch(console.error);
