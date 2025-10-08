import React, { useEffect, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import {
  Search,
  Home,
  ClipboardList,
  BookOpenText,
  BarChart3,
  CreditCard,
  Bot,
  FileText,
  Clock,
  CheckCircle,
  AlertCircle,
} from "lucide-react";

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

.page-title{font-size:40px;line-height:1;font-weight:900;margin:0 0 16px}
.section-kicker{font-size:22px;font-weight:900;margin:18px 0 12px}

/* Linha de atividade (igual imagem) */
.activity-row{display:flex;align-items:stretch;border-radius:16px;overflow:hidden;margin:12px 0;box-shadow:0 2px 6px rgba(0,0,0,.05)}
.activity-row .day{width:96px;min-width:96px;display:flex;flex-direction:column;align-items:center;justify-content:center;color:#fff;font-weight:800;gap:4px}
.activity-row .day .abbr{font-size:28px;letter-spacing:1px}
.activity-row .day .date{font-size:12px;font-weight:700}
.activity-row .body{flex:1;display:flex;align-items:center;justify-content:space-between;padding:18px 18px;color:#fff}
.activity-row .title{font-size:18px;font-weight:800;margin:0}
.activity-row .disc{font-size:12px;font-weight:700;opacity:.9}
.pill{background:rgba(255,255,255,.22);border-radius:999px;color:#fff;padding:8px 12px;font-weight:700;font-size:12px}

/* Cores por status */
.bg-pink{background:#f43f87}
.bg-purple{background:#5b3df7}
.bg-green{background:#12a347}
.bg-red{background:#e11d29}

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

export default function Avaliacoes() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [atividades, setAtividades] = useState([]);

  useEffect(() => {
    try {
      const u = JSON.parse(localStorage.getItem("user"));
      setUser(u || null);
      if (u?.id) {
        fetch(`http://localhost:3000/api/activities/by-student/${u.id}`)
          .then(r => r.json())
          .then(setAtividades)
          .catch(() => setAtividades([]));
      }
    } catch {
      setUser(null);
    }
  }, []);

  function handleLogout() {
    localStorage.removeItem("user");
    navigate("/login");
  }

  // Helpers de visual
  function isHoje(dt){ if(!dt) return false; const d=new Date(dt); const n=new Date(); return d.getFullYear()===n.getFullYear() && d.getMonth()===n.getMonth() && d.getDate()===n.getDate(); }
  function inEstaSemana(dt){ if(!dt) return false; const d=new Date(dt); const n=new Date(); const start=new Date(n); start.setDate(n.getDate()-n.getDay()); const end=new Date(start); end.setDate(start.getDate()+6); return d>=start && d<=end && !isHoje(dt); }
  function fmtAbbr(dt){ const d=new Date(dt); return ["DOM","SEG","TER","QUA","QUI","SEX","SAB"][d.getDay()] || ""; }
  function fmtDiaMes(dt){ const d=new Date(dt); const dia=String(d.getDate()).padStart(2,'0'); const mes=["jan","fev","mar","abr","mai","jun","jul","ago","set","out","nov","dez"][d.getMonth()]||""; return `${dia} de ${mes}`; }
  function statusInfo(item){
    const agora = new Date();
    const atrasada = item.status === 'pendente' && item.dataEntrega && new Date(item.dataEntrega) < agora;
    if (item.status === 'entregue' || item.status === 'avaliado') return { label: 'Entregue', color: 'bg-purple' };
    if (atrasada) return { label: 'Não Entregue', color: 'bg-red' };
    return { label: 'Realizar', color: 'bg-green' };
  }
  // Mapeia cores por disciplina (iguais às usadas nos cards de disciplinas)
  const DISC_COLORS = {
    'portugues': '#8504fd',
    'matematica': '#fa3939',
    'biologia': '#54c257',
    'fisica': '#1E88E5',
    'quimica': '#336615',
    'literatura': '#b43fde',
    'linguas estrangeiras': '#d41ea6',
    'artes': '#EC407A',
    'filosofia': '#455A64',
    'sociologia': '#009688',
    'geografia': '#ffdd00',
    'historia': '#7f5244',
    'educacao fisica': '#ce9a2a',
  };
  function normalize(str){
    if (!str) return '';
    return String(str)
      .normalize('NFD').replace(/\p{Diacritic}/gu,'')
      .toLowerCase();
  }
  function rowColor(item){
    const agora = new Date();
    const overdue = item.status === 'pendente' && item.dataEntrega && new Date(item.dataEntrega) < agora;
    if (overdue) return '#e11d29';
    const key = normalize(item.disciplina);
    return DISC_COLORS[key] || '#5b3df7';
  }

  function handleFazerAtividade(atividade) {
    navigate(`/atividade/${atividade.id}`);
  }

  return (
    <div className="dashboard">
      <style>{CSS}</style>

      <aside className="sidebar">
        <div>
          <h1 className="logo">Escola+</h1>
          <nav className="nav">
            <Link to="/Alunodiscip"><Home size={18}/> Início</Link>
            <Link to="/aluno/atividades"><ClipboardList size={18}/> Atividades</Link>
            <Link to="/aluno/biblioteca"><BookOpenText size={18}/> Biblioteca</Link>
            <Link to="/desempenho"><BarChart3 size={18}/> Desempenho</Link>
            <Link to="/cartoes"><CreditCard size={18}/> Cartões</Link>
            <Link to="/aluno/ia"><Bot size={18}/> Agente IA</Link>
          </nav>
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <div className="search-wrap">
            <Search className="search-icon" size={18}/>
            <input
              className="search"
              placeholder="Pesquisar atividades…"
            />
            <span className="kbd">/</span>
          </div>

          <div style={{ display: "flex", alignItems: "center" }}>
            <span style={{ marginRight: 12, fontWeight: 600 }}>
              {user?.nome ? `Olá, ${user.nome}` : "Olá, Aluno"}
            </span>
            <button className="logout-btn" onClick={handleLogout}>Sair</button>
          </div>
        </header>

        <div className="content">
          <h1 className="page-title">Atividades</h1>
          
          {atividades.length === 0 ? (
            <div className="activity-card" style={{ borderRadius: 12, padding: 16, background: '#fff', border: '1px solid var(--border)' }}>
              <h3 style={{ margin: 0, fontSize: 18 }}>Nenhuma atividade encontrada</h3>
              <p style={{ marginTop: 8, color: "#475569" }}>Assim que houver uma atividade, ela aparecerá com prazo e status.</p>
            </div>
          ) : (
            <div>
              {/* HOJE */}
              {atividades.some(a=>isHoje(a.dataEntrega)) && (
                <div>
                  <div className="section-kicker">HOJE</div>
                  {atividades.filter(a=>isHoje(a.dataEntrega)).map(a=>{
                    const s = statusInfo(a); const rowBg = rowColor(a);
                    return (
                      <div key={a.id} className={`activity-row`} onClick={()=>handleFazerAtividade(a)} style={{cursor:'pointer', background: rowBg}}>
                        <div className={`day`} style={{borderRight:'1px solid rgba(255,255,255,.25)', background: rowBg}}>
                          <div className="abbr">{fmtAbbr(a.dataEntrega)}</div>
                          <div className="date">{fmtDiaMes(a.dataEntrega)}</div>
                        </div>
                        <div className="body">
                          <div>
                            <div className="title">{a.titulo || 'ATIVIDADE EM SALA'}</div>
                            <div className="disc">{a.disciplina}</div>
                          </div>
                          <div className="pill">{s.label}</div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* ESTA SEMANA */}
              {atividades.some(a=>inEstaSemana(a.dataEntrega)) && (
                <div>
                  <div className="section-kicker">ESTA SEMANA</div>
                  {atividades.filter(a=>inEstaSemana(a.dataEntrega)).map(a=>{
                    const s = statusInfo(a); const rowBg = rowColor(a);
                    return (
                      <div key={a.id} className={`activity-row`} onClick={()=>handleFazerAtividade(a)} style={{cursor:'pointer', background: rowBg}}>
                        <div className={`day`} style={{borderRight:'1px solid rgba(255,255,255,.25)', background: rowBg}}>
                          <div className="abbr">{fmtAbbr(a.dataEntrega)}</div>
                          <div className="date">{fmtDiaMes(a.dataEntrega)}</div>
                        </div>
                        <div className="body">
                          <div>
                            <div className="title">{a.titulo || 'ATIVIDADE EM SALA'}</div>
                            <div className="disc">{a.disciplina}</div>
                          </div>
                          <div className="pill">{s.label}</div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* OUTRAS */}
              {atividades.filter(a=>!isHoje(a.dataEntrega) && !inEstaSemana(a.dataEntrega)).map(a=>{
                const s = statusInfo(a); const rowBg = rowColor(a);
                return (
                  <div key={a.id} className={`activity-row`} onClick={()=>handleFazerAtividade(a)} style={{cursor:'pointer', background: rowBg}}>
                    <div className={`day`} style={{borderRight:'1px solid rgba(255,255,255,.25)', background: rowBg}}>
                      <div className="abbr">{fmtAbbr(a.dataEntrega)}</div>
                      <div className="date">{fmtDiaMes(a.dataEntrega)}</div>
                    </div>
                    <div className="body">
                      <div>
                        <div className="title">{a.titulo || 'ATIVIDADE EM SALA'}</div>
                        <div className="disc">{a.disciplina}</div>
                      </div>
                      <div className="pill">{s.label}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

