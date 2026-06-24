-- ============================================================
--  Smart Campus Service Portal — MySQL Schema
--  Run this ONCE in MySQL Workbench or MySQL CLI
--  mysql -u root -p < schema.sql
-- ============================================================

CREATE DATABASE IF NOT EXISTS smart_campus;
USE smart_campus;

-- ── Users ────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS users (
  id         INT          AUTO_INCREMENT PRIMARY KEY,
  name       VARCHAR(120) NOT NULL,
  email      VARCHAR(180) NOT NULL UNIQUE,
  password   VARCHAR(255) NOT NULL,          -- bcrypt hash
  role       ENUM('student','admin') NOT NULL DEFAULT 'student',
  created_at DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ── Service Requests ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS requests (
  id          INT          AUTO_INCREMENT PRIMARY KEY,
  user_id     INT          NOT NULL,
  type        ENUM('IT Issue','Maintenance','Lab Equipment','Other') NOT NULL,
  priority    ENUM('Low','Medium','High') NOT NULL DEFAULT 'Low',
  location    VARCHAR(200) DEFAULT NULL,
  description TEXT         NOT NULL,
  status      ENUM('Pending','In Progress','Resolved') NOT NULL DEFAULT 'Pending',
  resolution_message TEXT DEFAULT NULL,
  created_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_requests_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- ── Seed: Default Admin Account ───────────────────────────────
-- Password: Admin@123  (bcrypt hash below is for that exact string)
INSERT IGNORE INTO users (name, email, password, role)
VALUES (
  'Campus Admin',
  'admin@campus.edu',
  '$2b$10$9z1ZJy5KFiHPLfBQDe.fgu0MF/v7q0.s3mR2yXm8w2cGG.7VPPDx2',
  'admin'
);
