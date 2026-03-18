import React, { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { apiFetch } from "./lib/api";
import { clearAuth, getStoredUser } from "./lib/auth";
import { Home, Users, Settings, Plus, Trash2, Save } from "lucide-react";

const CSS = `
:root{ --bg:#f8fafc; --text:#0f172a; --muted:#64748b; --card:#fff; --border:#e2e8f0; --primary:#2563eb; --danger:#ef4444; }
*{box-sizing:border-box} body{margin:0}
.wrap{min-height:100vh;display:flex;background:var(--bg);color:var(--text);font-family:ui-sans-serif,system-ui,-apple-system,Segoe UI,Roboto}
.sidebar{width:260px;background:#fff;border-right:1px solid var(--border);padding:16px;display:flex;flex-direction:column;gap:10px}
.logo{font-weight:800;font-size:18px;margin:4px 0 8px}
.nav{display:flex;flex-direction:column;gap:6px}
.nav a{display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:12px;color:#334155;text-decoration:none}
.nav a:hover{background:#f1f5f9}
.main{flex:1;min-width:0;display:flex;flex-direction:column}
.top{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:14px 16px;background:#fff;border-bottom:1px solid var(--border)}
.title{font-size:18px;font-weight:800;margin:0}
.btn{display:inline-flex;align-items:center;gap:8px;border:1px solid var(--border);background:#fff;color:#111827;padding:10px 12px;border-radius:12px;cursor:pointer;font-weight:700}
.btn.primary{background:var(--primary);border-color:var(--primary);color:#fff}
.btn.danger{background:var(--danger);border-color:var(--danger);color:#fff}
.content{padding:16px;display:grid;gap:16px}
.grid{display:grid;gap:12px;grid-template-columns:repeat(2,minmax(0,1fr))}
.card{background:var(--card);border:1px solid var(--border);border-radius:16px;padding:14px}
.card h3{margin:0 0 10px;font-size:16px}
.row{display:flex;gap:10px;flex-wrap:wrap;align-items:center}
.input{flex:1;min-width:140px;border:1px solid var(--border);border-radius:12px;padding:10px 12px;font-size:14px}
.muted{color:var(--muted);font-size:13px}
.list{display:grid;gap:10px}
.classItem{display:flex;gap:10px;align-items:center;justify-content:space-between;border:1px solid var(--border);border-radius:14px;padding:10px 12px;background:#fff}
.classLeft{display:flex;flex-direction:column;gap:4px;min-width:0}
.className{font-weight:800}
.classActions{display:flex;gap:8px;align-items:center}
@media (max-width: 900px){ .grid{grid-template-columns:1fr} }
@media (max-width: 768px){
  .wrap{flex-direction:column}
  .sidebar{width:100%;border-right:none;border-bottom:1px solid var(--border)}
  .nav{flex-direction:row;flex-wrap:wrap}
  .top{flex-direction:column;align-items:flex-start}
}
`;

export default function GestorTurmas() {
  const navigate = useNavigate();
  const user = useMemo(() => getStoredUser(), []);

  const [turmas, setTurmas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [newNome, setNewNome] = useState("");
  const [assignTurmaId, setAssignTurmaId] = useState("");
  const [assignAlunoId, setAssignAlunoId] = useState("");
  const [assignProfId, setAssignProfId] = useState("");

  async function load() {
    setLoading(true);
    setError("");
    try {
      const data = await apiFetch("/api/classes");
      setTurmas(data.turmas || []);
    } catch (e) {
      setError(e.message || "Falha ao carregar turmas");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  function logout() {
    clearAuth();
    navigate("/login");
  }

  async function createTurma() {
    if (!newNome.trim()) return;
    setError("");
    try {
      await apiFetch("/api/classes", { method: "POST", body: JSON.stringify({ nome: newNome.trim() }) });
      setNewNome("");
      await load();
    } catch (e) {
      setError(e.message || "Falha ao criar turma");
    }
  }

  async function renameTurma(id, nome) {
    setError("");
    try {
      await apiFetch(`/api/classes/${id}`, { method: "PUT", body: JSON.stringify({ nome }) });
      await load();
    } catch (e) {
      setError(e.message || "Falha ao renomear turma");
    }
  }

  async function deleteTurma(id) {
    if (!confirm("Remover a turma?")) return;
    setError("");
    try {
      await apiFetch(`/api/classes/${id}`, { method: "DELETE" });
      await load();
    } catch (e) {
      setError(e.message || "Falha ao remover turma");
    }
  }

  async function assignAluno() {
    const turmaId = Number(assignTurmaId);
    const alunoId = Number(assignAlunoId);
    if (!turmaId || !alunoId) return;
    setError("");
    try {
      await apiFetch(`/api/classes/${turmaId}/assign-student`, { method: "POST", body: JSON.stringify({ alunoId }) });
      setAssignAlunoId("");
      await load();
    } catch (e) {
      setError(e.message || "Falha ao vincular aluno");
    }
  }

  async function assignProfessor() {
    const turmaId = Number(assignTurmaId);
    const professorId = Number(assignProfId);
    if (!turmaId || !professorId) return;
    setError("");
    try {
      await apiFetch(`/api/classes/${turmaId}/assign-teacher`, { method: "POST", body: JSON.stringify({ professorId }) });
      setAssignProfId("");
      await load();
    } catch (e) {
      setError(e.message || "Falha ao vincular professor");
    }
  }

  return (
    <div className="wrap">
      <style>{CSS}</style>

      <aside className="sidebar">
        <div className="logo">Escola+</div>
        <nav className="nav">
          <Link to="/desempenho"><Home size={18} /> Painel</Link>
          <Link to="/gestor/turmas"><Users size={18} /> Turmas</Link>
          <Link to="/gestor/configuracoes"><Settings size={18} /> Configurações</Link>
        </nav>
        <div className="muted">Logado como: {user?.nome || "Gestor"}</div>
        <button className="btn danger" onClick={logout}>Sair</button>
      </aside>

      <main className="main">
        <header className="top">
          <h1 className="title">Turmas</h1>
          <div className="row" style={{ width: "100%" }}>
            <input className="input" value={newNome} onChange={(e) => setNewNome(e.target.value)} placeholder="Nome da turma (ex.: 1A)" />
            <button className="btn primary" onClick={createTurma}><Plus size={18} /> Criar</button>
          </div>
        </header>

        <div className="content">
          {error && <div className="card" style={{ borderColor: "#fecaca", background: "#fef2f2" }}>{error}</div>}

          <div className="grid">
            <section className="card">
              <h3>Vincular alunos/professores</h3>
              <div className="row">
                <select className="input" value={assignTurmaId} onChange={(e) => setAssignTurmaId(e.target.value)}>
                  <option value="">Selecione a turma</option>
                  {turmas.map((t) => (
                    <option key={t.id} value={t.id}>{t.nome} (id {t.id})</option>
                  ))}
                </select>
              </div>
              <div className="row">
                <input className="input" value={assignAlunoId} onChange={(e) => setAssignAlunoId(e.target.value)} placeholder="Aluno ID (usuarios.id)" />
                <button className="btn" onClick={assignAluno}><Save size={18} /> Vincular aluno</button>
              </div>
              <div className="row">
                <input className="input" value={assignProfId} onChange={(e) => setAssignProfId(e.target.value)} placeholder="Professor ID (usuarios.id)" />
                <button className="btn" onClick={assignProfessor}><Save size={18} /> Vincular professor</button>
              </div>
              <div className="muted">Dica: IDs você pega na tabela `usuarios` no MySQL.</div>
            </section>

            <section className="card">
              <h3>Lista de turmas</h3>
              {loading ? (
                <div className="muted">Carregando...</div>
              ) : (
                <div className="list">
                  {turmas.map((t) => (
                    <TurmaRow key={t.id} turma={t} onRename={renameTurma} onDelete={deleteTurma} />
                  ))}
                  {turmas.length === 0 && <div className="muted">Nenhuma turma cadastrada.</div>}
                </div>
              )}
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}

function TurmaRow({ turma, onRename, onDelete }) {
  const [edit, setEdit] = useState(false);
  const [nome, setNome] = useState(turma.nome);

  useEffect(() => setNome(turma.nome), [turma.nome]);

  return (
    <div className="classItem">
      <div className="classLeft">
        <div className="className">{turma.nome}</div>
        <div className="muted">id {turma.id}</div>
      </div>
      <div className="classActions">
        {edit ? (
          <>
            <input className="input" style={{ width: 160 }} value={nome} onChange={(e) => setNome(e.target.value)} />
            <button className="btn" onClick={() => { setEdit(false); onRename(turma.id, nome.trim() || turma.nome); }}><Save size={18} /> Salvar</button>
          </>
        ) : (
          <button className="btn" onClick={() => setEdit(true)}>Renomear</button>
        )}
        <button className="btn danger" onClick={() => onDelete(turma.id)}><Trash2 size={18} /></button>
      </div>
    </div>
  );
}

