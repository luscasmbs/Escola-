const db = require("../db");

const authController = {
  login: (req, res) => {
    const { email, senha } = req.body;

    if (!email || !senha) {
      return res.status(400).json({ message: "Preencha todos os campos!" });
    }

    db.query(
      "SELECT * FROM usuarios WHERE email = ? AND senha = ?",
      [email, senha],
      (err, results) => {
        if (err) {
          console.error(err);
          return res.status(500).json({ message: "Erro no servidor." });
        }

        if (results.length === 0) {
          return res.status(401).json({ message: "Usuário ou senha inválidos." });
        }

        const user = results[0];
        
        // Aqui você pode redirecionar baseado no "role" do usuário
        if (user.role === "aluno") {
          return res.json({ user, redirect: "/Alunodiscip" });
        } else if (user.role === "professor") {
          return res.json({ user, redirect: "/prof/dashboard" });
        } else if (user.role === "gestor" || user.role === "admin") {
          return res.json({ user, redirect: "/desempenho" });
        } else {
          return res.status(401).json({ message: "Tipo de usuário não reconhecido." });
        }
      }
    );
  },

  createStudentAccount: (req, res) => {
    const { gestorEmail, gestorSenha, nome, email, senha, turmaId } = req.body;

    // Validar campos obrigatórios
    if (!gestorEmail || !gestorSenha || !nome || !email || !senha || !turmaId) {
      return res.status(400).json({ message: "Todos os campos são obrigatórios!" });
    }

    // Primeiro, verificar se o gestor tem permissão
    db.query(
      "SELECT * FROM usuarios WHERE email = ? AND senha = ? AND (role = 'gestor' OR role = 'admin')",
      [gestorEmail, gestorSenha],
      (err, gestorResults) => {
        if (err) {
          console.error(err);
          return res.status(500).json({ message: "Erro no servidor." });
        }

        if (gestorResults.length === 0) {
          return res.status(401).json({ message: "Credenciais de gestor inválidas ou sem permissão." });
        }

        // Verificar se a turma existe
        db.query(
          "SELECT id FROM turmas WHERE id = ?",
          [turmaId],
          (err, turmaResults) => {
            if (err) {
              console.error(err);
              return res.status(500).json({ message: "Erro ao verificar turma." });
            }

            if (turmaResults.length === 0) {
              return res.status(400).json({ message: "Turma não encontrada." });
            }

            // Verificar se o email já existe
            db.query(
              "SELECT id FROM usuarios WHERE email = ?",
              [email],
              (err, emailResults) => {
                if (err) {
                  console.error(err);
                  return res.status(500).json({ message: "Erro ao verificar email." });
                }

                if (emailResults.length > 0) {
                  return res.status(400).json({ message: "Email já está em uso." });
                }

                // Criar o aluno
                db.query(
                  "INSERT INTO usuarios (nome, email, senha, role, turma_id) VALUES (?, ?, ?, 'aluno', ?)",
                  [nome, email, senha, turmaId],
                  (err, insertResults) => {
                    if (err) {
                      console.error(err);
                      return res.status(500).json({ message: "Erro ao criar conta do aluno." });
                    }

                    res.json({ 
                      message: "Conta do aluno criada com sucesso!",
                      alunoId: insertResults.insertId 
                    });
                  }
                );
              }
            );
          }
        );
      }
    );
  },

  getTurmas: (req, res) => {
    db.query(
      "SELECT id, nome FROM turmas ORDER BY nome",
      (err, results) => {
        if (err) {
          console.error(err);
          return res.status(500).json({ message: "Erro ao buscar turmas." });
        }

        res.json({ turmas: results });
      }
    );
  }
};

module.exports = authController;
