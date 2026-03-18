import React, { useMemo, useState } from "react";
import { apiFetch } from "./lib/api";
import { clearAuth, getStoredUser } from "./lib/auth";
import { Search, Bot, Send } from "lucide-react";
import StudentShell from "./components/StudentShell";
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
.topbar{height:64px;display:flex;align-items:center;justify-content:space-between;padding:0 16px;border-bottom:1px solid var(--border);background:#fff}
.search-wrap{position:relative;width:100%;max-width:520px}
.search{width:100%;padding:10px 38px 10px 40px;border:1px solid var(--border);border-radius:12px;background:#fff}
.search:focus{outline:none;border-color:var(--primary);box-shadow:0 0 0 4px rgba(37,99,235,.15)}
.search-icon{position:absolute;left:12px;top:50%;transform:translateY(-50%);pointer-events:none;color:#94a3b8}
.kbd{position:absolute;right:10px;top:50%;transform:translateY(-50%);font-size:12px;color:#94a3b8;border:1px solid var(--border);padding:2px 6px;border-radius:6px;background:#f8fafc}
.logout-btn{margin-left:16px;padding:8px 14px;background:#ef4444;color:#fff;border:none;border-radius:10px;cursor:pointer;font-weight:600}
.logout-btn:hover{background:#dc2626}
.content{padding:24px}
.hero{position:relative;overflow:hidden;border-radius:16px;background:linear-gradient(135deg,#6366f1,#8b5cf6,#d946ef);color:#fff;padding:24px;box-shadow:0 10px 30px rgba(99,102,241,.25);margin-bottom:16px}
.chat{background:#fff;border:1px solid var(--border);border-radius:16px;overflow:hidden}
.chatHeader{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 14px;border-bottom:1px solid var(--border);background:#f8fafc}
.chatHeaderTitle{display:flex;align-items:center;gap:10px;font-weight:900}
.chatBody{padding:14px;display:grid;gap:10px;max-height:60vh;overflow:auto}
.msg{padding:12px;border:1px solid var(--border);border-radius:14px;background:#fff}
.msg.user{border-color:#22d3ee66;background:#ecfeff}
.msg.assistant{border-color:#a78bfa66;background:#f5f3ff}
.meta{font-size:12px;color:var(--muted);margin-bottom:6px}
.text{white-space:pre-wrap;line-height:1.6}
.composer{display:flex;gap:10px;padding:12px;border-top:1px solid var(--border);background:#f8fafc}
.input{flex:1;min-width:0;border:1px solid var(--border);background:#fff;color:var(--text);border-radius:12px;padding:12px 12px;font-size:14px;outline:none}
.input:focus{border-color:var(--primary);box-shadow:0 0 0 4px rgba(37,99,235,.15)}
.btn-primary{background:#22d3ee;color:#0b0b0b;border:1px solid #22d3ee;padding:10px 14px;border-radius:12px;cursor:pointer;font-weight:800;display:inline-flex;align-items:center;gap:8px}
.btn-primary:disabled{opacity:.6;cursor:not-allowed}
.hint{color:var(--muted);font-size:13px}
@media (max-width:768px){
  .dashboard{flex-direction:column}
  .sidebar{width:100%;height:auto;position:static;border-right:none;border-bottom:1px solid var(--border)}
  .nav{flex-direction:row;flex-wrap:wrap;gap:8px}
  .nav a{padding:8px 12px;font-size:14px}
  .topbar{flex-direction:column;gap:12px;height:auto;padding:12px}
  .search-wrap{max-width:100%}
  .content{padding:16px}
  .chatBody{max-height:55vh}
  .composer{flex-direction:column}
  .btn-primary{width:100%;justify-content:center}
}
`;

export default function AIAgentPage() {
  const user = useMemo(() => getStoredUser(), []);

  const system = useMemo(() => {
    const base =
      "Você é um assistente educacional da plataforma Escola+. Responda em português, com passos claros, sem inventar fatos.";
    if (user?.role === "aluno") return `${base} O aluno é da turma_id ${user.turmaId ?? "?"}. Ajude com dúvidas e exercícios.`;
    if (user?.role === "professor") return `${base} O usuário é professor da disciplina ${user.disciplina ?? "N/A"}. Ajude a criar materiais e atividades.`;
    return base;
  }, [user]);

  const [messages, setMessages] = useState([
    { role: "system", content: system },
    { role: "assistant", content: "Olá! Me diga sua dúvida ou o que você quer criar/estudar hoje." },
  ]);
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function send() {
    const prompt = text.trim();
    if (!prompt || loading) return;
    setError("");
    setText("");
    const next = [...messages, { role: "user", content: prompt }];
    setMessages(next);
    setLoading(true);
    try {
      const data = await apiFetch("/api/ai/chat", { method: "POST", body: JSON.stringify({ messages: next }) });
      setMessages((prev) => [...prev, { role: "assistant", content: data.text || "(sem resposta)" }]);
    } catch (e) {
      setError(e.message || "Erro ao chamar IA");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      {(user?.role === "professor" || user?.role === "admin") ? (
        <TeacherShell title="Agente IA" subtitle="Ajuda para criar conteúdos e atividades" searchPlaceholder="Pergunte algo para a IA…">
          <style>{CSS}</style>
          <section className="hero">
            <h2>Agente IA</h2>
            <p>Se aparecer erro de chave, configure `GROQ_API_KEY` no backend.</p>
          </section>

          <div className="chat">
            <div className="chatHeader">
              <div className="chatHeaderTitle"><Bot size={18}/> Chat</div>
              <div className="hint">{loading ? "Respondendo..." : ""}</div>
            </div>

            <div className="chatBody">
              {messages.filter((m) => m.role !== "system").map((m, idx) => (
                <div key={idx} className={`msg ${m.role}`}>
                  <div className="meta">{m.role === "user" ? "Você" : "IA"}</div>
                  <div className="text">{m.content}</div>
                </div>
              ))}
              {error && <div className="msg assistant"><div className="meta">Erro</div><div className="text">{error}</div></div>}
            </div>

            <div className="composer">
              <input
                className="input"
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Escreva sua mensagem..."
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    send();
                  }
                }}
                disabled={loading}
              />
              <button className="btn-primary" onClick={send} disabled={loading || !text.trim()}>
                <Send size={18} /> Enviar
              </button>
            </div>
          </div>
        </TeacherShell>
      ) : (
        <StudentShell title="Agente IA" subtitle="Tire dúvidas e estude" searchPlaceholder="Pergunte algo para a IA…">
          <style>{CSS}</style>
          <section className="hero">
            <h2>Agente IA</h2>
            <p>Se aparecer erro de chave, configure `GROQ_API_KEY` no backend.</p>
          </section>

          <div className="chat">
            <div className="chatHeader">
              <div className="chatHeaderTitle"><Bot size={18}/> Chat</div>
              <div className="hint">{loading ? "Respondendo..." : ""}</div>
            </div>

            <div className="chatBody">
              {messages.filter((m) => m.role !== "system").map((m, idx) => (
                <div key={idx} className={`msg ${m.role}`}>
                  <div className="meta">{m.role === "user" ? "Você" : "IA"}</div>
                  <div className="text">{m.content}</div>
                </div>
              ))}
              {error && <div className="msg assistant"><div className="meta">Erro</div><div className="text">{error}</div></div>}
            </div>

            <div className="composer">
              <input
                className="input"
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Escreva sua mensagem..."
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    send();
                  }
                }}
                disabled={loading}
              />
              <button className="btn-primary" onClick={send} disabled={loading || !text.trim()}>
                <Send size={18} /> Enviar
              </button>
            </div>
          </div>
        </StudentShell>
      )}
    </>
  );
}

