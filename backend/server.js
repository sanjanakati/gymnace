const express = require('express');
const bcrypt = require('bcrypt');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const bodyParser = require('body-parser');

const app = express();
const db = new sqlite3.Database('./users.db');

const PORT = 3000;

// Middleware
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));


// DB Setup
db.run(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE,
    email TEXT UNIQUE,
    password TEXT
  )
`, (err) => {
  if (err) console.error('❌ DB Table Error:', err);
  else console.log('✅ Connected to SQLite database.');
});

// Serve HTML pages
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Register route
app.post('/register', async (req, res) => {
  const { username, email, password } = req.body;

  if (!username || !email || !password) {
    return res.status(400).send('All fields are required');
  }


  try {
    const hashedPassword = await bcrypt.hash(password, 10);
    db.run(
      'INSERT INTO users (username, email, password) VALUES (?, ?, ?)',
      [username, email, hashedPassword],
      function (err) {
        if (err) {
          if (err.code === 'SQLITE_CONSTRAINT') {
            console.log('❌ Username already exists. Please choose another.');
            return res.redirect('/register.html?error=exists');
          }
          console.error('⚠️ Registration Error:', err);
          return res.status(500).send('Registration error');
        }

        console.log(`✅ Registered: ${username}`);
        return res.redirect('/register-success.html');
      }
    );
  } catch (error) {
    console.error('❌ Hashing Error:', error);
    return res.status(500).send('Internal server error');
  }
  console.log("Received register data:", req.body);
});
// Login route
app.post('/login', (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    console.log('⚠️ Missing login data');
    return res.redirect('/login.html?error=missing');
  }

  db.get('SELECT * FROM users WHERE username = ?', [username], async (err, user) => {
    if (err) {
      console.error('❌ Login DB Error:', err);
      return res.redirect('/login-error.html');
    }

    if (!user) {
      console.log(`❌ User not found: ${username}`);
      return res.redirect('/login-error.html');
    }

    try {
      const passwordMatch = await bcrypt.compare(password, user.password);
      if (passwordMatch) {
        console.log(`✅ Login successful for: ${username}`);
        res.redirect('/index.html');
      } else {
        console.log(`❌ Incorrect password for: ${username}`);
        res.redirect('/login-error.html');
      }
    } catch (error) {
      console.error('❌ Compare Error:', error);
      res.redirect('/login-error.html');
    }
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Server running at http://localhost:${PORT}`);
});
