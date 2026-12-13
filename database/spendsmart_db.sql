activity_logsactivity_logsColumnsColumnsColumns-- =====================================================================
-- SpendSmart - database/spendsmart_db.sql
-- Works on XAMPP's MariaDB / MySQL (InnoDB, utf8mb4).
-- =====================================================================

CREATE DATABASE IF NOT EXISTS spendsmart_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE spendsmart_db;

-- Drop in child-to-parent order so the file can be re-imported safely.
-- WARNING: re-importing wipes all data in these tables.
SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS password_resets;
DROP TABLE IF EXISTS activity_logs;
DROP TABLE IF EXISTS notifications;
DROP TABLE IF EXISTS budgets;
DROP TABLE IF EXISTS expenses;
DROP TABLE IF EXISTS categories;
DROP TABLE IF EXISTS users;
SET FOREIGN_KEY_CHECKS = 1;

-- ---------------------------------------------------------------------
-- 1. users
-- ---------------------------------------------------------------------
CREATE TABLE users (
  id            INT UNSIGNED NOT NULL AUTO_INCREMENT,
  full_name     VARCHAR(100) NOT NULL,
  email         VARCHAR(150) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,              -- bcrypt hash, never plain text
  role          ENUM('student','admin') NOT NULL DEFAULT 'student',
  status        ENUM('active','suspended') NOT NULL DEFAULT 'active',
  last_login_at DATETIME NULL,
  created_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_users_email (email)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 2. categories (shared by all users; the ML model predicts one of these)
-- ---------------------------------------------------------------------
CREATE TABLE categories (
  id          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name        VARCHAR(50) NOT NULL,
  color       VARCHAR(7) NOT NULL DEFAULT '#16a34a', -- hex color used in charts
  created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_categories_name (name)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 3. expenses
-- ai_* columns record what the model predicted, so we can show whether
-- the student accepted or corrected it.
-- ---------------------------------------------------------------------
CREATE TABLE expenses (
  id                     INT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id                INT UNSIGNED NOT NULL,
  category_id            INT UNSIGNED NOT NULL,
  description            VARCHAR(255) NOT NULL,
  amount                 DECIMAL(10,2) NOT NULL,
  expense_date           DATE NOT NULL,
  ai_predicted_category_id INT UNSIGNED NULL,
  ai_confidence          DECIMAL(5,4) NULL,          -- 0.0000 to 1.0000
  ai_was_corrected       TINYINT(1) NOT NULL DEFAULT 0,
  created_at             TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at             TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_expenses_user_date (user_id, expense_date),
  KEY idx_expenses_category (category_id),
  CONSTRAINT fk_expenses_user
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_expenses_category
    FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE RESTRICT,
  CONSTRAINT fk_expenses_ai_category
    FOREIGN KEY (ai_predicted_category_id) REFERENCES categories(id) ON DELETE SET NULL,
  CONSTRAINT chk_expenses_amount CHECK (amount > 0)
) ENGINE=InnoDB;
//
-- ---------------------------------------------------------------------
-- 4. budgets
-- category_id NULL  = overall budget for all spending
-- category_id set   = budget for that category only
-- alert_threshold   = warn when usage reaches this percent (default 80)
-- ---------------------------------------------------------------------
CREATE TABLE budgets (
  id              INT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id         INT UNSIGNED NOT NULL,
  category_id     INT UNSIGNED NULL,
  period          ENUM('weekly','monthly') NOT NULL DEFAULT 'monthly',
  amount_limit    DECIMAL(10,2) NOT NULL,
  alert_threshold TINYINT UNSIGNED NOT NULL DEFAULT 80,
  is_active       TINYINT(1) NOT NULL DEFAULT 1,
  created_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_budgets_user (user_id),
  CONSTRAINT fk_budgets_user
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_budgets_category
    FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE CASCADE,
  CONSTRAINT chk_budgets_amount CHECK (amount_limit > 0),
  CONSTRAINT chk_budgets_threshold CHECK (alert_threshold BETWEEN 1 AND 100)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 5. notifications
-- ---------------------------------------------------------------------
CREATE TABLE notifications (
  id          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id     INT UNSIGNED NOT NULL,
  budget_id   INT UNSIGNED NULL,
  type        ENUM('budget_warning','budget_exceeded','info') NOT NULL DEFAULT 'info',
  message     VARCHAR(255) NOT NULL,
  is_read     TINYINT(1) NOT NULL DEFAULT 0,
  created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_notifications_user_read (user_id, is_read),
  CONSTRAINT fk_notifications_user
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_notifications_budget
    FOREIGN KEY (budget_id) REFERENCES budgets(id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 6. activity_logs (EXTRA table, beyond the five required)
-- Lets the Admin Dashboard "monitor system activity" with real data.
-- ---------------------------------------------------------------------
CREATE TABLE activity_logs (
  id          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id     INT UNSIGNED NULL,
  action      VARCHAR(50) NOT NULL,                  -- e.g. LOGIN, REGISTER, EXPENSE_ADDED
  details     VARCHAR(255) NULL,
  created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_logs_created (created_at),
  CONSTRAINT fk_logs_user
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- 7. password_resets (for "Forgot password")
-- Only a SHA-256 hash of the reset token is stored. A link works once and
-- expires after 1 hour.
-- ---------------------------------------------------------------------
CREATE TABLE password_resets (
  id         INT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id    INT UNSIGNED NOT NULL,
  token_hash CHAR(64) NOT NULL,
  expires_at DATETIME NOT NULL,
  used_at    DATETIME NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_password_resets_token (token_hash),
  KEY idx_password_resets_user (user_id),
  CONSTRAINT fk_password_resets_user
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
-- Seed data: categories only.
-- Test users and sample expenses are created by server/seed.js,
-- because passwords must be hashed with bcrypt, not typed into SQL.
-- ---------------------------------------------------------------------
INSERT INTO categories (name, color) VALUES
  ('Food',             '#16a34a'),
  ('Transportation',   '#0ea5e9'),
  ('School Supplies',  '#f59e0b'),
  ('School Expenses',  '#8b5cf6'),
  ('Communication',    '#ec4899'),
  ('Entertainment',    '#ef4444'),
  ('Health',           '#14b8a6'),
  ('Shopping',         '#f97316'),
  ('Bills',            '#64748b'),
  ('Other',            '#94a3b8');