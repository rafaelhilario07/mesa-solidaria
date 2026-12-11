import "dotenv/config";
import express from "express";
import pool from "./db.js";

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

// Verifica se a API e o banco estão respondendo
app.get("/api/health", async (req, res) => {
  try {
    await pool.query("SELECT 1");
    res.json({
      status: "ok",
      banco: "conectado",
      dataHora: new Date().toLocaleString("pt-BR"),
    });
  } catch (err) {
    res.status(500).json({
      status: "erro",
      banco: "desconectado",
      detalhe: err.message,
    });
  }
});

// Listar todos os doadores
app.get("/api/doadores", async (req, res) => {
  try {
    const [rows] = await pool.query(
      "SELECT id_doador, nome, email, telefone, data_cadastro FROM doador ORDER BY id_doador DESC"
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ erro: "Erro ao buscar doadores." });
  }
});

// Cadastrar um novo doador
app.post("/api/doadores", async (req, res) => {
  const { nome, email, telefone } = req.body;

  if (!nome || nome.trim() === "") {
    return res.status(400).json({ erro: "O nome do doador é obrigatório." });
  }

  try {
    const [result] = await pool.query(
      "INSERT INTO doador (nome, email, telefone) VALUES (?, ?, ?)",
      [nome.trim(), email || null, telefone || null]
    );
    res.status(201).json({
      id_doador: result.insertId,
      nome: nome.trim(),
      email: email || null,
      telefone: telefone || null,
    });
  } catch (err) {
    if (err.code === "ER_DUP_ENTRY") {
      return res.status(409).json({ erro: "Este e-mail já está cadastrado." });
    }
    res.status(500).json({ erro: "Erro ao cadastrar doador." });
  }
});

// Listar categorias
app.get("/api/categorias", async (req, res) => {
  try {
    const [rows] = await pool.query(
      "SELECT id_categoria, nome FROM categoria ORDER BY nome"
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ erro: "Erro ao buscar categorias." });
  }
});

app.listen(PORT, () => {
  console.log(`API rodando em http://localhost:${PORT}`);
});