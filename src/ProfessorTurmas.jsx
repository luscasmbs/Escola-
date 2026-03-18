import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { apiFetch } from "./lib/api";
import { clearAuth, getStoredUser } from "./lib/auth";
import { Users, ClipboardList, BookOpenText } from "lucide-react";
import TeacherShell from "./components/TeacherShell";

const CSS = ` 
:root{ --bg:#f8fafc; --text:#0f172a; --muted:#64748b; --card:#fff; --border:#e2e8f0; --primary:#2563eb; }
*{box-sizing:border-box} body{margin:0}
.dashboard{min-height:100vh;display:flex;background:var(--bg);color:var(--text);font-family:ui-sans-serif,system-ui,-apple-system,Segoe UI,Roboto}
.sidebar{width:256px;display:flex;flex-direction:column;justify-content:space-between;background:#fff;border-right:1px solid var(--border);padding:16px;position:sticky;top:0;height:100vh}
.logo{font-weight:700;font-size:18px;margin:8px 0 16px}
.nav{display:flex;flex-direction:column;gap:6px}
.nav a{display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:12px;color:#334155;text-decoration:none}
.nav a:hover{background:#f1f5f9}
.main{flex:1;display:flex;flex-direction:column;min-height:100vh}
.topbar{height:64px;display:flex;align-items:center;justify-content:space-between;padding:0 16px;border-bottom:1px solid var(--border)}
.search-wrap{position:relative;width:100%;max-width:520px}
.search{width:100%;padding:10px 38px 10px 40px;border:1px solid var(--border);border-radius:12px;background:#fff}
.search:focus{outline:none;border-color:var(--primary);box-shadow:0 0 0 4px rgba(37,99,235,.15)}
.search-icon{position:absolute;left:12px;top:50%;transform:translateY(-50%);pointer-events:none;color:#94a3b8}
.kbd{position:absolute;right:10px;top:50%;transform:translateY(-50%);font-size:12px;color:#94a3b8;border:1px solid var(--border);padding:2px 6px;border-radius:6px;background:#f8fafc}
.logout-btn{margin-left:16px;padding:8px 14px;background:#ef4444;color:#fff;border:none;border-radius:10px;cursor:pointer;font-weight:600}
.logout-btn:hover{background:#dc2626}
.content{padding:24px}
.hero{position:relative;overflow:hidden;border-radius:16px;background:linear-gradient(135deg,#f59e0b,#d97706);color:#fff;padding:24px;box-shadow:0 10px 30px rgba(245,158,11,.22)}
.section-title{margin:20px 0 12px;font-size:16px;font-weight:700}
.card{border:1px solid var(--border);border-radius:12px;padding:16px;background:#fff;margin-bottom:12px}
.muted{color:var(--muted)}

@media (max-width: 768px) { 
  .dashboard{flex-direction:column} 
  .sidebar{width:100%;height:auto;position:static;border-right:none;border-bottom:1px solid var(--border)} 
  .nav{flex-direction:row;flex-wrap:wrap;gap:8px} 
  .nav a{padding:8px 12px;font-size:14px} 
  .topbar{flex-direction:column;gap:12px;height:auto;padding:12px} 
  .search-wrap{max-width:100%} 
  .content{padding:16px}
}
`;

export default function ProfessorTurmas() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [turmas, setTurmas] = useState([]);
  const [overview, setOverview] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const u = getStoredUser();
    setUser(u || null);
    if (!u || (u.role !== "professor" && u.role !== "admin")) navigate("/login");
  }, [navigate]);

  useEffect(() => {
    setLoading(true);
    setError("");
    apiFetch("/api/classes/me")
      .then((d) => setTurmas(d.turmas || []))
      .catch((e) => {
        setTurmas([]);
        setError(e?.message || "Erro ao carregar turmas");
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function loadOverviews() {
      const entries = {};
      await Promise.all(
        (turmas || []).map(async (t) => {
          try {
            const o = await apiFetch(`/api/classes/${t.id}/overview`);
            entries[t.id] = o;
          } catch {
            entries[t.id] = { error: true };
          }
        })
      );
      if (!cancelled) setOverview(entries);
    }
    if (turmas.length > 0) loadOverviews();
    return () => {
      cancelled = true;
    };
  }, [turmas]);

  function handleLogout() {
    clearAuth();
    navigate("/login");
  }

  const cards = useMemo(() => {
    return (turmas || []).map((t) => {
      const o = overview[t.id];
      const turmaAno = t.ano ?? o?.turma?.ano;
      const studentCount = o?.studentCount;
      const totalAtividades = o?.totalAtividades;
      const totalEntregas = o?.totalEntregas;
      const discCount = Array.isArray(o?.disciplinas) ? o.disciplinas.length : null;
      return { t, o, turmaAno, studentCount, totalAtividades, totalEntregas, discCount };
    });
  }, [turmas, overview]);

  return (
    <TeacherShell title="Turmas" subtitle="Visão geral das turmas vinculadas" searchPlaceholder="Pesquisar turmas…">
      <style>{CSS}</style>
          <section className="hero">
            <h2>Turmas</h2>
            <p>Visão geral: alunos, disciplinas, atividades e entregas recentes.</p>
          </section>

          <h3 className="section-title">Minhas turmas</h3>

          {loading && <div className="card">Carregando...</div>}
          {!loading && error && <div className="card" style={{ color: "#b91c1c", fontWeight: 700 }}>{error}</div>}

          {!loading && !error && turmas.length === 0 && (
            <div className="card">
              <div style={{ fontWeight: 800, marginBottom: 6 }}>Nenhuma turma vinculada</div>
              <div className="muted">
                Para aparecer aqui, o gestor/admin precisa vincular você às turmas (tabela `user_turmas`).
              </div>
            </div>
          )}

          {!loading && !error && turmas.length > 0 && (
            <div style={{ display: "grid", gap: 12 }}>
              {cards.map(({ t, o, turmaAno, studentCount, totalAtividades, totalEntregas, discCount }) => (
                <div key={t.id} className="card">
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "flex-start" }}>
                    <div>
                      <div style={{ fontWeight: 900, fontSize: 16 }}>{t.nome}{turmaAno ? ` • ${turmaAno}º ano` : ""}</div>
                      <div className="muted" style={{ marginTop: 4 }}>
                        {typeof studentCount === "number" ? `${studentCount} aluno(s)` : "Carregando alunos..."} •{" "}
                        {typeof discCount === "number" ? `${discCount} disciplina(s)` : "Carregando disciplinas..."} •{" "}
                        {typeof totalAtividades === "number" ? `${totalAtividades} atividade(s)` : "Carregando atividades..."}
                      </div>
                      <div className="muted" style={{ marginTop: 6 }}>
                        {typeof totalEntregas === "number" ? `Entregas registradas: ${totalEntregas}` : ""}
                      </div>
                    </div>
                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap", justifyContent: "flex-end" }}>
                      <Link className="btn-secondary" to="/prof/atividades"><ClipboardList size={16} /> Atividades</Link>
                      <Link className="btn-secondary" to="/prof/conteudos"><BookOpenText size={16} /> Conteúdos</Link>
                      <Link className="btn-secondary" to="/cartoes"><Users size={16} /> Cartões</Link>
                    </div>
                  </div>

                  {o?.recentSubmissions?.length > 0 && (
                    <div style={{ marginTop: 12 }}>
                      <div style={{ fontWeight: 800, marginBottom: 8 }}>Entregas recentes</div>
                      <div style={{ display: "grid", gap: 8 }}>
                        {o.recentSubmissions.slice(0, 4).map((s) => (
                          <div key={`${s.atividadeId}-${s.alunoId}-${s.entregueEm}`} style={{ border: "1px solid var(--border)", borderRadius: 10, padding: 10 }}>
                            <div style={{ fontWeight: 800 }}>{s.alunoNome} • {s.disciplina}</div>
                            <div className="muted" style={{ fontSize: 12, marginTop: 4 }}>
                              {s.titulo} • {s.status} • {s.entregueEm ? new Date(s.entregueEm).toLocaleString() : "-"}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {o?.error && <div className="muted" style={{ marginTop: 10 }}>Não foi possível carregar o overview desta turma.</div>}
                </div>
              ))}
            </div>
          )}
    </TeacherShell>
  );
}

