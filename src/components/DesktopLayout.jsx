import { Link, useNavigate } from "react-router-dom";
import { clearAuth } from "../lib/auth";
import { Search } from "lucide-react";
import { getNavItems } from "../lib/nav";

const BASE_CSS = `
:root{ --bg:#f8fafc; --text:#0f172a; --muted:#64748b; --card:#fff; --border:#e2e8f0; --primary:#2563eb; }
[data-theme="dark"]{ --bg:#0b1220; --text:#e5e7eb; --muted:#94a3b8; --card:#0f172a; --border:#1f2a44; --primary:#60a5fa; }
*{box-sizing:border-box} body{margin:0}
.dl-dashboard{min-height:100vh;display:flex;background:var(--bg);color:var(--text);font-family:ui-sans-serif,system-ui,-apple-system,Segoe UI,Roboto}
.dl-sidebar{width:256px;display:flex;flex-direction:column;justify-content:space-between;background:#fff;border-right:1px solid var(--border);padding:16px;position:sticky;top:0;height:100vh}
.dl-sidebar{background:var(--card)}
.dl-logo{font-weight:800;font-size:18px;margin:8px 0 16px}
.dl-nav{display:flex;flex-direction:column;gap:6px}
.dl-nav a{display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:12px;color:#334155;text-decoration:none}
.dl-nav a{color:color-mix(in oklab, var(--text) 80%, #334155)}
.dl-nav a:hover{background:color-mix(in oklab, var(--card) 60%, #f1f5f9)}
.dl-main{flex:1;display:flex;flex-direction:column;min-height:100vh}
.dl-topbar{height:64px;display:flex;align-items:center;justify-content:space-between;padding:0 16px;border-bottom:1px solid var(--border);background:var(--card)}
.dl-searchWrap{position:relative;width:100%;max-width:520px}
.dl-search{width:100%;padding:10px 38px 10px 40px;border:1px solid var(--border);border-radius:12px;background:var(--card);color:var(--text)}
.dl-search:focus{outline:none;border-color:var(--primary);box-shadow:0 0 0 4px rgba(37,99,235,.15)}
.dl-searchIcon{position:absolute;left:12px;top:50%;transform:translateY(-50%);pointer-events:none;color:#94a3b8}
.dl-kbd{position:absolute;right:10px;top:50%;transform:translateY(-50%);font-size:12px;color:#94a3b8;border:1px solid var(--border);padding:2px 6px;border-radius:6px;background:#f8fafc}
.dl-logout{margin-left:16px;padding:8px 14px;background:#ef4444;color:#fff;border:none;border-radius:10px;cursor:pointer;font-weight:700}
.dl-logout:hover{background:#dc2626}
.dl-content{padding:24px}
[data-compact="1"] .dl-content{padding:16px}

@media (max-width: 768px) { 
  .dl-dashboard{flex-direction:column} 
  .dl-sidebar{width:100%;height:auto;position:static;border-right:none;border-bottom:1px solid var(--border)} 
  .dl-nav{flex-direction:row;flex-wrap:wrap;gap:8px} 
  .dl-nav a{padding:8px 12px;font-size:14px} 
  .dl-topbar{flex-direction:column;gap:12px;height:auto;padding:12px} 
  .dl-searchWrap{max-width:100%} 
  .dl-content{padding:16px}
}
`;

export default function DesktopLayout({
  user,
  role,
  searchPlaceholder = "Pesquisar…",
  children,
}) {
  const navigate = useNavigate();
  const r = role || user?.role;
  const nav = getNavItems(r).map((i) => ({ to: i.path, label: i.label, Icon: i.icon }));

  return (
    <div className="dl-dashboard">
      <style>{BASE_CSS}</style>

      <aside className="dl-sidebar">
        <div>
          <div className="dl-logo">Escola+</div>
          <nav className="dl-nav">
            {nav.map(({ to, label, Icon }) => (
              <Link key={to} to={to}>
                <Icon size={18} /> {label}
              </Link>
            ))}
          </nav>
        </div>

        <div>
          <button
            className="dl-logout"
            onClick={() => {
              clearAuth();
              navigate("/login");
            }}
          >
            Sair
          </button>
        </div>
      </aside>

      <main className="dl-main">
        <header className="dl-topbar">
          <div className="dl-searchWrap">
            <Search className="dl-searchIcon" size={18} />
            <input className="dl-search" placeholder={searchPlaceholder} />
            <span className="dl-kbd">/</span>
          </div>

          <div style={{ display: "flex", alignItems: "center" }}>
            <span style={{ marginRight: 12, fontWeight: 700 }}>
              {user?.nome ? `Olá, ${user.nome}` : "Olá"}
            </span>
          </div>
        </header>

        <div className="dl-content">{children}</div>
      </main>
    </div>
  );
}

