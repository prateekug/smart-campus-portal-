/**
 * Smart Campus Portal — backend/setup.js
 * Run this ONCE to create the database and tables.
 * Usage: node setup.js
 */

require('dotenv').config();
const mysql = require('mysql2/promise');

async function setup() {
  let conn;
  try {
    // Connect WITHOUT specifying the database first
    conn = await mysql.createConnection({
      host:     process.env.DB_HOST     || 'localhost',
      user:     process.env.DB_USER     || 'root',
      password: process.env.DB_PASSWORD || '',
    });

    console.log('✅ Connected to MySQL');

    // Create database
    await conn.query('CREATE DATABASE IF NOT EXISTS smart_campus');
    await conn.query('USE smart_campus');
    console.log('✅ Database smart_campus ready');

    // Create users table
    await conn.query(`
      CREATE TABLE IF NOT EXISTS users (
        id         INT          AUTO_INCREMENT PRIMARY KEY,
        name       VARCHAR(120) NOT NULL,
        email      VARCHAR(180) NOT NULL UNIQUE,
        password   VARCHAR(255) NOT NULL,
        role       ENUM('student','admin') NOT NULL DEFAULT 'student',
        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
      )
    `);
    console.log('✅ Table: users');

    // Create requests table
    await conn.query(`
      CREATE TABLE IF NOT EXISTS requests (
        id                 INT          AUTO_INCREMENT PRIMARY KEY,
        user_id            INT          NOT NULL,
        type               ENUM('IT Issue','Maintenance','Lab Equipment','Other') NOT NULL,
        priority           ENUM('Low','Medium','High') NOT NULL DEFAULT 'Low',
        location           VARCHAR(200) DEFAULT NULL,
        description        TEXT         NOT NULL,
        resolution_message TEXT         DEFAULT NULL,
        image_url          VARCHAR(500) DEFAULT NULL,
        status             ENUM('Pending','In Progress','Resolved') NOT NULL DEFAULT 'Pending',
        created_at         DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        updated_at         DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        CONSTRAINT fk_requests_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      )
    `);
    console.log('✅ Table: requests');

    // Seed default admin account
    // Password: Admin@123
    const adminHash = '$2b$10$9z1ZJy5KFiHPLfBQDe.fgu0MF/v7q0.s3mR2yXm8w2cGG.7VPPDx2';
    await conn.query(`
      INSERT IGNORE INTO users (name, email, password, role)
      VALUES ('Campus Admin', 'admin@campus.edu', ?, 'admin')
    `, [adminHash]);
    console.log('✅ Admin account seeded: admin@campus.edu / Admin@123');

    console.log('\n🎉 Setup complete! Now run: node server.js\n');
  } catch (err) {
    console.error('❌ Setup failed:', err.message);
    if (err.message.includes('Access denied')) {
      console.error('\n👉 Fix: Open backend/.env and set DB_PASSWORD=yourMySQLpassword');
    }
  } finally {
    if (conn) await conn.end();
  }
}

setup();
