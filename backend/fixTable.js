require('dotenv').config();
const mysql = require('mysql2/promise');

async function fixTable() {
  const conn = await mysql.createConnection({
    host:     process.env.DB_HOST,
    user:     process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME
  });

  try {
    await conn.query(`ALTER TABLE requests ADD COLUMN image_url VARCHAR(500) DEFAULT NULL`);
    console.log('✅ image_url column added to requests table!');
  } catch (err) {
    if (err.message.includes('Duplicate column')) {
      console.log('ℹ️  image_url column already exists — no change needed.');
    } else {
      throw err;
    }
  }

  // Confirm table structure
  const [cols] = await conn.query('DESCRIBE requests');
  console.log('\n── requests table columns ──');
  console.table(cols.map(c => ({ Field: c.Field, Type: c.Type, Null: c.Null, Default: c.Default })));

  await conn.end();
}

fixTable().catch(console.error);
