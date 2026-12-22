-- TiDB Cloud / MySQL 8 compatible schema for Interview Dashboard

CREATE TABLE IF NOT EXISTS users (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(191) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role VARCHAR(40) NOT NULL DEFAULT 'Interviewer',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_users_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS interviews (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT NOT NULL,
  candidate_name VARCHAR(140) NOT NULL,
  candidate_email VARCHAR(191) DEFAULT '',
  role_title VARCHAR(140) NOT NULL,
  company_or_team VARCHAR(140) DEFAULT '',
  round_name VARCHAR(80) NOT NULL DEFAULT 'Technical Round',
  interviewer_name VARCHAR(120) DEFAULT '',
  scheduled_at DATETIME NOT NULL,
  duration_minutes INT NOT NULL DEFAULT 45,
  status ENUM('scheduled', 'in_progress', 'completed', 'passed', 'rejected', 'cancelled') NOT NULL DEFAULT 'scheduled',
  score TINYINT UNSIGNED NULL,
  meeting_link VARCHAR(500) DEFAULT '',
  notes TEXT,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY idx_interviews_user_scheduled (user_id, scheduled_at),
  KEY idx_interviews_user_status (user_id, status),
  CONSTRAINT fk_interviews_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
