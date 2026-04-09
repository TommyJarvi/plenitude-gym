const express = require('express');
const cors = require('cors');
const serverless = require('serverless-http');
const sqlite3 = require('sqlite3').verbose();

const app = express();

// ================= MIDDLEWARES =================
app.use(cors());
app.use(express.json({ limit: '10mb' }));

// ================= BANCO =================
// IMPORTANTE: usar /tmp na Vercel
const db = new sqlite3.Database('/tmp/academia.db');

// Criar tabela se não existir
db.serialize(() => {
    db.run(`
        CREATE TABLE IF NOT EXISTS alunos (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            nome TEXT,
            telefone TEXT,
            foto TEXT,
            data_inicio TEXT,
            data_vencimento TEXT,
            observacoes TEXT
        )
    `);
});

// ================= ROTAS =================

// LOGIN
app.post('/api/login', (req, res) => {
    const { usuario, senha } = req.body;

    if (usuario === 'admin' && senha === 'plenitude1234') {
        return res.json({
            success: true,
            token: 'token-secreto-plenitude'
        });
    }

    res.status(401).json({
        success: false,
        message: 'Credenciais inválidas'
    });
});

// CADASTRAR ALUNO
app.post('/api/alunos', (req, res) => {
    const { nome, telefone, foto, observacoes } = req.body;

    const dataInicio = new Date();
    const dataVencimento = new Date();
    dataVencimento.setDate(dataInicio.getDate() + 30);

    const sql = `
        INSERT INTO alunos (nome, telefone, foto, data_inicio, data_vencimento, observacoes)
        VALUES (?, ?, ?, ?, ?, ?)
    `;

    db.run(
        sql,
        [
            nome,
            telefone,
            foto,
            dataInicio.toISOString(),
            dataVencimento.toISOString(),
            observacoes
        ],
        function (err) {
            if (err) {
                return res.status(500).json({ error: err.message });
            }

            res.json({
                success: true,
                id: this.lastID
            });
        }
    );
});

// LISTAR ALUNOS
app.get('/api/alunos', (req, res) => {
    db.all(
        "SELECT * FROM alunos ORDER BY data_vencimento ASC",
        [],
        (err, rows) => {
            if (err) {
                return res.status(500).json({ error: err.message });
            }

            res.json(rows);
        }
    );
});

// RENOVAR
app.put('/api/alunos/:id/renovar', (req, res) => {
    const id = req.params.id;

    const novoVencimento = new Date();
    novoVencimento.setDate(novoVencimento.getDate() + 30);

    db.run(
        `UPDATE alunos SET data_vencimento = ? WHERE id = ?`,
        [novoVencimento.toISOString(), id],
        function (err) {
            if (err) {
                return res.status(500).json({ error: err.message });
            }

            res.json({
                success: true,
                message: 'Mensalidade renovada com sucesso!'
            });
        }
    );
});

// EXCLUIR
app.delete('/api/alunos/:id', (req, res) => {
    db.run(
        `DELETE FROM alunos WHERE id = ?`,
        req.params.id,
        function (err) {
            if (err) {
                return res.status(500).json({ error: err.message });
            }

            res.json({ success: true });
        }
    );
});

// ================= EXPORT PRA VERCEL =================
module.exports = app;
module.exports.handler = serverless(app);