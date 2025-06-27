const bcrypt = require('bcryptjs');
const express = require('express');
const path = require('path');
const fs = require('fs');
const session = require('express-session');
const bodyParser = require('body-parser');

const app = express();
const PORT = 3000;
const USERS_FILE = path.join(__dirname, 'users.json');

app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));
app.use(session({
  secret: 'gymnace-secret',
  resave: false,
  saveUninitialized: true
}));

// 🔐 Middleware to protect routes
function authCheck(req, res, next) {
  if (req.session.loggedIn) {
    next();
  } else {
    res.redirect('/login.html');
  }
}

// ✅ Registration
app.post('/register', (req, res) => {
  const { email, password } = req.body;
  let users = [];

  if (fs.existsSync(USERS_FILE)) {
    users = JSON.parse(fs.readFileSync(USERS_FILE));
  }

  if (users.find(u => u.email === email)) {
    return res.redirect('/login-error.html');
  }

  const hashedPassword = bcrypt.hashSync(password, 10);
  users.push({ email, password: hashedPassword });
  fs.writeFileSync(USERS_FILE, JSON.stringify(users));

  res.redirect('/register-success.html');
});



// ✅ Login
app.post('/login', (req, res) => {
  const { email, password } = req.body;
  let users = [];

  if (fs.existsSync(USERS_FILE)) {
    users = JSON.parse(fs.readFileSync(USERS_FILE));
  }

  const user = users.find(u => u.email === email);

  if (user && bcrypt.compareSync(password, user.password)) {
    req.session.loggedIn = true;
    req.session.email = email;
    res.redirect('/index.html');
  } else {
    res.redirect('/login-error.html');
  }
});


// ✅ Protected success page
app.get('/index.html', authCheck, (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'success.html'));
});

// ✅ Logout route
app.get('/logout', (req, res) => {
  req.session.destroy();
  res.send('You have been logged out. <a href="/login.html">Login again</a>');
});

// Root
app.get('/', (req, res) => {
  res.redirect('/login.html');
});

app.listen(PORT, () => {
  console.log(`✅ Server running at http://localhost:${PORT}`);
});
app.get('/index.html', authCheck, (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.get('/membership.html', authCheck, (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'membership.html'));
});

app.get('/services.html', authCheck, (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'services.html'));
});

app.get('/about.html', authCheck, (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'about.html'));
});

// Protect all sp pages
for (let i = 1; i <= 9; i++) {
  app.get(`/sp${i}.html`, authCheck, (req, res) => {
    res.sendFile(path.join(__dirname, 'public', `sp${i}.html`));
  });
}
app.get('/user', (req, res) => {
  if (req.session.loggedIn) {
    res.json({ email: req.session.email });
  } else {
    res.json({ email: null });
  }
});

app.get('/logout', (req, res) => {
  req.session.destroy(err => {
    if (err) {
      return res.send('Error logging out');
    }
    res.redirect('/login.html');
  });
});

app.use((req, res, next) => {
  const publicPages = ['/', '/login.html', '/register.html', '/register', '/login'];
  if (!req.session.loggedIn && !publicPages.includes(req.path)) {
    return res.redirect('/login.html');
  }
  next();
});
