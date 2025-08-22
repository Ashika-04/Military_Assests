const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const jwt = require('jsonwebtoken');
const bodyParser = require('body-parser');

const app = express();
app.use(bodyParser.json());

const secret = 'secretkey';
const dbPath = 'assets.db';
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Error opening SQLite database:', err.message);
    process.exit(1);
  }
  console.log(`Connected to SQLite database: ${dbPath}`);
});

async function initializeDb() {
  try {
    console.log('Initializing SQLite database...');
    db.serialize(() => {
      // Create tables
      db.run(`
        CREATE TABLE IF NOT EXISTS bases (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT NOT NULL
        )
      `);
      db.run(`
        CREATE TABLE IF NOT EXISTS equipment_types (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT NOT NULL
        )
      `);
      db.run(`
        CREATE TABLE IF NOT EXISTS users (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          username TEXT NOT NULL,
          password TEXT NOT NULL,
          role TEXT NOT NULL,
          base_id INTEGER
        )
      `);
      db.run(`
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
        )
      `);
      // Insert sample data
      db.run(`
        INSERT OR IGNORE INTO bases (id, name) VALUES
        (1, 'Base A'),
        (2, 'Base B')
      `);
      db.run(`
        INSERT OR IGNORE INTO equipment_types (id, name) VALUES
        (1, 'Vehicle'),
        (2, 'Weapon'),
        (3, 'Ammunition')
      `);
      db.run(`
        INSERT OR IGNORE INTO users (username, password, role, base_id) VALUES
        ('admin', 'pass', 'admin', NULL),
        ('commander1', 'pass', 'commander', 1),
        ('logistics1', 'pass', 'logistics', NULL)
      `);
    });
    console.log('SQLite database initialized successfully');
  } catch (err) {
    console.error('Database initialization error:', err.message);
    throw err;
  }
}

initializeDb().catch((err) => {
  console.error('Failed to initialize database:', err.message);
  process.exit(1);
});

function authMiddleware(req, res, next) {
  const token = req.headers.authorization;
  if (!token) return res.status(401).json({ error: 'No token provided' });
  try {
    const decoded = jwt.verify(token, secret);
    req.user = decoded;
    next();
  } catch (e) {
    res.status(401).json({ error: 'Invalid token' });
  }
}

async function getSum(category, baseId, typeId, dateCondition, dateParams) {
  return new Promise((resolve, reject) => {
    let queryBase = `SELECT COALESCE(SUM(quantity), 0) as s FROM transactions WHERE `;
    let condition;
    if (category === 'purchase') {
      condition = `type = 'purchase' AND base_id = ? AND type_id = ? AND ${dateCondition}`;
    } else if (category === 'transfer_in') {
      condition = `type = 'transfer' AND to_base_id = ? AND type_id = ? AND ${dateCondition}`;
    } else if (category === 'transfer_out') {
      condition = `type = 'transfer' AND from_base_id = ? AND type_id = ? AND ${dateCondition}`;
    } else if (category === 'expend') {
      condition = `type = 'expend' AND base_id = ? AND type_id = ? AND ${dateCondition}`;
    } else if (category === 'assign') {
      condition = `type = 'assign' AND base_id = ? AND type_id = ? AND ${dateCondition}`;
    }
    const query = queryBase + condition;
    const params = [baseId, typeId, ...dateParams];
    db.get(query, params, (err, row) => {
      if (err) return reject(err);
      resolve(row.s);
    });
  });
}

app.post('/api/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    if (!username || !password) return res.status(400).json({ error: 'Username and password required' });
    db.get(
      'SELECT * FROM users WHERE username = ? AND password = ?',
      [username, password],
      (err, user) => {
        if (err) {
          console.error('Login error:', err.message);
          return res.status(500).json({ error: 'Server error' });
        }
        if (!user) return res.status(401).json({ error: 'Invalid credentials' });
        const token = jwt.sign({ id: user.id, role: user.role, base_id: user.base_id }, secret);
        res.json({ token, role: user.role, base_id: user.base_id });
      }
    );
  } catch (err) {
    console.error('Login error:', err.message);
    res.status(500).json({ error: 'Server error' });
  }
});

app.get('/api/dashboard', authMiddleware, async (req, res) => {
  try {
    const user = req.user;
    let { from_date = '1900-01-01', to_date = '2100-01-01', base, type } = req.query;
    let baseId = base || user.base_id;
    let typeId = type;
    if (!baseId || !typeId) return res.status(400).json({ error: 'Base and type required' });
    if (user.role === 'commander' && Number(baseId) !== user.base_id) return res.status(403).json({ error: 'Access denied' });
    console.log(`User ${user.id} accessed dashboard with ${JSON.stringify(req.query)}`);
    const net_before = await getSum('purchase', baseId, typeId, 'date < ?', [from_date]) +
                       await getSum('transfer_in', baseId, typeId, 'date < ?', [from_date]) -
                       await getSum('transfer_out', baseId, typeId, 'date < ?', [from_date]);
    const expend_before = await getSum('expend', baseId, typeId, 'date < ?', [from_date]);
    const opening = net_before - expend_before;
    const net_during = await getSum('purchase', baseId, typeId, 'date >= ? AND date <= ?', [from_date, to_date]) +
                       await getSum('transfer_in', baseId, typeId, 'date >= ? AND date <= ?', [from_date, to_date]) -
                       await getSum('transfer_out', baseId, typeId, 'date >= ? AND date <= ?', [from_date, to_date]);
    const expend_during = await getSum('expend', baseId, typeId, 'date >= ? AND date <= ?', [from_date, to_date]);
    const closing = opening + net_during - expend_during;
    const assigned = await getSum('assign', baseId, typeId, 'date >= ? AND date <= ?', [from_date, to_date]);
    res.json({ opening, closing, net_movement: net_during, assigned, expended: expend_during });
  } catch (e) {
    console.error('Dashboard error:', e.message);
    res.status(500).json({ error: 'Server error' });
  }
});

app.get('/api/net_details', authMiddleware, async (req, res) => {
  try {
    const user = req.user;
    let { from_date = '1900-01-01', to_date = '2100-01-01', base, type } = req.query;
    let baseId = base || user.base_id;
    let typeId = type;
    if (!baseId || !typeId) return res.status(400).json({ error: 'Base and type required' });
    if (user.role === 'commander' && Number(baseId) !== user.base_id) return res.status(403).json({ error: 'Access denied' });
    console.log(`User ${user.id} accessed net_details with ${JSON.stringify(req.query)}`);
    const purchases = await getSum('purchase', baseId, typeId, 'date >= ? AND date <= ?', [from_date, to_date]);
    const transfer_in = await getSum('transfer_in', baseId, typeId, 'date >= ? AND date <= ?', [from_date, to_date]);
    const transfer_out = await getSum('transfer_out', baseId, typeId, 'date >= ? AND date <= ?', [from_date, to_date]);
    res.json({ purchases, transfer_in, transfer_out });
  } catch (e) {
    console.error('Net details error:', e.message);
    res.status(500).json({ error: 'Server error' });
  }
});

app.get('/api/bases', authMiddleware, async (req, res) => {
  try {
    db.all('SELECT * FROM bases', [], (err, rows) => {
      if (err) {
        console.error('Bases error:', err.message);
        return res.status(500).json({ error: 'Server error' });
      }
      res.json(rows);
    });
  } catch (err) {
    console.error('Bases error:', err.message);
    res.status(500).json({ error: 'Server error' });
  }
});

app.get('/api/equipment_types', authMiddleware, async (req, res) => {
  try {
    db.all('SELECT * FROM equipment_types', [], (err, rows) => {
      if (err) {
        console.error('Equipment types error:', err.message);
        return res.status(500).json({ error: 'Server error' });
      }
      res.json(rows);
    });
  } catch (err) {
    console.error('Equipment types error:', err.message);
    res.status(500).json({ error: 'Server error' });
  }
});

app.post('/api/purchases', authMiddleware, async (req, res) => {
  try {
    const user = req.user;
    const { base_id, type_id, quantity, notes } = req.body;
    if (!base_id || !type_id || !quantity) return res.status(400).json({ error: 'Base, type, and quantity required' });
    if (user.role === 'commander' && Number(base_id) !== user.base_id) return res.status(403).json({ error: 'Access denied' });
    if (user.role !== 'logistics' && user.role !== 'admin' && user.role !== 'commander') return res.status(403).json({ error: 'Access denied' });
    console.log(`User ${user.id} added purchase with ${JSON.stringify(req.body)}`);
    db.run(
      `INSERT INTO transactions (type, base_id, type_id, quantity, notes) VALUES (?, ?, ?, ?, ?)`,
      ['purchase', base_id, type_id, quantity, notes || null],
      function (err) {
        if (err) {
          console.error('Purchases error:', err.message);
          return res.status(500).json({ error: 'Server error' });
        }
        res.json({ success: true, id: this.lastID });
      }
    );
  } catch (err) {
    console.error('Purchases error:', err.message);
    res.status(500).json({ error: 'Server error' });
  }
});

app.get('/api/purchases', authMiddleware, async (req, res) => {
  try {
    const user = req.user;
    const { from_date, to_date, base, type } = req.query;
    let baseId = base || user.base_id;
    let typeId = type;
    if (user.role === 'commander' && Number(baseId) !== user.base_id) return res.status(403).json({ error: 'Access denied' });
    let query = `SELECT * FROM transactions WHERE type = 'purchase'`;
    let params = [];
    if (baseId) {
      query += ' AND base_id = ?';
      params.push(baseId);
    }
    if (typeId) {
      query += ' AND type_id = ?';
      params.push(typeId);
    }
    if (from_date) {
      query += ' AND date >= ?';
      params.push(from_date);
    }
    if (to_date) {
      query += ' AND date <= ?';
      params.push(to_date);
    }
    console.log(`User ${user.id} viewed purchases with ${JSON.stringify(req.query)}`);
    db.all(query, params, (err, rows) => {
      if (err) {
        console.error('Get purchases error:', err.message);
        return res.status(500).json({ error: 'Server error' });
      }
      res.json(rows);
    });
  } catch (err) {
    console.error('Get purchases error:', err.message);
    res.status(500).json({ error: 'Server error' });
  }
});

app.put('/api/transactions/:id', authMiddleware, async (req, res) => {
  try {
    const user = req.user;
    if (user.role !== 'admin') return res.status(403).json({ error: 'Access denied' });
    const { quantity, notes } = req.body;
    const id = req.params.id;
    if (!quantity) return res.status(400).json({ error: 'Quantity required' });
    console.log(`User ${user.id} updated transaction ${id} with ${JSON.stringify(req.body)}`);
    db.run(
      `UPDATE transactions SET quantity = ?, notes = ? WHERE id = ?`,
      [quantity, notes || null, id],
      (err) => {
        if (err) {
          console.error('Update transaction error:', err.message);
          return res.status(500).json({ error: 'Server error' });
        }
        res.json({ success: true });
      }
    );
  } catch (err) {
    console.error('Update transaction error:', err.message);
    res.status(500).json({ error: 'Server error' });
  }
});

app.delete('/api/transactions/:id', authMiddleware, async (req, res) => {
  try {
    const user = req.user;
    if (user.role !== 'admin') return res.status(403).json({ error: 'Access denied' });
    const id = req.params.id;
    console.log(`User ${user.id} deleted transaction ${id}`);
    db.run(
      `DELETE FROM transactions WHERE id = ?`,
      [id],
      (err) => {
        if (err) {
          console.error('Delete transaction error:', err.message);
          return res.status(500).json({ error: 'Server error' });
        }
        res.json({ success: true });
      }
    );
  } catch (err) {
    console.error('Delete transaction error:', err.message);
    res.status(500).json({ error: 'Server error' });
  }
});

app.post('/api/transfers', authMiddleware, async (req, res) => {
  try {
    const user = req.user;
    const { from_base_id, to_base_id, type_id, quantity, notes } = req.body;
    if (!from_base_id || !to_base_id || !type_id || !quantity) return res.status(400).json({ error: 'From base, to base, type, and quantity required' });
    if (user.role === 'commander' && Number(from_base_id) !== user.base_id) return res.status(403).json({ error: 'Access denied' });
    if (user.role !== 'logistics' && user.role !== 'admin' && user.role !== 'commander') return res.status(403).json({ error: 'Access denied' });
    console.log(`User ${user.id} added transfer with ${JSON.stringify(req.body)}`);
    db.run(
      `INSERT INTO transactions (type, type_id, quantity, from_base_id, to_base_id, notes) VALUES (?, ?, ?, ?, ?, ?)`,
      ['transfer', type_id, quantity, from_base_id, to_base_id, notes || null],
      function (err) {
        if (err) {
          console.error('Transfer error:', err.message);
          return res.status(500).json({ error: 'Server error' });
        }
        res.json({ success: true, id: this.lastID });
      }
    );
  } catch (err) {
    console.error('Transfer error:', err.message);
    res.status(500).json({ error: 'Server error' });
  }
});

app.get('/api/transfers', authMiddleware, async (req, res) => {
  try {
    const user = req.user;
    const { from_date, to_date, base, type } = req.query;
    let baseId = base;
    let query = `SELECT * FROM transactions WHERE type = 'transfer'`;
    let params = [];
    if (baseId) {
      query += ' AND (from_base_id = ? OR to_base_id = ?)';
      params.push(baseId, baseId);
    }
    if (type) {
      query += ' AND type_id = ?';
      params.push(type);
    }
    if (from_date) {
      query += ' AND date >= ?';
      params.push(from_date);
    }
    if (to_date) {
      query += ' AND date <= ?';
      params.push(to_date);
    }
    if (user.role === 'commander') {
      query += ' AND (from_base_id = ? OR to_base_id = ?)';
      params.push(user.base_id, user.base_id);
    }
    console.log(`User ${user.id} viewed transfers with ${JSON.stringify(req.query)}`);
    db.all(query, params, (err, rows) => {
      if (err) {
        console.error('Get transfers error:', err.message);
        return res.status(500).json({ error: 'Server error' });
      }
      res.json(rows);
    });
  } catch (err) {
    console.error('Get transfers error:', err.message);
    res.status(500).json({ error: 'Server error' });
  }
});

app.post('/api/assignments', authMiddleware, async (req, res) => {
  try {
    const user = req.user;
    if (user.role === 'logistics') return res.status(403).json({ error: 'Access denied' });
    const { base_id, type_id, quantity, personnel, notes } = req.body;
    if (!base_id || !type_id || !quantity || !personnel) return res.status(400).json({ error: 'Base, type, quantity, and personnel required' });
    if (user.role === 'commander' && Number(base_id) !== user.base_id) return res.status(403).json({ error: 'Access denied' });
    console.log(`User ${user.id} added assignment with ${JSON.stringify(req.body)}`);
    db.run(
      `INSERT INTO transactions (type, base_id, type_id, quantity, personnel, notes) VALUES (?, ?, ?, ?, ?, ?)`,
      ['assign', base_id, type_id, quantity, personnel, notes || null],
      function (err) {
        if (err) {
          console.error('Assignment error:', err.message);
          return res.status(500).json({ error: 'Server error' });
        }
        res.json({ success: true, id: this.lastID });
      }
    );
  } catch (err) {
    console.error('Assignment error:', err.message);
    res.status(500).json({ error: 'Server error' });
  }
});

app.get('/api/assignments', authMiddleware, async (req, res) => {
  try {
    const user = req.user;
    const { from_date, to_date, base, type } = req.query;
    let baseId = base || user.base_id;
    if (user.role === 'commander' && Number(baseId) !== user.base_id) return res.status(403).json({ error: 'Access denied' });
    let query = `SELECT * FROM transactions WHERE type = 'assign'`;
    let params = [];
    if (baseId) {
      query += ' AND base_id = ?';
      params.push(baseId);
    }
    if (type) {
      query += ' AND type_id = ?';
      params.push(type);
    }
    if (from_date) {
      query += ' AND date >= ?';
      params.push(from_date);
    }
    if (to_date) {
      query += ' AND date <= ?';
      params.push(to_date);
    }
    console.log(`User ${user.id} viewed assignments with ${JSON.stringify(req.query)}`);
    db.all(query, params, (err, rows) => {
      if (err) {
        console.error('Get assignments error:', err.message);
        return res.status(500).json({ error: 'Server error' });
      }
      res.json(rows);
    });
  } catch (err) {
    console.error('Get assignments error:', err.message);
    res.status(500).json({ error: 'Server error' });
  }
});

app.post('/api/expenditures', authMiddleware, async (req, res) => {
  try {
    const user = req.user;
    if (user.role === 'logistics') return res.status(403).json({ error: 'Access denied' });
    const { base_id, type_id, quantity, notes } = req.body;
    if (!base_id || !type_id || !quantity) return res.status(400).json({ error: 'Base, type, and quantity required' });
    if (user.role === 'commander' && Number(base_id) !== user.base_id) return res.status(403).json({ error: 'Access denied' });
    console.log(`User ${user.id} added expenditure with ${JSON.stringify(req.body)}`);
    db.run(
      `INSERT INTO transactions (type, base_id, type_id, quantity, notes) VALUES (?, ?, ?, ?, ?)`,
      ['expend', base_id, type_id, quantity, notes || null],
      function (err) {
        if (err) {
          console.error('Expenditure error:', err.message);
          return res.status(500).json({ error: 'Server error' });
        }
        res.json({ success: true, id: this.lastID });
      }
    );
  } catch (err) {
    console.error('Expenditure error:', err.message);
    res.status(500).json({ error: 'Server error' });
  }
});

app.get('/api/expenditures', authMiddleware, async (req, res) => {
  try {
    const user = req.user;
    const { from_date, to_date, base, type } = req.query;
    let baseId = base || user.base_id;
    if (user.role === 'commander' && Number(baseId) !== user.base_id) return res.status(403).json({ error: 'Access denied' });
    let query = `SELECT * FROM transactions WHERE type = 'expend'`;
    let params = [];
    if (baseId) {
      query += ' AND base_id = ?';
      params.push(baseId);
    }
    if (type) {
      query += ' AND type_id = ?';
      params.push(type);
    }
    if (from_date) {
      query += ' AND date >= ?';
      params.push(from_date);
    }
    if (to_date) {
      query += ' AND date <= ?';
      params.push(to_date);
    }
    console.log(`User ${user.id} viewed expenditures with ${JSON.stringify(req.query)}`);
    db.all(query, params, (err, rows) => {
      if (err) {
        console.error('Get expenditures error:', err.message);
        return res.status(500).json({ error: 'Server error' });
      }
      res.json(rows);
    });
  } catch (err) {
    console.error('Get expenditures error:', err.message);
    res.status(500).json({ error: 'Server error' });
  }
});

const server = app.listen(3000, () => console.log('Server running on port 3000'));

process.on('SIGINT', () => {
  console.log('Closing SQLite database...');
  db.close((err) => {
    if (err) console.error('Error closing SQLite database:', err.message);
    console.log('SQLite database closed');
    server.close(() => {
      console.log('Server stopped');
      process.exit(0);
    });
  });
});