import React, { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { apiFetch } from "./lib/api";
import { clearAuth } from "./lib/auth";
import { ArrowLeft, LogOut } from "lucide-react";

const CSS = `
:root{ --bg:#f8fafc; --text:#0f172a; --muted:#64748b; --card:#fff; --border:#e2e8f0; --primary:#2563eb; }
*{box-sizing:border-box} body{margin:0}
.page{min-height:100vh;background:var(--bg);color:var(--text);font-family:ui-sans-serif,system-ui,-apple-system,Segoe UI,Roboto}
.container{max-width:900px;margin:0 auto;padding:16px}
.top{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:12px}
.btn{display:inline-flex;align-items:center;gap:8px;border:1px solid var(--border);background:#fff;color:#111827;padding:10px 12px;border-radius:12px;cursor:pointer;font-weight:700;text-decoration:none}
.card{background:var(--card);border:1px solid var(--border);border-radius:16px;padding:16px}
.title{margin:0;font-size:22px;font-weight:900}
.muted{color:var(--muted);font-size:13px}
.content{margin-top:12px;line-height:1.7;white-space:pre-wrap}
`;

export default function LibraryItemPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [item, setItem] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    apiFetch(`/api/library/${id}`)
      .then(setItem)
      .catch((e) => setError(e.message || "Erro ao carregar material"))
      .finally(() => setLoading(false));
  }, [id]);

  return (
    <div className="page">
      <style>{CSS}</style>
      <div className="container">
        <div className="top">
          <Link className="btn" to="/aluno/biblioteca"><ArrowLeft size={18} /> Voltar</Link>
          <button className="btn" onClick={() => { clearAuth(); navigate("/login"); }}>
            <LogOut size={18} /> Sair
          </button>
        </div>

        <div className="card">
          {loading ? (
            <div className="muted">Carregando...</div>
          ) : error ? (
            <div style={{ color: "#b91c1c" }}>{error}</div>
          ) : (
            <>
              <h1 className="title">{item?.titulo}</h1>
              <div className="muted">
                {item?.disciplina} • {item?.tipo} {item?.professor_nome ? `• ${item.professor_nome}` : ""}
              </div>
              <div className="content">{item?.conteudo || "Sem conteúdo."}</div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

