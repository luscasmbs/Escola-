import { Home, ClipboardList, BookOpenText, BarChart3, CreditCard, Bot, Users, FileText, Settings, UserPlus } from "lucide-react";

export function roleHomePath(role) {
  if (role === "professor" || role === "admin") return "/prof/dashboard";
  if (role === "gestor") return "/desempenho";
  return "/Alunodiscip";
}

export function roleSettingsPath(role) {
  if (role === "professor" || role === "admin") return "/prof/configuracoes";
  if (role === "gestor") return "/gestor/configuracoes";
  return "/aluno/configuracoes";
}

export function getNavItems(role) {
  if (role === "gestor") {
    return [
      { path: "/desempenho", icon: Home, label: "Dashboard" },
      { path: "/gestor/cadastro-alunos", icon: UserPlus, label: "Alunos" },
      { path: "/gestor/turmas", icon: Users, label: "Turmas" },
      { path: "/gestor/configuracoes", icon: Settings, label: "Config" },
    ];
  }

  if (role === "professor" || role === "admin") {
    return [
      { path: "/prof/dashboard", icon: Home, label: "Dashboard" },
      { path: "/prof/atividades", icon: ClipboardList, label: "Atividades" },
      { path: "/prof/conteudos", icon: FileText, label: "Conteúdos" },
      { path: "/prof/turmas", icon: Users, label: "Turmas" },
      { path: "/prof/configuracoes", icon: Settings, label: "Config" },
    ];
  }

  return [
    { path: "/Alunodiscip", icon: Home, label: "Início" },
    { path: "/aluno/atividades", icon: ClipboardList, label: "Atividades" },
    { path: "/aluno/biblioteca", icon: BookOpenText, label: "Biblioteca" },
    { path: "/desempenho", icon: BarChart3, label: "Desempenho" },
    { path: "/cartoes", icon: CreditCard, label: "Cartões" },
    { path: "/aluno/ia", icon: Bot, label: "IA" },
    { path: "/aluno/configuracoes", icon: Settings, label: "Config" },
  ];
}

