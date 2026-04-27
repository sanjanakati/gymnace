const sqlite3 = require('sqlite3').verbose();
const db = new sqlite3.Database('./db/users.db');

// DROP table if it already exists
db.run(`DROP TABLE IF EXISTS users`, (dropErr) => {
  if (dropErr) {
    return console.error('❌ Failed to drop table:', dropErr.message);
  }

  // CREATE the users table
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL UNIQUE,
      email TEXT NOT NULL UNIQUE,
      password TEXT NOT NULL
    )
  `, (createErr) => {
    if (createErr) {
      return console.error('❌ Failed to create table:', createErr.message);
    }

    console.log('✅ Users table created successfully!');
    db.close();
  });
});

