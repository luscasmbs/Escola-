const KEY = "escola_settings_v1";

export function getSettings() {
  try {
    const raw = localStorage.getItem(KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return {
      theme: parsed.theme || "light",
      fontSize: parsed.fontSize || "md", // sm|md|lg
      compact: Boolean(parsed.compact),
      notifications: parsed.notifications !== false,
    };
  } catch {
    return { theme: "light", fontSize: "md", compact: false, notifications: true };
  }
}

export function saveSettings(next) {
  localStorage.setItem(KEY, JSON.stringify(next));
}

export function applySettings(settings) {
  const root = document.documentElement;
  root.dataset.theme = settings.theme || "light";
  root.dataset.compact = settings.compact ? "1" : "0";
  root.dataset.fontSize = settings.fontSize || "md";

  const font =
    settings.fontSize === "sm" ? "14px" :
    settings.fontSize === "lg" ? "16px" :
    "15px";
  root.style.fontSize = font;
}

