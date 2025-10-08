import React, { useEffect, useMemo, useState } from "react";
import { Link, useParams, useLocation } from "react-router-dom";

export default function SubjectTopicsPages() {
  const { id } = useParams();
  const loc = useLocation();
  const [capitulos, setCapitulos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const nome = useMemo(() => loc.state?.nome || id, [loc.state?.nome, id]);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    setError("");
    fetch(`http://localhost:3000/api/chapters/${id}`, { cache: "no-store" })
      .then(r => {
        if (!r.ok) throw new Error("Falha ao carregar capítulos");
        return r.json();
      })
      .then(setCapitulos)
      .catch(() => setError("Não foi possível carregar os conteúdos agora."))
      .finally(() => setLoading(false));
  }, [id]);

  return (
    <main style={{ padding: 24 }}>
      <header>
        <h1>{nome} — Conteúdos</h1>
        <nav style={{ display: "flex", gap: 8, marginTop: 8 }}>
          <Link to={`/aluno/disciplinas/${id}`} style={tab(true)}>Conteúdos</Link>
          <Link to={`/aluno/disciplinas/${id}/materiais`} style={tab()}>Materiais</Link>
          <Link to={`/aluno/disciplinas/${id}/avaliacoes`} style={tab()}>Avaliações</Link>
          <Link to={`/aluno/disciplinas/${id}/cronograma`} style={tab()}>Cronograma</Link>
        </nav>
      </header>

      {loading ? (
        <section style={{ marginTop: 24 }}>
          <p>Carregando conteúdos…</p>
        </section>
      ) : error ? (
        <section style={{ marginTop: 24 }}>
          <p>{error}</p>
        </section>
      ) : capitulos.length === 0 ? (
        <section style={{ marginTop: 24 }}>
          <p>Nenhum conteúdo por aqui ainda.</p>
          <small>Sugestão: volte depois ou revise outra disciplina.</small>
        </section>
      ) : (
        <ul style={{ marginTop: 16, listStyle: "none", padding: 0 }}>
          {capitulos.map((c) => (
            <li key={c.id}
                style={{ display: "flex", justifyContent: "space-between", padding: 12,
                         border: "1px solid #e5e7eb", borderRadius: 10, marginBottom: 10 }}>
              <div>
                <strong>{c.titulo}</strong>
                {c.conteudo && (
                  <div style={{ fontSize: 12, color: "#6b7280", marginTop: 4 }}>
                    {c.conteudo}
                  </div>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}

const tab = (active=false) => ({
  padding: "8px 12px",
  borderRadius: 8,
  textDecoration: "none",
  background: active ? "#111827" : "#f3f4f6",
  color: active ? "white" : "#111827",
});
