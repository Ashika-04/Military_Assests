-- -- Creating tables
-- CREATE TABLE IF NOT EXISTS bases (
--   id INTEGER PRIMARY KEY AUTOINCREMENT,
--   name TEXT NOT NULL
-- );

-- CREATE TABLE IF NOT EXISTS equipment_types (
--   id INTEGER PRIMARY KEY AUTOINCREMENT,
--   name TEXT NOT NULL
-- );

-- CREATE TABLE IF NOT EXISTS users (
--   id INTEGER PRIMARY KEY AUTOINCREMENT,
--   username TEXT NOT NULL,
--   password TEXT NOT NULL,
--   role TEXT NOT NULL,
--   base_id INTEGER
-- );

-- CREATE TABLE IF NOT EXISTS transactions (
--   id INTEGER PRIMARY KEY AUTOINCREMENT,
--   type TEXT NOT NULL,
--   base_id INTEGER,
--   type_id INTEGER,
--   quantity INTEGER,
--   date DATETIME DEFAULT CURRENT_TIMESTAMP,
--   from_base_id INTEGER,
--   to_base_id INTEGER,
--   personnel TEXT,
--   notes TEXT
-- );

-- -- Inserting sample data
-- INSERT OR IGNORE INTO bases (id, name) VALUES
-- (1, 'Base A'),
-- (2, 'Base B');

-- INSERT OR IGNORE INTO equipment_types (id, name) VALUES
-- (1, 'Vehicle'),
-- (2, 'Weapon'),
-- (3, 'Ammunition');

-- INSERT OR IGNORE INTO users (username, password, role, base_id) VALUES
-- ('admin', 'pass', 'admin', NULL),
-- ('commander1', 'pass', 'commander', 1),
-- ('logistics1', 'pass', 'logistics', NULL);




-- Create tables
CREATE TABLE IF NOT EXISTS bases (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS equipment_types (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT NOT NULL,
  password TEXT NOT NULL,
  role TEXT NOT NULL,
  base_id INTEGER
);

CREATE TABLE IF NOT EXISTS transactions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  type TEXT NOT NULL,
  base_id INTEGER,
  type_id INTEGER,
  quantity INTEGER,
  date DATETIME DEFAULT CURRENT_TIMESTAMP,
  from_base_id INTEGER,
  to_base_id INTEGER,
  personnel TEXT,
  notes TEXT
);

-- Insert sample data
INSERT OR IGNORE INTO bases (id, name) VALUES
(1, 'Base A'),
(2, 'Base B');

INSERT OR IGNORE INTO equipment_types (id, name) VALUES
(1, 'Vehicle'),
(2, 'Weapon'),
(3, 'Ammunition');

INSERT OR IGNORE INTO users (username, password, role, base_id) VALUES
('admin', 'pass', 'admin', NULL),
('commander1', 'pass', 'commander', 1),
('logistics1', 'pass', 'logistics', NULL),
('superadmin', 'admin123', 'admin', NULL),
('commander_a', 'cmd_a_pass', 'commander', 1),
('commander_b', 'cmd_b_pass', 'commander', 2),
('logistics2', 'logpass2', 'logistics', NULL),
('admin2', 'adminpass2', 'admin', NULL);