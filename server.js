// server.js - THE FINAL VERSION WITH THE BUG WORKAROUND

const express = require('express');
const path = require('path');
const cors = require('cors');
const { Pool } = require('pg');
const bcrypt = require('bcrypt');
require('dotenv').config();

// --- 1. DATABASE SETUP ---
const pool = new Pool({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    ssl: { rejectUnauthorized: false }
});

const initDatabase = async () => {
    let client;
    try {
        client = await pool.connect();
        console.log('Successfully connected to the online Supabase database.');
        await client.query(`CREATE TABLE IF NOT EXISTS users (user_id SERIAL PRIMARY KEY, nom_utilisateur VARCHAR(50) NOT NULL UNIQUE, mot_de_passe VARCHAR(255) NOT NULL, email VARCHAR(100));`);
        await client.query(`CREATE TABLE IF NOT EXISTS reclamations (Id_Reclamation SERIAL PRIMARY KEY, Titre_de_reclamation VARCHAR(255) NOT NULL, Nom_du_Client VARCHAR(100) NOT NULL, Adresse_du_Client TEXT, Article VARCHAR(100), Probleme TEXT NOT NULL, Statut VARCHAR(20) CHECK (Statut IN ('Non résolu', 'En cours', 'Résolu')) DEFAULT 'Non résolu', created_by INT, created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP, updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP, FOREIGN KEY (created_by) REFERENCES users(user_id) ON DELETE SET NULL);`);
        const res = await client.query('SELECT * FROM users WHERE nom_utilisateur = $1', ['admin']);
        if (res.rowCount === 0) {
            const hashedPassword = await bcrypt.hash('adminmachia123', 10);
            await client.query('INSERT INTO users (nom_utilisateur, mot_de_passe) VALUES ($1, $2)', ['admin', hashedPassword]);
            console.log('Default admin account created.');
        }
        console.log('Database tables are ready.');
    } catch (error) {
        console.error('FATAL: Could not initialize database:', error);
        process.exit(1);
    } finally {
        if (client) client.release();
    }
};

// --- 2. SERVER AND ROUTES SETUP ---
const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

initDatabase();

// --- API ROUTES ---
app.post('/api/auth/login', async (req, res) => {
    const { username, password } = req.body;
    if (!username || !password) return res.status(400).json({ message: 'Username and password are required.' });
    try {
        const result = await pool.query('SELECT * FROM users WHERE nom_utilisateur = $1', [username]);
        if (result.rows.length === 0) return res.status(401).json({ message: 'Nom d\'utilisateur ou mot de passe incorrect' });
        const user = result.rows[0];
        const isMatch = await bcrypt.compare(password, user.mot_de_passe);
        if (!isMatch) return res.status(401).json({ message: 'Nom d\'utilisateur ou mot de passe incorrect' });
        res.json({ username: user.nom_utilisateur, fullName: 'Administrateur', initials: 'AM' });
    } catch (error) {
        res.status(500).json({ message: 'Server error during login.', error: error.message });
    }
});

app.get('/api/reclamations', async (req, res) => {
    try {
        const { rows } = await pool.query('SELECT * FROM reclamations ORDER BY created_at DESC');
        res.json(rows);
    } catch (error) { res.status(500).json({ message: 'Failed to fetch reclamations.', error: error.message }); }
});
app.post('/api/reclamations', async (req, res) => {
    const { titre, nom, adresse, article, probleme, statut } = req.body;
    try {
        const result = await pool.query('INSERT INTO reclamations (Titre_de_reclamation, Nom_du_Client, Adresse_du_Client, Article, Probleme, Statut) VALUES ($1, $2, $3, $4, $5, $6) RETURNING *', [titre, nom, adresse, article, probleme, statut]);
        res.status(201).json(result.rows[0]);
    } catch (error) { res.status(500).json({ message: 'Failed to create reclamation.', error: error.message }); }
});
app.patch('/api/reclamations/:id', async (req, res) => {
    const { id } = req.params;
    const { titre, nom, adresse, article, probleme, statut } = req.body;
    try {
        await pool.query('UPDATE reclamations SET Titre_de_reclamation = $1, Nom_du_Client = $2, Adresse_du_Client = $3, Article = $4, Probleme = $5, Statut = $6, updated_at = NOW() WHERE Id_Reclamation = $7', [titre, nom, adresse, article, probleme, statut, id]);
        res.json({ message: 'Reclamation updated successfully.' });
    } catch (error) { res.status(500).json({ message: 'Failed to update reclamation.', error: error.message }); }
});
app.delete('/api/reclamations/:id', async (req, res) => {
    const { id } = req.params;
    try {
        await pool.query('DELETE FROM reclamations WHERE Id_Reclamation = $1', [id]);
        res.json({ message: 'Reclamation deleted successfully.' });
    } catch (error) { res.status(500).json({ message: 'Failed to delete reclamation.', error: error.message }); }
});

// --- THE WORKAROUND FOR THE BUG ---
// This line replaces app.get('*', ...)
// It does the same thing but avoids the character that causes the crash on your machine.
app.get(/^(?!\/api\/).*$/, (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// --- Vercel Export ---
module.exports = app;

// --- Local Server Start ---
const PORT = 3000;
app.listen(PORT, () => {
    console.log(`\n--- Full server with workaround is running for local testing ---`);
    console.log(`--- Access your app at: http://localhost:${PORT} ---`);
});