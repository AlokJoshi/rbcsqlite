require('dotenv').config({ quiet: true });
const { login } = require('./credentials');
const bcrypt = require('bcrypt');
const express = require('express');
const session = require('express-session');
const sqlite = require('better-sqlite3');
const SqliteStore = require('better-sqlite3-session-store')(session);
const app = express();
const PORT = process.env.PORT || 3000;


// 1. Initialize the SQLite database
// connects to the existing SQLite database
const db = new sqlite('mydb.sqlite', { verbose: console.log });

// Optional: Enable WAL mode for better performance
db.pragma('journal_mode = WAL');

// 2. Configure session middleware
app.use(session({
    store: new SqliteStore({
        client: db,

        expired: {
        clear: true, // Automatically clear expired sessions
        intervalMs: 900000 // Interval in milliseconds (15 minutes) for the cleanup check
      }
    }),
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production', // Use true if serving over HTTPS
      maxAge: 1000 * 60 * 60 * 24, // Cookie expiration in milliseconds (e.g., 1 day)
      sameSite: 'lax' // Recommended to mitigate CSRF
    }
}));    


// Middleware to parse JSON bodies
app.use(express.json());  

// Initialize the sqlite and create a sample table
const query = `
CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    username TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL
)`;

db.exec(query);

// Insert sample data with hashed passwords
// {    
    // const random = Math.floor(Math.random() * 10000);
    // const users = [
    //     { name: `Alice${random}`, email: `alice${random}@example.com`,username:`alice${random}`,password:`alice${random}` },
    //     { name: `Bob${random}`, email: `bob${random}@example.com`,username:`bob${random}`,password:`bob${random}` },
    //     { name: `Charlie${random}`, email: `charlie${random}@example.com`,username:`charlie${random}`,password:`charlie${random}` }
    // ];
    // const insert = db.prepare("INSERT INTO users (name, email, username, password) VALUES (?, ?, ?, ?)");
    // users.forEach(user => {
    //     bcrypt.hash(user.password, 10, (err, hash) => {
    //         if (err) {
    //             console.error('Error hashing password for user', user.username, err); 
    //         }else{
    //             try{
    //                 const existingUser = db.prepare("SELECT * FROM users WHERE username = ? OR email = ?").get(user.username, user.email);  
    //                 if (!existingUser) {
    //                     console.log('Inserting user', user.username, 'with hashed password:', hash);
    //                     insert.run(user.name, user.email,user.username,hash);
    //                 } else {
    //                     console.log('User already exists:', user.username);
    //                 }
    //             } catch (err) {
    //                 console.error('Error checking existing user:', err);
    //             }
    //         }
    //     });     
    // });
// }

app.post('/login', async (req, res) => {
  const username = req.body.username;
  const password = req.body.password;
  const user = await login(username, password);
  if (!user) {
    return res.status(401).send('Invalid credentials');
  }
  req.session.userId = user.id; 
  res.json({ message: 'Logged in', userId: user.id });
});

// example route to use the session
app.get('/', (req, res) => {
  if (req.session.views) {
    req.session.views++;
    res.send(`Views: ${req.session.views}. Expires in: ${req.session.cookie.maxAge / 1000}s`);
  } else {
    req.session.views = 1;
    res.send('Welcome to the session demo. Refresh!');
  }
});

// Endpoint to get all users
app.get('/users', (req, res) => {
  try{
    const users = db.prepare("SELECT * FROM users").all();
    res.json({ users: users });
  } catch (err) {
    res.status(500).json({ error: err.message });
  } 
});


// Endpoint to get a user by ID
app.get('/users/:id', (req, res) => {
    const id = req.params.id;
    try {
        const user = db.prepare("SELECT * FROM users WHERE id = ?").get(id);
        res.json({ user: user });
    } catch (err) {
        res.status(500).json({ error: err.message });
    } 
});
// Start the server
app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});
