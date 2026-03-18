import React, { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { apiFetch } from "./lib/api";
import { clearAuth, getStoredUser } from "./lib/auth";
import { ArrowLeft, Save, Trash2 } from "lucide-react";

const CSS = `
:root{ --bg:#f8fafc; --text:#0f172a; --muted:#64748b; --card:#fff; --border:#e2e8f0; --primary:#2563eb; --danger:#ef4444; }
*{box-sizing:border-box} body{margin:0}
.page{min-height:100vh;background:var(--bg);color:var(--text);font-family:ui-sans-serif,system-ui,-apple-system,Segoe UI,Roboto}
.container{max-width:900px;margin:0 auto;padding:16px}
.card{background:var(--card);border:1px solid var(--border);border-radius:16px;padding:16px}
.row{display:flex;gap:12px;flex-wrap:wrap;align-items:center}
.input,.select,.textarea{width:100%;border:1px solid var(--border);border-radius:12px;padding:10px 12px;font-size:14px;background:#fff}
.textarea{min-height:100px;resize:vertical}
.grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
.btn{display:inline-flex;align-items:center;gap:8px;border:1px solid var(--border);background:#fff;color:#111827;padding:10px 12px;border-radius:12px;cursor:pointer;font-weight:700;text-decoration:none}
.btn.primary{background:var(--primary);border-color:var(--primary);color:#fff}
.btn.danger{background:var(--danger);border-color:var(--danger);color:#fff}
.muted{color:var(--muted);font-size:13px}
@media(max-width:768px){.grid{grid-template-columns:1fr}}
`;

export default function EditActivity() {
  const { id } = useParams();
  const navigate = useNavigate();
  const user = getStoredUser();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [titulo, setTitulo] = useState("");
  const [descricao, setDescricao] = useState("");
  const [pontos, setPontos] = useState("");
  const [dataEntrega, setDataEntrega] = useState("");
  const [tipo, setTipo] = useState("aviso");
  const [questoes, setQuestoes] = useState([]);

  useEffect(() => {
    if (!user || (user.role !== "professor" && user.role !== "admin")) navigate("/login");
  }, [navigate]);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    apiFetch(`/api/activities/${id}`)
      .then((a) => {
        setTitulo(a.titulo || "");
        setDescricao(a.descricao || "");
        setPontos(a.pontos ?? "");
        setDataEntrega(a.dataEntrega ? toLocalInputValue(a.dataEntrega) : "");
        setTipo(a.tipo || "aviso");
        try {
          setQuestoes(JSON.parse(a.questoes || "[]"));
        } catch {
          setQuestoes([]);
        }
      })
      .catch((e) => setError(e.message || "Erro ao carregar atividade"))
      .finally(() => setLoading(false));
  }, [id]);

  function logout() {
    clearAuth();
    navigate("/login");
  }

  async function onSave() {
    setError("");
    try {
      await apiFetch(`/api/activities/${id}`, {
        method: "PUT",
        body: JSON.stringify({
          titulo: titulo.trim(),
          descricao: descricao.trim() || null,
          pontos: pontos === "" ? null : Number(pontos),
          dataEntrega: dataEntrega || null,
          tipo,
          questoes,
        }),
      });
      alert("Atividade atualizada!");
      navigate("/prof/atividades");
    } catch (e) {
      setError(e.message || "Falha ao salvar");
    }
  }

  return (
    <div className="page">
      <style>{CSS}</style>
      <div className="container">
        <div className="row" style={{ justifyContent: "space-between", marginBottom: 12 }}>
          <Link className="btn" to="/prof/atividades"><ArrowLeft size={18} /> Voltar</Link>
          <button className="btn danger" onClick={logout}>Sair</button>
        </div>

        <div className="card">
          <div className="row" style={{ justifyContent: "space-between" }}>
            <h2 style={{ margin: 0 }}>Editar atividade</h2>
            <button className="btn primary" onClick={onSave} disabled={loading}><Save size={18} /> Salvar</button>
          </div>
          <div className="muted" style={{ marginTop: 6 }}>id {id}</div>

          {error && <div style={{ marginTop: 12, color: "#b91c1c" }}>{error}</div>}
          {loading ? (
            <div className="muted" style={{ marginTop: 12 }}>Carregando...</div>
          ) : (
            <>
              <div className="grid" style={{ marginTop: 12 }}>
                <div>
                  <div className="muted">Título</div>
                  <input className="input" value={titulo} onChange={(e) => setTitulo(e.target.value)} />
                </div>
                <div>
                  <div className="muted">Tipo</div>
                  <select className="select" value={tipo} onChange={(e) => setTipo(e.target.value)}>
                    <option value="aviso">Aviso</option>
                    <option value="multipla">Quiz (objetivo)</option>
                    <option value="texto">Texto</option>
                  </select>
                </div>
                <div>
                  <div className="muted">Pontos</div>
                  <input className="input" type="number" value={pontos} onChange={(e) => setPontos(e.target.value)} />
                </div>
                <div>
                  <div className="muted">Entrega</div>
                  <input className="input" type="datetime-local" value={dataEntrega} onChange={(e) => setDataEntrega(e.target.value)} />
                </div>
              </div>

              <div style={{ marginTop: 12 }}>
                <div className="muted">Descrição</div>
                <textarea className="textarea" value={descricao} onChange={(e) => setDescricao(e.target.value)} />
              </div>

              {(tipo === "multipla" || tipo === "texto") && (
                <div style={{ marginTop: 12 }}>
                  <div className="row" style={{ justifyContent: "space-between" }}>
                    <div>
                      <div style={{ fontWeight: 800 }}>Questões</div>
                      <div className="muted">Você pode ajustar perguntas e alternativas.</div>
                    </div>
                    <button
                      className="btn"
                      onClick={() =>
                        setQuestoes((q) => [
                          ...q,
                          {
                            id: Date.now(),
                            pergunta: "",
                            tipo: tipo,
                            alternativas: tipo === "multipla" ? ["", "", "", ""] : undefined,
                            respostaCorreta: 0,
                            respostaPadrao: "",
                          },
                        ])
                      }
                      type="button"
                    >
                      + Adicionar
                    </button>
                  </div>

                  <div style={{ display: "grid", gap: 12, marginTop: 10 }}>
                    {questoes.map((q, idx) => (
                      <div key={q.id ?? idx} className="card">
                        <div className="row" style={{ justifyContent: "space-between" }}>
                          <div style={{ fontWeight: 800 }}>Questão {idx + 1}</div>
                          <button
                            className="btn danger"
                            type="button"
                            onClick={() => setQuestoes((prev) => prev.filter((_, i) => i !== idx))}
                          >
                            <Trash2 size={18} />
                          </button>
                        </div>
                        <div style={{ marginTop: 10 }}>
                          <div className="muted">Pergunta</div>
                          <textarea
                            className="textarea"
                            value={q.pergunta || ""}
                            onChange={(e) =>
                              setQuestoes((prev) => prev.map((it, i) => (i === idx ? { ...it, pergunta: e.target.value } : it)))
                            }
                          />
                        </div>
                        {tipo === "multipla" && (
                          <div style={{ marginTop: 10 }}>
                            <div className="muted">Alternativas e correta</div>
                            {(q.alternativas || ["", "", "", ""]).map((alt, aidx) => (
                              <div key={aidx} className="row" style={{ marginTop: 6 }}>
                                <input
                                  type="radio"
                                  name={`q_${idx}`}
                                  checked={Number(q.respostaCorreta) === aidx}
                                  onChange={() => setQuestoes((prev) => prev.map((it, i) => (i === idx ? { ...it, respostaCorreta: aidx } : it)))}
                                />
                                <input
                                  className="input"
                                  value={alt}
                                  onChange={(e) =>
                                    setQuestoes((prev) =>
                                      prev.map((it, i) => {
                                        if (i !== idx) return it;
                                        const alts = [...(it.alternativas || ["", "", "", ""])];
                                        alts[aidx] = e.target.value;
                                        return { ...it, alternativas: alts };
                                      })
                                    )
                                  }
                                  placeholder={`Alternativa ${String.fromCharCode(65 + aidx)}`}
                                />
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function toLocalInputValue(dateLike) {
  const d = new Date(dateLike);
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

