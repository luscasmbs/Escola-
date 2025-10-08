import React, { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";

export default function ChapterViewer() {
  const { id } = useParams();
  const [capitulo, setCapitulo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    setLoading(true);
    setError("");
    fetch(`http://localhost:3000/api/chapters/id/${id}`, { cache: "no-store" })
      .then(r => { if (!r.ok) throw new Error(); return r.json(); })
      .then(setCapitulo)
      .catch(() => setError("Não foi possível carregar o capítulo."))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div style={{ padding: 24 }}>
        <p>Carregando capítulo…</p>
      </div>
    );
  }

  if (error || !capitulo) {
    return (
      <div style={{ padding: 24 }}>
        <h2>Capítulo não encontrado</h2>
        <p>{error || "O conteúdo solicitado não foi encontrado."}</p>
        <Link to="/portugues">Voltar</Link>
      </div>
    );
  }

  return (
    <div style={{ padding: 24, maxWidth: 900, margin: "0 auto" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
        <h1 style={{ margin: 0 }}>{capitulo.titulo}</h1>
        <Link to="/portugues">Voltar</Link>
      </div>
      <div style={{ border: "1px solid #e5e7eb", borderRadius: 12, padding: 16, background: "#fff" }}>
        <div style={{ whiteSpace: "pre-wrap", lineHeight: 1.6 }}>
          {capitulo.conteudo}
        </div>
      </div>
    </div>
  );
}


