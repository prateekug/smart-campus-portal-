/**
 * Smart Campus Portal — backend/migrate.js
 * Run ONCE to add image_url column to existing requests table.
 * Usage: node migrate.js
 */

require('dotenv').config();
const mysql = require('mysql2/promise');

async function migrate() {
  let conn;
  try {
    conn = await mysql.createConnection({
      host:     process.env.DB_HOST || 'localhost',
      user:     process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'smart_campus',
    });
    console.log('✅ Connected to MySQL');

    // Add missing request table columns if they were not created earlier
    const [cols] = await conn.query(`
      SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS
      WHERE TABLE_SCHEMA = 'smart_campus'
        AND TABLE_NAME = 'requests'
        AND COLUMN_NAME IN ('image_url', 'resolution_message')
    `);

    const existing = cols.map(c => c.COLUMN_NAME);

    if (!existing.includes('image_url')) {
      await conn.query(`ALTER TABLE requests ADD COLUMN image_url VARCHAR(500) DEFAULT NULL`);
      console.log('✅ Added image_url column to requests table');
    } else {
      console.log('ℹ️  Column image_url already exists.');
    }

    if (!existing.includes('resolution_message')) {
      await conn.query(`ALTER TABLE requests ADD COLUMN resolution_message TEXT DEFAULT NULL`);
      console.log('✅ Added resolution_message column to requests table');
    } else {
      console.log('ℹ️  Column resolution_message already exists.');
    }

    console.log('\n🎉 Migration complete!\n');
  } catch (err) {
    console.error('❌ Migration failed:', err.message);
  } finally {
    if (conn) await conn.end();
  }
}

migrate();
