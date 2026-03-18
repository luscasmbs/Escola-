import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import StudentShell from "../components/StudentShell";
import { apiFetch } from "../lib/api";
import { getStoredUser } from "../lib/auth";
import { BookOpenText, ClipboardList, Bell, Download, Clock, CheckCircle, AlertCircle } from "lucide-react";

const CSS = `
.sub-hero{border-radius:16px;background:linear-gradient(135deg,#6366f1,#8b5cf6,#d946ef);color:#fff;padding:18px;border:1px solid var(--border)}
.sub-title{margin:0;font-size:20px;font-weight:900}
.sub-meta{margin:6px 0 0;opacity:.9}
.sub-tabs{display:flex;gap:10px;flex-wrap:wrap;margin-top:14px}
.sub-tab{display:inline-flex;align-items:center;gap:8px;padding:10px 12px;border-radius:12px;border:1px solid var(--border);background:var(--card);text-decoration:none;color:var(--text);font-weight:800}
.sub-tab.active{background:#dbeafe;border-color:#bfdbfe}
.sub-section{margin-top:14px}
.card{border:1px solid var(--border);background:var(--card);border-radius:14px;padding:14px;margin-bottom:10px}
.row{display:flex;align-items:flex-start;justify-content:space-between;gap:12px}
.muted{color:var(--muted)}
.btn{display:inline-flex;align-items:center;gap:8px;padding:10px 12px;border-radius:12px;border:1px solid var(--border);background:#fff;text-decoration:none;color:var(--text);font-weight:800}
.btnPrimary{background:#22d3ee;border-color:#22d3ee}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:12px}
`;

function getStatusIcon(status) {
  if (status === "pendente") return <Clock size={16} />;
  if (status === "entregue") return <CheckCircle size={16} />;
  if (status === "avaliado") return <AlertCircle size={16} />;
  return <Clock size={16} />;
}

export default function StudentSubjectPage() {
  const { disciplinaId, tab } = useParams();
  const user = useMemo(() => getStoredUser(), []);
  const subjectName = useMemo(() => decodeURIComponent(disciplinaId || ""), [disciplinaId]);
  const activeTab = tab || "conteudo"; // conteudo|atividades|avisos

  const [materiais, setMateriais] = useState([]);
  const [atividades, setAtividades] = useState([]);
  const [avisos, setAvisos] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      try {
        const year = user?.turmaAno;
        const [lib, acts] = await Promise.all([
          apiFetch(`/api/library?year=${encodeURIComponent(year || "")}&subject=${encodeURIComponent(subjectName)}`),
          apiFetch(`/api/activities/by-student/${encodeURIComponent(user?.userId ?? user?.id ?? "")}`),
        ]);
        if (cancelled) return;
        setMateriais(lib?.materiais || []);
        const list = Array.isArray(acts) ? acts : [];
        setAtividades(list.filter((a) => String(a.disciplina || "").toLowerCase() === subjectName.toLowerCase()));
        const n = await apiFetch(`/api/notices?year=${encodeURIComponent(year || "")}&subject=${encodeURIComponent(subjectName)}`);
        if (cancelled) return;
        setAvisos(n?.avisos || []);
      } catch {
        if (cancelled) return;
        setMateriais([]);
        setAtividades([]);
        setAvisos([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    if (subjectName && (user?.userId || user?.id)) load();
    return () => {
      cancelled = true;
    };
  }, [subjectName, user?.turmaAno, user?.userId, user?.id]);

  return (
    <StudentShell title={subjectName} subtitle={`1º ano • ${subjectName}`} searchPlaceholder={`Pesquisar em ${subjectName}…`}>
      <style>{CSS}</style>
      <div className="sub-hero">
        <h2 className="sub-title">{subjectName}</h2>
        <div className="sub-meta">
          Navegue por Conteúdo, Atividades e Avisos desta disciplina.
        </div>
        <div className="sub-tabs">
          <Link className={`sub-tab ${activeTab === "conteudo" ? "active" : ""}`} to={`/aluno/materias/${encodeURIComponent(subjectName)}`}>
            <BookOpenText size={16} /> Conteúdo
          </Link>
          <Link className={`sub-tab ${activeTab === "atividades" ? "active" : ""}`} to={`/aluno/materias/${encodeURIComponent(subjectName)}/atividades`}>
            <ClipboardList size={16} /> Atividades
          </Link>
          <Link className={`sub-tab ${activeTab === "avisos" ? "active" : ""}`} to={`/aluno/materias/${encodeURIComponent(subjectName)}/avisos`}>
            <Bell size={16} /> Avisos
          </Link>
        </div>
      </div>

      {loading && <div className="card" style={{ marginTop: 14 }}>Carregando...</div>}

      {!loading && activeTab === "conteudo" && (
        <div className="sub-section">
          {materiais.length === 0 ? (
            <div className="card">
              <div style={{ fontWeight: 900 }}>Nenhum material ainda</div>
              <div className="muted">Quando professores publicarem livros/resumos para o 1º ano em {subjectName}, aparecerá aqui.</div>
            </div>
          ) : (
            <div className="grid">
              {materiais.map((m) => (
                <div key={m.id} className="card">
                  <div className="row">
                    <div>
                      <div style={{ fontWeight: 900 }}>{m.titulo}</div>
                      <div className="muted" style={{ marginTop: 4 }}>{m.descricao || ""}</div>
                      <div className="muted" style={{ marginTop: 8, fontSize: 12 }}>
                        {m.tipo} {m.professor_nome ? `• ${m.professor_nome}` : ""}
                      </div>
                    </div>
                  </div>
                  <div style={{ marginTop: 12, display: "flex", gap: 10 }}>
                    <Link className="btn btnPrimary" to={`/library/${m.id}`}>
                      <Download size={16} /> Abrir
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {!loading && activeTab === "atividades" && (
        <div className="sub-section">
          {atividades.length === 0 ? (
            <div className="card">
              <div style={{ fontWeight: 900 }}>Nenhuma atividade de {subjectName}</div>
              <div className="muted">Quando o professor enviar atividades dessa disciplina, elas aparecerão aqui.</div>
            </div>
          ) : (
            atividades
              .filter((a) => a.tipo !== "aviso")
              .map((a) => (
                <div key={a.id} className="card">
                  <div className="row">
                    <div>
                      <div style={{ fontWeight: 900 }}>{a.titulo}</div>
                      {a.descricao && <div className="muted" style={{ marginTop: 6 }}>{a.descricao}</div>}
                      <div className="muted" style={{ marginTop: 8, fontSize: 12 }}>
                        Status: {a.status} {a.dataEntrega ? `• Entrega: ${new Date(a.dataEntrega).toLocaleString()}` : ""}
                        {a.nota != null ? ` • Nota: ${a.nota}` : ""}
                      </div>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      {getStatusIcon(a.status)}
                    </div>
                  </div>
                  <div style={{ marginTop: 12, display: "flex", gap: 10 }}>
                    <Link className="btn btnPrimary" to={`/atividade/${a.id}`}>Abrir</Link>
                  </div>
                </div>
              ))
          )}
        </div>
      )}

      {!loading && activeTab === "avisos" && (
        <div className="sub-section">
          {avisos.length === 0 ? (
            <div className="card">
              <div style={{ fontWeight: 900 }}>Nenhum aviso</div>
              <div className="muted">Quando houver comunicados do professor para {subjectName}, eles aparecerão aqui.</div>
            </div>
          ) : (
            avisos.map((n) => (
              <div key={n.id} className="card">
                <div style={{ fontWeight: 900 }}>{n.titulo}</div>
                <div className="muted" style={{ marginTop: 6, whiteSpace: "pre-wrap", lineHeight: 1.6 }}>{n.conteudo}</div>
                <div className="muted" style={{ marginTop: 10, fontSize: 12 }}>
                  {n.professor_nome ? `${n.professor_nome} • ` : ""}{new Date(n.created_at).toLocaleString()}
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </StudentShell>
  );
}

