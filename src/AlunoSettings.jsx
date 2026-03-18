import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import DesktopLayout from "./components/DesktopLayout";
import { getStoredUser } from "./lib/auth";
import { applySettings, getSettings, saveSettings } from "./lib/settings";

const CSS = `
.s-card{background:var(--card);border:1px solid var(--border);border-radius:16px;padding:18px}
.s-title{margin:0 0 6px;font-size:20px;font-weight:900}
.s-muted{color:var(--muted)}
.s-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:14px;margin-top:14px}
.s-row{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 0;border-top:1px solid var(--border)}
.s-row:first-child{border-top:none}
.s-select,.s-btn{padding:10px 12px;border-radius:12px;border:1px solid var(--border);background:#fff}
.s-btn{cursor:pointer;font-weight:800}
.s-btnPrimary{background:#22d3ee;border-color:#22d3ee}
.s-btnPrimary:hover{background:#06b6d4}
`;

export default function AlunoSettings() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [settings, setSettings] = useState(getSettings());
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const u = getStoredUser();
    setUser(u || null);
    if (!u) navigate("/login");
  }, [navigate]);

  useEffect(() => {
    applySettings(settings);
  }, [settings]);

  function onSave() {
    saveSettings(settings);
    setSaved(true);
    window.setTimeout(() => setSaved(false), 1200);
  }

  return (
    <DesktopLayout user={user} role="aluno" searchPlaceholder="Configurações…">
      <style>{CSS}</style>
      <div className="s-card">
        <h1 className="s-title">Configurações</h1>
        <div className="s-muted">Preferências do aluno (salvas neste dispositivo).</div>

        <div className="s-grid">
          <div className="s-card">
            <div style={{ fontWeight: 900, marginBottom: 10 }}>Aparência</div>

            <div className="s-row">
              <div>
                <div style={{ fontWeight: 800 }}>Tema</div>
                <div className="s-muted" style={{ fontSize: 13 }}>Claro ou escuro</div>
              </div>
              <select
                className="s-select"
                value={settings.theme}
                onChange={(e) => setSettings((s) => ({ ...s, theme: e.target.value }))}
              >
                <option value="light">Claro</option>
                <option value="dark">Escuro</option>
              </select>
            </div>

            <div className="s-row">
              <div>
                <div style={{ fontWeight: 800 }}>Tamanho da fonte</div>
                <div className="s-muted" style={{ fontSize: 13 }}>Ajuste para leitura</div>
              </div>
              <select
                className="s-select"
                value={settings.fontSize}
                onChange={(e) => setSettings((s) => ({ ...s, fontSize: e.target.value }))}
              >
                <option value="sm">Pequena</option>
                <option value="md">Média</option>
                <option value="lg">Grande</option>
              </select>
            </div>

            <div className="s-row">
              <div>
                <div style={{ fontWeight: 800 }}>Modo compacto</div>
                <div className="s-muted" style={{ fontSize: 13 }}>Menos espaçamento</div>
              </div>
              <input
                type="checkbox"
                checked={settings.compact}
                onChange={(e) => setSettings((s) => ({ ...s, compact: e.target.checked }))}
              />
            </div>
          </div>

          <div className="s-card">
            <div style={{ fontWeight: 900, marginBottom: 10 }}>Notificações</div>
            <div className="s-row">
              <div>
                <div style={{ fontWeight: 800 }}>Ativar notificações</div>
                <div className="s-muted" style={{ fontSize: 13 }}>Lembretes e novidades</div>
              </div>
              <input
                type="checkbox"
                checked={settings.notifications}
                onChange={(e) => setSettings((s) => ({ ...s, notifications: e.target.checked }))}
              />
            </div>

            <div style={{ display: "flex", gap: 10, marginTop: 14 }}>
              <button className="s-btn s-btnPrimary" onClick={onSave}>
                {saved ? "Salvo" : "Salvar"}
              </button>
              <button
                className="s-btn"
                onClick={() => {
                  const defaults = { theme: "light", fontSize: "md", compact: false, notifications: true };
                  setSettings(defaults);
                  saveSettings(defaults);
                  applySettings(defaults);
                }}
              >
                Restaurar
              </button>
            </div>
          </div>
        </div>
      </div>
    </DesktopLayout>
  );
}

