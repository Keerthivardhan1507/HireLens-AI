CREATE TABLE IF NOT EXISTS screenings (
  id CHAR(32) PRIMARY KEY,
  owner_hash CHAR(64) NOT NULL,
  role_title VARCHAR(255) NOT NULL,
  snapshot JSON NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX owner_history (owner_hash, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
