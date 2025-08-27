 // db.js in app-fresh

 const { Pool } = require('pg');
 const bcrypt = require('bcrypt');
 require('dotenv').config();

 const pool = new Pool({
     host: process.env.DB_HOST,
     port: process.env.DB_PORT,
     user: process.env.DB_USER,
     password: process.env.DB_PASSWORD,
     database: process.env.DB_NAME,
     ssl: { rejectUnauthorized: false }
 });

 const initDatabase = async () => { /* ... Paste the full initDatabase function here ... */ };
 module.exports = { pool, initDatabase };