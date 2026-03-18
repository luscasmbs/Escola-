import React, { useMemo, useState, useEffect } from "react";
import {
  PieChart, Pie, Cell, Legend,
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer
} from "recharts";
import { CheckCircle, Clock, AlertCircle } from "lucide-react";
import { apiFetch } from "./lib/api";
import { getStoredUser } from "./lib/auth";
import DesktopLayout from "./components/DesktopLayout";
import MobileLayout from "./components/MobileLayout";
import { useMediaQuery } from "./lib/useMediaQuery";

/* ====== CORES ====== */
const COLORS = {
  biologia:  "#54c257",
  fisica:    "#1E88E5",
  matematica:"#fa3939",
  quimica:   "#336615",
  literatura:"#b43fde",
  linguas:   "#d41ea6",   // línguas-estrangeiras
  portugues: "#8504fd",
  artes:     "#EC407A",
  filosofia: "#455A64",
  sociologia:"#009688",
  geografia: "#ffdd00",
  historia:  "#7f5244",
  ed_fisica: "#ce9a2a",
};

/* ====== CSS ====== */
const CSS = `
:root{ --bg:#f8fafc; --text:#0f172a; --muted:#64748b; --card:#fff; --border:#e2e8f0; }
*{box-sizing:border-box} body{margin:0}
.caixa{background:#fff;border:1px solid #e2e8f0;border-radius:14px;padding:16px;box-shadow:0 4px 12px rgba(15,23,42,.05)}
.titulo{font-size:32px;font-weight:900;letter-spacing:.4px;margin:4px 0 16px}
.grid{display:grid;grid-template-columns:1fr;gap:16px}
@media(min-width:900px){ .grid-2{grid-template-columns:1fr 1fr} .grid-3{grid-template-columns:1fr 1fr 1fr} }
.subtitulo{font-weight:800;margin-bottom:10px;font-size:18px}
.kpi{display:flex;align-items:center;justify-content:center;height:120px;border-radius:12px;background:#f8fafc;border:1px solid #e2e8f0}
.kpi strong{font-size:44px}
.status{display:flex;align-items:center;gap:10px;height:120px;border:1px solid #e2e8f0;border-radius:12px;padding:14px}
.barra-wrap{height:120px;border:1px solid #e2e8f0;border-radius:12px;padding:14px;display:flex;flex-direction:column;justify-content:center}
.barra{width:100%;height:12px;border-radius:999px;background:#e5e7eb;overflow:hidden}
.barra>span{display:block;height:100%;border-radius:999px;background:#60a5fa}
.linha{border:1px solid #e2e8f0;border-radius:12px;padding:14px}
.legenda{color:#64748b;font-size:14px}
`;

export default function DesempenhoPage() {
  const isMobile = useMediaQuery("(max-width: 768px)");
  const [user, setUser] = useState(null);
  const [atividades, setAtividades] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const u = getStoredUser();
    setUser(u || null);
    const id = u?.userId ?? u?.id;
    if (!id) return setLoading(false);
    apiFetch(`/api/activities/by-student/${id}`)
      .then((d) => setAtividades(Array.isArray(d) ? d : []))
      .catch(() => setAtividades([]))
      .finally(() => setLoading(false));
  }, []);

  const legendFormatter = useMemo(() => (value) => value, []);

  // Calcular estatísticas reais das atividades
  const estatisticas = useMemo(() => {
    if (!atividades.length) return null;
    
    const porDisciplina = {};
    const porTipo = { aviso: 0, multipla: 0, texto: 0 };
    const porStatus = { pendente: 0, entregue: 0, avaliado: 0 };
    let totalPontos = 0;
    let pontosObtidos = 0;
    
    atividades.forEach(atividade => {
      // Por disciplina
      if (!porDisciplina[atividade.disciplina]) {
        porDisciplina[atividade.disciplina] = { total: 0, entregues: 0, avaliadas: 0, pontos: 0, notas: [] };
      }
      porDisciplina[atividade.disciplina].total++;
      
      // Por tipo
      porTipo[atividade.tipo] = (porTipo[atividade.tipo] || 0) + 1;
      
      // Por status
      porStatus[atividade.status] = (porStatus[atividade.status] || 0) + 1;
      
      // Pontos
      if (atividade.pontos) {
        totalPontos += atividade.pontos;
        if (atividade.nota) {
          pontosObtidos += atividade.nota;
        }
      }
      
      // Detalhes por disciplina
      if (atividade.status === 'entregue' || atividade.status === 'avaliado') {
        porDisciplina[atividade.disciplina].entregues++;
      }
      if (atividade.status === 'avaliado' && atividade.nota) {
        porDisciplina[atividade.disciplina].avaliadas++;
        porDisciplina[atividade.disciplina].notas.push(atividade.nota);
        porDisciplina[atividade.disciplina].pontos += atividade.nota;
      }
    });
    
    return {
      porDisciplina,
      porTipo,
      porStatus,
      totalPontos,
      pontosObtidos,
      mediaGeral: pontosObtidos > 0 ? (pontosObtidos / totalPontos) * 10 : 0
    };
  }, [atividades]);

  if (loading) {
    const inner = (
      <>
        <style>{CSS}</style>
        <div className="titulo">Carregando...</div>
      </>
    );
    return isMobile ? (
      <MobileLayout user={user} title="Desempenho" subtitle={user?.nome ? `Olá, ${user.nome}` : ""}>
        {inner}
      </MobileLayout>
    ) : (
      <DesktopLayout user={user} role={user?.role} searchPlaceholder="Pesquisar…">
        {inner}
      </DesktopLayout>
    );
  }

  const title = user?.role === "gestor" || user?.role === "admin"
    ? `Dashboard - ${user?.nome || "Gestor"}`
    : `Desempenho - ${user?.nome || "Aluno"}`;

  const content = (
    <>
      <style>{CSS}</style>
      <div className="titulo">{title}</div>

          {!estatisticas ? (
            <div className="caixa">
              <div className="subtitulo">Nenhuma atividade encontrada</div>
              <p>Você ainda não possui atividades atribuídas.</p>
            </div>
          ) : (
            <>
              {/* Resumo Geral */}
              <div className="grid grid-3" style={{ marginBottom: 16 }}>
                <div className="kpi">
                  <div style={{ textAlign: "center" }}>
                    <div className="legenda">Total de Atividades</div>
                    <strong>{atividades.length}</strong>
                  </div>
                </div>
                <div className="kpi">
                  <div style={{ textAlign: "center" }}>
                    <div className="legenda">Entregues</div>
                    <strong>{estatisticas.porStatus.entregue + estatisticas.porStatus.avaliado}</strong>
                  </div>
                </div>
                <div className="kpi">
                  <div style={{ textAlign: "center" }}>
                    <div className="legenda">Média Geral</div>
                    <strong>{estatisticas.mediaGeral.toFixed(1)}</strong>
                  </div>
                </div>
              </div>

              {/* Gráficos */}
              <div className="grid grid-2">
                <div className="caixa">
                  <div className="subtitulo">Atividades por Status</div>
                  <div style={{ height: 300 }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie 
                          data={[
                            { name: "Pendentes", value: estatisticas.porStatus.pendente, color: "#f59e0b" },
                            { name: "Entregues", value: estatisticas.porStatus.entregue, color: "#10b981" },
                            { name: "Avaliadas", value: estatisticas.porStatus.avaliado, color: "#3b82f6" }
                          ]} 
                          dataKey="value" 
                          nameKey="name" 
                          cx="40%" 
                          cy="50%" 
                          innerRadius={50} 
                          outerRadius={90} 
                          paddingAngle={1}
                        >
                          {[
                            { name: "Pendentes", value: estatisticas.porStatus.pendente, color: "#f59e0b" },
                            { name: "Entregues", value: estatisticas.porStatus.entregue, color: "#10b981" },
                            { name: "Avaliadas", value: estatisticas.porStatus.avaliado, color: "#3b82f6" }
                          ].map((entry) => (
                            <Cell key={entry.name} fill={entry.color} />
                          ))}
                        </Pie>
                        <Legend layout="vertical" align="right" verticalAlign="middle" iconType="circle" formatter={legendFormatter} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="caixa">
                  <div className="subtitulo">Atividades por Tipo</div>
                  <div style={{ height: 300 }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={[
                        { tipo: "Avisos", quantidade: estatisticas.porTipo.aviso },
                        { tipo: "Múltipla", quantidade: estatisticas.porTipo.multipla },
                        { tipo: "Texto", quantidade: estatisticas.porTipo.texto }
                      ]} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                        <XAxis dataKey="tipo" />
                        <YAxis />
                        <Tooltip />
                        <Bar dataKey="quantidade" radius={[6, 6, 0, 0]} fill="#22d3ee" />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              {/* Detalhes por Disciplina */}
              <div className="caixa" style={{ marginTop: 16 }}>
                <div className="subtitulo">Detalhes por Disciplina</div>
                <div style={{ display: "grid", gap: 12 }}>
                  {Object.entries(estatisticas.porDisciplina).map(([disciplina, dados]) => (
                    <div key={disciplina} className="linha">
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <div>
                          <div style={{ fontWeight: 800, marginBottom: 4 }}>{disciplina}</div>
                          <div className="legenda">
                            {dados.total} atividades • {dados.entregues} entregues • {dados.avaliadas} avaliadas
                          </div>
                        </div>
                        <div style={{ textAlign: "right" }}>
                          {dados.notas.length > 0 && (
                            <div style={{ fontWeight: 800 }}>
                              Média: {(dados.pontos / dados.notas.length).toFixed(1)}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Lista de Atividades Recentes */}
              <div className="caixa" style={{ marginTop: 16 }}>
                <div className="subtitulo">Atividades Recentes</div>
                <div style={{ display: "grid", gap: 8 }}>
                  {atividades.slice(0, 5).map(atividade => (
                    <div key={atividade.id} style={{ 
                      display: "flex", 
                      justifyContent: "space-between", 
                      alignItems: "center",
                      padding: "8px 12px",
                      border: "1px solid #e2e8f0",
                      borderRadius: 8
                    }}>
                      <div>
                        <div style={{ fontWeight: 600 }}>{atividade.titulo}</div>
                        <div className="legenda">
                          {atividade.disciplina} • {atividade.tipo === 'aviso' ? 'Aviso' : atividade.tipo === 'multipla' ? 'Múltipla Escolha' : 'Texto'}
                        </div>
                      </div>
                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        {atividade.status === 'pendente' && <Clock size={16} color="#f59e0b" />}
                        {atividade.status === 'entregue' && <CheckCircle size={16} color="#10b981" />}
                        {atividade.status === 'avaliado' && <AlertCircle size={16} color="#3b82f6" />}
                        <span style={{ 
                          fontSize: 12, 
                          fontWeight: 600,
                          color: atividade.status === 'pendente' ? '#f59e0b' : 
                                 atividade.status === 'entregue' ? '#10b981' : '#3b82f6'
                        }}>
                          {atividade.status}
                        </span>
                        {atividade.nota && (
                          <span style={{ fontWeight: 800 }}>{atividade.nota}</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
    </>
  );

  if (isMobile) {
    return (
      <MobileLayout user={user} title="Desempenho" subtitle={user?.nome ? `Olá, ${user.nome}` : ""}>
        {content}
      </MobileLayout>
    );
  }

  return (
    <DesktopLayout user={user} role={user?.role} searchPlaceholder="Pesquisar…">
      {content}
    </DesktopLayout>
  );
}
