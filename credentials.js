const bcrypt = require('bcrypt');
const sqlite = require('better-sqlite3');
// Initialize the sqlite database connection
const db = new sqlite('mydb.sqlite', { verbose: console.log });

const login = async (username, password) => {
  const stmt = db.prepare('SELECT id, password FROM users WHERE username = ?');

  const row = stmt.get(username);
  if (!row) {
    console.log('User not found.');
    return false;
  }


  // Compare the provided password with the stored hash
  const result = await bcrypt.compare(password, row.password);
  if (result) {
    console.log('Login successful! Passwords match.');
    return { id: row.id, username: username };
  } else {
    console.log('Invalid credentials. Passwords do not match.');
    return false;
  }
};



module.exports = { login };

// In server.js, you would use the login function like this:
// const { login } = require('./credentials');
// app.post('/login', (req, res) => {
//   const username = req.body.username;
//   const password = req.body.password;
//   const user = login(username, password);
//   if (user) {
//     req.session.userId = user.id;
//     res.send('Logged in');
//   } else {
//     res.status(401).send('Invalid credentials');
//   }
// });  
