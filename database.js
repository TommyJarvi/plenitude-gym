const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.resolve(__dirname, 'academia.db');
const db = new sqlite3.Database(dbPath);

db.serialize(() => {
    // Cria a tabela de alunos se não existir
    db.run(`CREATE TABLE IF NOT EXISTS alunos (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        nome TEXT NOT NULL,
        telefone TEXT NOT NULL,
        foto TEXT, 
        data_inicio DATE NOT NULL,
        data_vencimento DATE NOT NULL,
        observacoes TEXT
    )`);
});

module.exports = db;