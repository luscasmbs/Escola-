const express = require("express");
const router = express.Router();
const db = require("../db");
const { requireAuth, requireRole, requireSameUserOrRole } = require("../middleware/auth");

router.post("/", requireAuth, requireRole("professor", "admin"), (req, res) => {
  const professorId = Number(req.auth.userId);
  const { titulo, descricao, disciplina, pontos, dataEntrega, turmas = [], tipo = "aviso", questoes = [] } = req.body || {};
  if (!professorId || !titulo || !disciplina || !Array.isArray(turmas) || turmas.length === 0) {
    return res.status(400).json({ error: "professorId, titulo, disciplina e turmas são obrigatórios" });
  }

  db.beginTransaction((err) => {
    if (err) return res.status(500).json({ error: "Falha ao iniciar transação" });

    db.query(
      "INSERT INTO atividades (professor_id, titulo, descricao, disciplina, pontos, data_entrega, tipo, questoes) VALUES (?,?,?,?,?,?,?,?)",
      [professorId, titulo, descricao || null, disciplina, pontos || null, dataEntrega || null, tipo, JSON.stringify(questoes)],
      (e1, r1) => {
        if (e1) {
          return db.rollback(() => res.status(500).json({ error: "Erro ao criar atividade" }));
        }
        const atividadeId = r1.insertId;

        if (turmas.length === 0) {
          return db.commit(() => res.json({ id: atividadeId }));
        }

        const values = turmas.map((tid) => [atividadeId, tid]);
        db.query(
          "INSERT INTO atividade_turmas (atividade_id, turma_id) VALUES ?",
          [values],
          (e2) => {
            if (e2) {
              return db.rollback(() => res.status(500).json({ error: "Erro ao vincular turmas" }));
            }

            db.query(
              `INSERT INTO atividade_alunos (atividade_id, aluno_id)
               SELECT ?, u.id FROM usuarios u WHERE u.role='aluno' AND u.turma_id IN (?)`,
              [atividadeId, turmas],
              (e3) => {
                if (e3) {
                  return db.rollback(() => res.status(500).json({ error: "Erro ao distribuir aos alunos" }));
                }
                db.commit((e4) => {
                  if (e4) return db.rollback(() => res.status(500).json({ error: "Erro ao finalizar" }));
                  res.json({ id: atividadeId, ok: true });
                });
              }
            );
          }
        );
      }
    );
  });
});

router.put("/:atividadeId", requireAuth, requireRole("professor", "admin"), (req, res) => {
  const atividadeId = Number(req.params.atividadeId);
  if (!atividadeId) return res.status(400).json({ error: "atividadeId inválido" });

  const professorId = Number(req.auth.userId);
  const { titulo, descricao, pontos, dataEntrega, questoes, tipo } = req.body || {};

  db.query(
    "SELECT professor_id FROM atividades WHERE id=?",
    [atividadeId],
    (e0, rows) => {
      if (e0) return res.status(500).json({ error: "Erro ao buscar atividade" });
      if (!rows || rows.length === 0) return res.status(404).json({ error: "Atividade não encontrada" });
      if (req.auth.role !== "admin" && Number(rows[0].professor_id) !== professorId) {
        return res.status(403).json({ error: "Forbidden" });
      }

      db.query(
        `UPDATE atividades
         SET titulo=COALESCE(?, titulo),
             descricao=?,
             pontos=?,
             data_entrega=?,
             tipo=COALESCE(?, tipo),
             questoes=COALESCE(?, questoes)
         WHERE id=?`,
        [
          titulo ?? null,
          descricao ?? null,
          pontos ?? null,
          dataEntrega ?? null,
          tipo ?? null,
          questoes ? JSON.stringify(questoes) : null,
          atividadeId,
        ],
        (e1, r1) => {
          if (e1) return res.status(500).json({ error: "Erro ao atualizar atividade" });
          res.json({ ok: true, affected: r1.affectedRows });
        }
      );
    }
  );
});

router.get("/by-professor/:professorId", requireAuth, requireSameUserOrRole({ param: "professorId", roles: ["admin"] }), (req, res) => {
  const professorId = Number(req.params.professorId);
  if (!professorId) return res.status(400).json({ error: "professorId inválido" });
  
  db.query(
    `SELECT a.id, a.titulo, a.descricao, a.disciplina, a.pontos, a.data_entrega AS dataEntrega,
            a.tipo, a.questoes, a.created_at,
            COUNT(aa.aluno_id) as total_alunos,
            COUNT(CASE WHEN aa.status = 'entregue' OR aa.status = 'avaliado' THEN 1 END) as entregues
     FROM atividades a
     LEFT JOIN atividade_alunos aa ON a.id = aa.atividade_id
     WHERE a.professor_id = ?
     GROUP BY a.id
     ORDER BY a.created_at DESC`,
    [professorId],
    (err, rows) => {
      if (err) return res.status(500).json({ error: "Erro ao buscar atividades" });
      res.json(rows);
    }
  );
});

router.get("/by-student/:alunoId", requireAuth, requireSameUserOrRole({ param: "alunoId", roles: ["admin"] }), (req, res) => {
  const alunoId = Number(req.params.alunoId);
  if (!alunoId) return res.status(400).json({ error: "alunoId inválido" });
  db.query(
    `SELECT a.id, a.titulo, a.descricao, a.disciplina, a.pontos, a.data_entrega AS dataEntrega,
            a.tipo, a.questoes,
            aa.status, aa.nota, aa.entregue_em AS entregueEm, aa.respostas,
            t.nome AS turma
     FROM atividade_alunos aa
     JOIN atividades a ON a.id = aa.atividade_id
     LEFT JOIN atividade_turmas at ON at.atividade_id = a.id
     LEFT JOIN turmas t ON t.id = at.turma_id
     WHERE aa.aluno_id = ?
     ORDER BY COALESCE(a.data_entrega, a.created_at) DESC`,
    [alunoId],
    (err, rows) => {
      if (err) return res.status(500).json({ error: "Erro ao buscar atividades" });
      res.json(rows);
    }
  );
});

router.get("/:atividadeId/submissions", requireAuth, requireRole("professor", "admin"), (req, res) => {
  const atividadeId = Number(req.params.atividadeId);
  if (!atividadeId) return res.status(400).json({ error: "atividadeId inválido" });

  db.query("SELECT professor_id FROM atividades WHERE id=?", [atividadeId], (e0, rows) => {
    if (e0) return res.status(500).json({ error: "Erro ao buscar atividade" });
    if (!rows || rows.length === 0) return res.status(404).json({ error: "Atividade não encontrada" });
    if (req.auth.role !== "admin" && Number(rows[0].professor_id) !== Number(req.auth.userId)) {
      return res.status(403).json({ error: "Forbidden" });
    }

    db.query(
      `SELECT aa.aluno_id AS alunoId,
              u.nome AS alunoNome,
              u.email AS alunoEmail,
              aa.status,
              aa.nota,
              aa.entregue_em AS entregueEm,
              aa.respostas
       FROM atividade_alunos aa
       JOIN usuarios u ON u.id = aa.aluno_id
       WHERE aa.atividade_id = ?
       ORDER BY COALESCE(aa.entregue_em, '1970-01-01') DESC, u.nome ASC`,
      [atividadeId],
      (e1, submissions) => {
        if (e1) return res.status(500).json({ error: "Erro ao buscar entregas" });
        res.json(
          (submissions || []).map((s) => ({
            alunoId: s.alunoId,
            alunoNome: s.alunoNome,
            alunoEmail: s.alunoEmail,
            status: s.status,
            nota: s.nota,
            entregueEm: s.entregueEm,
            respostas: s.respostas,
          }))
        );
      }
    );
  });
});

router.get("/:atividadeId", requireAuth, (req, res) => {
  const atividadeId = Number(req.params.atividadeId);
  if (!atividadeId) return res.status(400).json({ error: "atividadeId inválido" });

  const userId = Number(req.auth.userId);
  const role = req.auth.role;

  // Professor/admin can view own activity; student can view if assigned.
  const sql =
    role === "aluno"
      ? `SELECT a.*, aa.status, aa.nota, aa.entregue_em AS entregueEm, aa.respostas
         FROM atividades a
         JOIN atividade_alunos aa ON aa.atividade_id=a.id AND aa.aluno_id=?
         WHERE a.id=?`
      : `SELECT a.* FROM atividades a WHERE a.id=? AND (a.professor_id=? OR ?='admin')`;

  const params = role === "aluno" ? [userId, atividadeId] : [atividadeId, userId, role];

  db.query(sql, params, (err, rows) => {
    if (err) return res.status(500).json({ error: "Erro ao buscar atividade" });
    if (!rows || rows.length === 0) return res.status(404).json({ error: "Atividade não encontrada" });
    const a = rows[0];
    // Normalize fields for frontend
    res.json({
      id: a.id,
      professorId: a.professor_id,
      titulo: a.titulo,
      descricao: a.descricao,
      disciplina: a.disciplina,
      pontos: a.pontos,
      dataEntrega: a.data_entrega,
      tipo: a.tipo,
      questoes: a.questoes,
      created_at: a.created_at,
      status: a.status,
      nota: a.nota,
      entregueEm: a.entregueEm,
      respostas: a.respostas,
    });
  });
});

router.post("/:atividadeId/submit", requireAuth, requireRole("aluno", "admin"), (req, res) => {
  const atividadeId = Number(req.params.atividadeId);
  const alunoId = Number(req.auth.userId);
  const { respostas } = req.body || {};
  if (!atividadeId || !alunoId) return res.status(400).json({ error: "atividadeId inválido" });

  db.query(
    `SELECT a.tipo, a.questoes, a.pontos, a.data_entrega AS dataEntrega
     FROM atividades a WHERE a.id=?`,
    [atividadeId],
    (e0, rows) => {
      if (e0) return res.status(500).json({ error: "Erro ao buscar atividade" });
      if (!rows || rows.length === 0) return res.status(404).json({ error: "Atividade não encontrada" });
      const atividade = rows[0];
      const deadline = atividade.dataEntrega ? new Date(atividade.dataEntrega) : null;
      if (deadline && deadline.getTime() < Date.now()) {
        return res.status(400).json({ error: "Prazo expirado" });
      }
      if (atividade.tipo === "aviso") return res.status(400).json({ error: "Aviso não aceita entrega" });

      let notaFinal = null;
      let statusFinal = "entregue";
      let respostasFinal = respostas;

      if (atividade.tipo === "multipla") {
        const questoes = JSON.parse(atividade.questoes || "[]");
        const mapaCorretas = new Map();
        for (const q of questoes) {
          if (q && q.id != null) mapaCorretas.set(String(q.id), q.respostaCorreta);
        }

        const respostasArr = Array.isArray(respostas) ? respostas : [];
        let total = 0;
        let corretas = 0;
        const enriquecidas = respostasArr.map((r) => {
          const key = String(r.questaoId);
          const corretaIndex = mapaCorretas.get(key);
          const respostaIdx = typeof r.respostaIndex === "number" ? r.respostaIndex : null;
          const isCorrect = corretaIndex != null && respostaIdx != null && Number(respostaIdx) === Number(corretaIndex);
          if (corretaIndex != null) total += 1;
          if (isCorrect) corretas += 1;
          return { ...r, correta: isCorrect };
        });
        respostasFinal = enriquecidas;
        const pontos = atividade.pontos != null ? Number(atividade.pontos) : total;
        notaFinal = total > 0 ? Number(((corretas / total) * pontos).toFixed(2)) : 0;
        statusFinal = "avaliado";
      }

      db.query(
        "UPDATE atividade_alunos SET status=?, entregue_em=NOW(), nota=?, respostas=? WHERE atividade_id=? AND aluno_id=? AND status IN ('pendente','entregue')",
        [statusFinal, notaFinal, respostasFinal ? JSON.stringify(respostasFinal) : null, atividadeId, alunoId],
        (e1, r1) => {
          if (e1) return res.status(500).json({ error: "Erro ao entregar atividade" });
          res.json({ ok: true, affected: r1.affectedRows, status: statusFinal, nota: notaFinal });
        }
      );
    }
  );
});

router.post("/:atividadeId/grade", requireAuth, requireRole("professor", "admin"), (req, res) => {
  const atividadeId = Number(req.params.atividadeId);
  const alunoId = Number(req.body?.alunoId);
  const nota = req.body?.nota;
  if (!atividadeId || !alunoId) return res.status(400).json({ error: "atividadeId e alunoId são obrigatórios" });

  // Ensure ownership for professor (admin bypass)
  db.query("SELECT professor_id FROM atividades WHERE id=?", [atividadeId], (e0, rows) => {
    if (e0) return res.status(500).json({ error: "Erro ao buscar atividade" });
    if (!rows || rows.length === 0) return res.status(404).json({ error: "Atividade não encontrada" });
    if (req.auth.role !== "admin" && Number(rows[0].professor_id) !== Number(req.auth.userId)) {
      return res.status(403).json({ error: "Forbidden" });
    }
    db.query(
      "UPDATE atividade_alunos SET status='avaliado', nota=? WHERE atividade_id=? AND aluno_id=?",
      [nota ?? null, atividadeId, alunoId],
      (e1, r1) => {
        if (e1) return res.status(500).json({ error: "Erro ao avaliar atividade" });
        res.json({ ok: true, affected: r1.affectedRows });
      }
    );
  });
});

// Backward compatibility (old endpoint name)
router.post("/:atividadeId/entregar", (req, res) => {
  return res.status(410).json({ error: "Endpoint deprecated. Use /submit." });
});

// Rota para auto-resposta quando prazo expira
router.post("/:atividadeId/auto-responder", requireAuth, requireRole("professor", "admin"), (req, res) => {
  const atividadeId = Number(req.params.atividadeId);
  if (!atividadeId) return res.status(400).json({ error: "atividadeId é obrigatório" });
  
  // Garantir ownership da atividade (admin bypass)
  db.query("SELECT professor_id, questoes FROM atividades WHERE id = ?", [atividadeId], (e0, rows0) => {
    if (e0) return res.status(500).json({ error: "Erro ao buscar atividade" });
    if (!rows0 || rows0.length === 0) return res.status(404).json({ error: "Atividade não encontrada" });
    if (req.auth.role !== "admin" && Number(rows0[0].professor_id) !== Number(req.auth.userId)) {
      return res.status(403).json({ error: "Forbidden" });
    }

    const questoes = JSON.parse(rows0[0].questoes || "[]");
    const respostasPadrao = questoes.map((q) => ({
      questaoId: q.id,
      resposta: q.respostaPadrao || (q.tipo === "multipla" ? q.alternativas?.[0] : ""),
      correta: q.respostaPadrao ? true : false,
    }));

    // Atualizar todos os alunos pendentes com auto-resposta
    db.query(
      `UPDATE atividade_alunos 
       SET status='entregue', entregue_em=NOW(), respostas=?, nota=0
       WHERE atividade_id=? AND status='pendente'`,
      [JSON.stringify(respostasPadrao), atividadeId],
      (err, r) => {
        if (err) return res.status(500).json({ error: "Erro ao aplicar auto-resposta" });
        res.json({ ok: true, affected: r.affectedRows });
      }
    );
  });
});

module.exports = router;


