const express = require("express");
const { z } = require("zod");
const db = require("../db");
const { requireAuth, requireRole } = require("../middleware/auth");

const router = express.Router();

const createClassSchema = z.object({
  nome: z.string().min(1).max(50),
});

const updateClassSchema = z.object({
  nome: z.string().min(1).max(50),
});

function requireTeacherHasClass(req, turmaId, cb) {
  const userId = Number(req.auth.userId);
  const role = req.auth.role;
  if (role === "admin") return cb(null, true);
  db.query(
    "SELECT 1 FROM user_turmas WHERE user_id=? AND turma_id=? LIMIT 1",
    [userId, turmaId],
    (err, rows) => {
      if (err) return cb(err);
      cb(null, !!(rows && rows[0]));
    }
  );
}

// List classes (gestor/admin)
router.get("/", requireAuth, requireRole("gestor", "admin"), (_req, res) => {
  db.query(
    "SELECT id, nome, ano FROM turmas ORDER BY ano, nome",
    (err, rows) => {
      if (err) return res.status(500).json({ error: "Erro ao buscar turmas" });
      res.json({ turmas: rows });
    }
  );
});

// List classes assigned to current teacher (prof/admin)
router.get("/me", requireAuth, requireRole("professor", "admin"), (req, res) => {
  const userId = Number(req.auth.userId);
  if (req.auth.role === "admin") {
    return db.query("SELECT id, nome, ano FROM turmas ORDER BY ano, nome", (err, rows) => {
      if (err) return res.status(500).json({ error: "Erro ao buscar turmas" });
      res.json({ turmas: rows });
    });
  }
  db.query(
    `SELECT t.id, t.nome, t.ano
     FROM user_turmas ut
     JOIN turmas t ON t.id = ut.turma_id
     WHERE ut.user_id=?
     ORDER BY t.ano, t.nome`,
    [userId],
    (err, rows) => {
      if (err) return res.status(500).json({ error: "Erro ao buscar turmas" });
      res.json({ turmas: rows });
    }
  );
});

// Overview of a class for teacher/admin
router.get("/:id/overview", requireAuth, requireRole("professor", "admin", "gestor"), (req, res) => {
  const turmaId = Number(req.params.id);
  if (!turmaId) return res.status(400).json({ error: "id inválido" });

  const role = req.auth.role;
  const allow = (cb) => {
    if (role === "gestor" || role === "admin") return cb(null, true);
    return requireTeacherHasClass(req, turmaId, cb);
  };

  allow((err, ok) => {
    if (err) return res.status(500).json({ error: "Erro ao validar permissão" });
    if (!ok) return res.status(403).json({ error: "Forbidden" });

    db.query("SELECT id, nome, ano FROM turmas WHERE id=? LIMIT 1", [turmaId], (e0, trows) => {
      if (e0) return res.status(500).json({ error: "Erro ao buscar turma" });
      if (!trows || trows.length === 0) return res.status(404).json({ error: "Turma não encontrada" });
      const turma = trows[0];

      db.query(
        "SELECT COUNT(*) AS c FROM usuarios WHERE role='aluno' AND turma_id=?",
        [turmaId],
        (e1, srows) => {
          if (e1) return res.status(500).json({ error: "Erro ao contar alunos" });
          const studentCount = Number(srows?.[0]?.c || 0);

          db.query(
            `SELECT d.id, d.nome
             FROM serie_disciplinas sd
             JOIN disciplinas d ON d.id = sd.disciplina_id
             WHERE sd.ano=?
             ORDER BY d.nome`,
            [turma.ano],
            (e2, drows) => {
              if (e2) return res.status(500).json({ error: "Erro ao buscar disciplinas" });

              db.query(
                `SELECT COUNT(DISTINCT a.id) AS totalAtividades,
                        SUM(CASE WHEN aa.status IN ('entregue','avaliado') THEN 1 ELSE 0 END) AS totalEntregas
                 FROM atividade_turmas at
                 JOIN atividades a ON a.id = at.atividade_id
                 LEFT JOIN atividade_alunos aa ON aa.atividade_id = a.id
                 WHERE at.turma_id=?`,
                [turmaId],
                (e3, arows) => {
                  if (e3) return res.status(500).json({ error: "Erro ao buscar atividades" });
                  const totalAtividades = Number(arows?.[0]?.totalAtividades || 0);
                  const totalEntregas = Number(arows?.[0]?.totalEntregas || 0);

                  db.query(
                    `SELECT a.id AS atividadeId, a.titulo, a.disciplina, aa.status, aa.entregue_em AS entregueEm,
                            u.id AS alunoId, u.nome AS alunoNome
                     FROM atividade_turmas at
                     JOIN atividades a ON a.id = at.atividade_id
                     JOIN atividade_alunos aa ON aa.atividade_id = a.id
                     JOIN usuarios u ON u.id = aa.aluno_id
                     WHERE at.turma_id=? AND aa.status IN ('entregue','avaliado')
                     ORDER BY aa.entregue_em DESC
                     LIMIT 8`,
                    [turmaId],
                    (e4, rrows) => {
                      if (e4) return res.status(500).json({ error: "Erro ao buscar entregas recentes" });

                      res.json({
                        turma: { id: turma.id, nome: turma.nome, ano: turma.ano },
                        studentCount,
                        disciplinas: drows || [],
                        totalAtividades,
                        totalEntregas,
                        recentSubmissions: rrows || [],
                      });
                    }
                  );
                }
              );
            }
          );
        }
      );
    });
  });
});

// Create class
router.post("/", requireAuth, requireRole("gestor", "admin"), (req, res) => {
  const parsed = createClassSchema.safeParse(req.body || {});
  if (!parsed.success) return res.status(400).json({ error: "Campos inválidos" });

  db.query(
    "INSERT INTO turmas (nome) VALUES (?)",
    [parsed.data.nome],
    (err, r) => {
      if (err) {
        if (String(err.code) === "ER_DUP_ENTRY") return res.status(400).json({ error: "Turma já existe" });
        return res.status(500).json({ error: "Erro ao criar turma" });
      }
      res.json({ ok: true, id: r.insertId });
    }
  );
});

// Update class
router.put("/:id", requireAuth, requireRole("gestor", "admin"), (req, res) => {
  const id = Number(req.params.id);
  if (!id) return res.status(400).json({ error: "id inválido" });
  const parsed = updateClassSchema.safeParse(req.body || {});
  if (!parsed.success) return res.status(400).json({ error: "Campos inválidos" });

  db.query(
    "UPDATE turmas SET nome=? WHERE id=?",
    [parsed.data.nome, id],
    (err, r) => {
      if (err) {
        if (String(err.code) === "ER_DUP_ENTRY") return res.status(400).json({ error: "Turma já existe" });
        return res.status(500).json({ error: "Erro ao atualizar turma" });
      }
      res.json({ ok: true, affected: r.affectedRows });
    }
  );
});

// Delete class
router.delete("/:id", requireAuth, requireRole("gestor", "admin"), (req, res) => {
  const id = Number(req.params.id);
  if (!id) return res.status(400).json({ error: "id inválido" });

  db.query("DELETE FROM turmas WHERE id=?", [id], (err, r) => {
    if (err) return res.status(500).json({ error: "Erro ao remover turma" });
    res.json({ ok: true, affected: r.affectedRows });
  });
});

// Assign student to class (gestor/admin)
router.post("/:id/assign-student", requireAuth, requireRole("gestor", "admin"), (req, res) => {
  const turmaId = Number(req.params.id);
  const alunoId = Number(req.body?.alunoId);
  if (!turmaId || !alunoId) return res.status(400).json({ error: "turmaId e alunoId são obrigatórios" });

  db.query(
    "UPDATE usuarios SET turma_id=? WHERE id=? AND role='aluno'",
    [turmaId, alunoId],
    (err, r) => {
      if (err) return res.status(500).json({ error: "Erro ao vincular aluno" });
      res.json({ ok: true, affected: r.affectedRows });
    }
  );
});

// Assign teacher to class via user_turmas (gestor/admin)
router.post("/:id/assign-teacher", requireAuth, requireRole("gestor", "admin"), (req, res) => {
  const turmaId = Number(req.params.id);
  const professorId = Number(req.body?.professorId);
  if (!turmaId || !professorId) return res.status(400).json({ error: "turmaId e professorId são obrigatórios" });

  db.query(
    "INSERT IGNORE INTO user_turmas (user_id, turma_id) VALUES (?,?)",
    [professorId, turmaId],
    (err) => {
      if (err) return res.status(500).json({ error: "Erro ao vincular professor" });
      res.json({ ok: true });
    }
  );
});

module.exports = router;

