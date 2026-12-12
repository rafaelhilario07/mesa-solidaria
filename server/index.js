import "dotenv/config";
import express from "express";
import jwt from "jsonwebtoken";
import pool from "./db.js";

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || "segredo_mesa_solidaria";

app.use(express.json());

// Middleware de autenticação
function autenticar(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ erro: "Token não fornecido. Faça login." });
  }

  const token = authHeader.split(" ")[1];
  try {
    req.usuario = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    return res.status(401).json({ erro: "Sessão expirada ou token inválido. Faça login novamente." });
  }
}

// ==================== ROTAS PÚBLICAS ====================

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

app.post("/api/login", async (req, res) => {
  const { email, senha } = req.body;

  if (!email || !senha) {
    return res.status(400).json({ erro: "E-mail e senha são obrigatórios." });
  }

  try {
    const [rows] = await pool.query(
      "SELECT id_usuario, nome, email, senha FROM usuario WHERE email = ?",
      [email.trim()]
    );

    if (!rows.length || rows[0].senha !== senha) {
      return res.status(401).json({ erro: "E-mail ou senha inválidos." });
    }

    const usuario = rows[0];
    const token = jwt.sign(
      { id_usuario: usuario.id_usuario, nome: usuario.nome, email: usuario.email },
      JWT_SECRET,
      { expiresIn: "4h" }
    );

    res.json({
      token,
      usuario: { id_usuario: usuario.id_usuario, nome: usuario.nome, email: usuario.email },
    });
  } catch (err) {
    res.status(500).json({ erro: "Erro ao realizar login." });
  }
});

// ==================== DOADORES (PROTEGIDO) ====================

app.get("/api/doadores", autenticar, async (req, res) => {
  try {
    const [rows] = await pool.query(
      "SELECT id_doador, nome, email, telefone, data_cadastro FROM doador ORDER BY id_doador DESC"
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ erro: "Erro ao buscar doadores." });
  }
});

app.post("/api/doadores", autenticar, async (req, res) => {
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

app.put("/api/doadores/:id", autenticar, async (req, res) => {
  const { id } = req.params;
  const { nome, email, telefone } = req.body;

  if (!nome || nome.trim() === "") {
    return res.status(400).json({ erro: "O nome do doador é obrigatório." });
  }

  try {
    const [result] = await pool.query(
      "UPDATE doador SET nome = ?, email = ?, telefone = ? WHERE id_doador = ?",
      [nome.trim(), email || null, telefone || null, id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ erro: "Doador não encontrado." });
    }

    res.json({
      id_doador: Number(id),
      nome: nome.trim(),
      email: email || null,
      telefone: telefone || null,
    });
  } catch (err) {
    if (err.code === "ER_DUP_ENTRY") {
      return res.status(409).json({ erro: "Este e-mail já está cadastrado." });
    }
    res.status(500).json({ erro: "Erro ao atualizar doador." });
  }
});

app.delete("/api/doadores/:id", autenticar, async (req, res) => {
  const { id } = req.params;

  try {
    const [result] = await pool.query("DELETE FROM doador WHERE id_doador = ?", [id]);

    if (result.affectedRows === 0) {
      return res.status(404).json({ erro: "Doador não encontrado." });
    }

    res.json({ mensagem: "Doador excluído com sucesso." });
  } catch (err) {
    if (err.code === "ER_ROW_IS_REFERENCED_2") {
      return res.status(409).json({
        erro: "Não é possível excluir este doador porque ele possui doações registradas.",
      });
    }
    res.status(500).json({ erro: "Erro ao excluir doador." });
  }
});

// ==================== CATEGORIAS E ITENS (PROTEGIDO) ====================

app.get("/api/categorias", autenticar, async (req, res) => {
  try {
    const [rows] = await pool.query(
      "SELECT id_categoria, nome FROM categoria ORDER BY nome"
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ erro: "Erro ao buscar categorias." });
  }
});

app.get("/api/itens", autenticar, async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT i.id_item, i.nome, i.unidade, i.id_categoria, c.nome AS categoria
      FROM item i
      JOIN categoria c ON i.id_categoria = c.id_categoria
      ORDER BY i.nome
    `);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ erro: "Erro ao buscar itens." });
  }
});

// ==================== DOAÇÕES (PROTEGIDO) ====================

app.get("/api/doacoes", autenticar, async (req, res) => {
  try {
    const [doacoes] = await pool.query(`
      SELECT d.id_doacao, d.id_doador, dr.nome AS doador_nome, d.data_doacao, d.observacao
      FROM doacao d
      JOIN doador dr ON d.id_doador = dr.id_doador
      ORDER BY d.data_doacao DESC, d.id_doacao DESC
    `);

    if (!doacoes.length) {
      return res.json([]);
    }

    const [itens] = await pool.query(`
      SELECT di.id_doacao, di.id_item, i.nome, i.unidade, di.quantidade
      FROM doacao_item di
      JOIN item i ON di.id_item = i.id_item
    `);

    const resultado = doacoes.map((doacao) => ({
      ...doacao,
      itens: itens.filter((item) => item.id_doacao === doacao.id_doacao),
    }));

    res.json(resultado);
  } catch (err) {
    res.status(500).json({ erro: "Erro ao buscar doações." });
  }
});

app.post("/api/doacoes", autenticar, async (req, res) => {
  const { id_doador, data_doacao, observacao, itens } = req.body;

  if (!id_doador || !data_doacao || !Array.isArray(itens) || itens.length === 0) {
    return res.status(400).json({
      erro: "Doador, data da doação e pelo menos um item são obrigatórios.",
    });
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [doacaoResult] = await conn.query(
      "INSERT INTO doacao (id_doador, data_doacao, observacao) VALUES (?, ?, ?)",
      [id_doador, data_doacao, observacao || null]
    );

    const id_doacao = doacaoResult.insertId;

    for (const item of itens) {
      if (!item.id_item || !item.quantidade || item.quantidade <= 0) {
        throw new Error("ITEM_INVALIDO");
      }
      await conn.query(
        "INSERT INTO doacao_item (id_doacao, id_item, quantidade) VALUES (?, ?, ?)",
        [id_doacao, item.id_item, item.quantidade]
      );
    }

    await conn.commit();
    res.status(201).json({
      id_doacao,
      id_doador,
      data_doacao,
      observacao: observacao || null,
      itens,
    });
  } catch (err) {
    await conn.rollback();
    if (err.message === "ITEM_INVALIDO") {
      return res.status(400).json({ erro: "Cada item precisa ter ID e quantidade maior que zero." });
    }
    if (err.code === "ER_NO_REFERENCED_ROW_2") {
      return res.status(400).json({ erro: "Doador ou item informado não existe." });
    }
    res.status(500).json({ erro: "Erro ao registrar doação." });
  } finally {
    conn.release();
  }
});

app.put("/api/doacoes/:id", autenticar, async (req, res) => {
  const { id } = req.params;
  const { id_doador, data_doacao, observacao, itens } = req.body;

  if (!id_doador || !data_doacao || !Array.isArray(itens) || itens.length === 0) {
    return res.status(400).json({
      erro: "Doador, data da doação e pelo menos um item são obrigatórios.",
    });
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [result] = await conn.query(
      "UPDATE doacao SET id_doador = ?, data_doacao = ?, observacao = ? WHERE id_doacao = ?",
      [id_doador, data_doacao, observacao || null, id]
    );

    if (result.affectedRows === 0) {
      await conn.rollback();
      return res.status(404).json({ erro: "Doação não encontrada." });
    }

    await conn.query("DELETE FROM doacao_item WHERE id_doacao = ?", [id]);

    for (const item of itens) {
      if (!item.id_item || !item.quantidade || item.quantidade <= 0) {
        throw new Error("ITEM_INVALIDO");
      }
      await conn.query(
        "INSERT INTO doacao_item (id_doacao, id_item, quantidade) VALUES (?, ?, ?)",
        [id, item.id_item, item.quantidade]
      );
    }

    await conn.commit();
    res.json({
      id_doacao: Number(id),
      id_doador,
      data_doacao,
      observacao: observacao || null,
      itens,
    });
  } catch (err) {
    await conn.rollback();
    if (err.message === "ITEM_INVALIDO") {
      return res.status(400).json({ erro: "Cada item precisa ter ID e quantidade maior que zero." });
    }
    if (err.code === "ER_NO_REFERENCED_ROW_2") {
      return res.status(400).json({ erro: "Doador ou item informado não existe." });
    }
    res.status(500).json({ erro: "Erro ao atualizar doação." });
  } finally {
    conn.release();
  }
});

app.delete("/api/doacoes/:id", autenticar, async (req, res) => {
  const { id } = req.params;

  try {
    const [result] = await pool.query("DELETE FROM doacao WHERE id_doacao = ?", [id]);

    if (result.affectedRows === 0) {
      return res.status(404).json({ erro: "Doação não encontrada." });
    }

    res.json({ mensagem: "Doação excluída com sucesso." });
  } catch (err) {
    res.status(500).json({ erro: "Erro ao excluir doação." });
  }
});

app.listen(PORT, () => {
  console.log(`API rodando em http://localhost:${PORT}`);
});