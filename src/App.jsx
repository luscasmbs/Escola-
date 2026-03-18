import { Routes, Route, Navigate } from "react-router-dom";
import LoginPage from "./Login.jsx";
import CreateAccountPage from "./CreateAccountPage.jsx";
import RecoverPasswordPage from "./RecoverPasswordPage.jsx";
import RequireAuth from "./components/RequireAuth.jsx";
import Alunodiscip from "./Alunodiscip.jsx";
import SubjectTopicsPage from "./SubjectTopicsPages.jsx";
import Materiais from "./Materiais.jsx";
import Avaliacoes from "./avaliacoes.jsx";
import Cronograma from "./cronograma.jsx";
import Cartoes from "./cartoes.jsx";
import Desempenho from "./desempenho.jsx";
import ProfessorDashboard from "./ProfessorDashboard.jsx";
import ProfessorEditContent from "./ProfessorEditContent.jsx";
import Biologia from "./biologia.jsx";
import Filosofia from "./filosofia.jsx";
import Matematica from "./matematica.jsx";
import Portugues from "./portugues.jsx";
import Historia from "./Historia.jsx";
import CreateItemsPrototype from "./CreateItemsPrototype.jsx";
import ActivityPage from "./ActivityPage.jsx";
import ProfessorActivities from "./ProfessorActivities.jsx";
import CreateActivity from "./CreateActivity.jsx";
import ProfessorReports from "./ProfessorReports.jsx";
import GestorCadastroAlunos from "./GestorCadastroAlunos.jsx";
import GestorTurmas from "./GestorTurmas.jsx";
import EditActivity from "./EditActivity.jsx";
import LibraryItemPage from "./LibraryItemPage.jsx";
import AIAgentPage from "./AIAgentPage.jsx";
import ProfessorTurmas from "./ProfessorTurmas.jsx";
import ProfessorSettings from "./ProfessorSettings.jsx";
import AlunoSettings from "./AlunoSettings.jsx";
import StudentSubjectPage from "./pages/StudentSubjectPage.jsx";

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/login" replace />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/criar-conta" element={<CreateAccountPage policy="auto" />} />
      <Route path="/solicitar-acesso" element={<CreateAccountPage policy="solicitacao" />} />
      <Route path="/recuperar-senha" element={<RecoverPasswordPage />} />
      <Route path="/ajuda" element={<div style={{ padding: 20 }}><h2>Ajuda</h2><p>Em desenvolvimento.</p></div>} />
      <Route path="/termos" element={<div style={{ padding: 20 }}><h2>Termos</h2><p>Em desenvolvimento.</p></div>} />
      <Route path="/privacidade" element={<div style={{ padding: 20 }}><h2>Privacidade</h2><p>Em desenvolvimento.</p></div>} />
      <Route element={<RequireAuth />}>
        <Route path="/aluno" element={<Navigate to="/Alunodiscip" replace />} />
        <Route path="/aluno/disciplinas" element={<Navigate to="/Alunodiscip" replace />} />
        <Route path="/library/:id" element={<LibraryItemPage />} />
        <Route path="/desempenho" element={<Desempenho />} />

        <Route element={<RequireAuth roles={["aluno", "admin"]} />}>
          <Route path="/Alunodiscip" element={<Alunodiscip />} />
          <Route path="/biologia" element={<Navigate to="/aluno/materias/Biologia" replace />} />
          <Route path="/filosofia" element={<Navigate to="/aluno/materias/Filosofia" replace />} />
          <Route path="/matematica" element={<Navigate to="/aluno/materias/Matem%C3%A1tica" replace />} />
          <Route path="/portugues" element={<Navigate to="/aluno/materias/Portugu%C3%AAs" replace />} />
          <Route path="/historia" element={<Navigate to="/aluno/materias/Hist%C3%B3ria" replace />} />
          <Route path="/fisica" element={<div style={{ padding: "20px", textAlign: "center" }}><h2>Física</h2><p>Em desenvolvimento...</p></div>} />
          <Route path="/quimica" element={<div style={{ padding: "20px", textAlign: "center" }}><h2>Química</h2><p>Em desenvolvimento...</p></div>} />
          <Route path="/literatura" element={<div style={{ padding: "20px", textAlign: "center" }}><h2>Literatura</h2><p>Em desenvolvimento...</p></div>} />
          <Route path="/linguas-estrangeiras" element={<div style={{ padding: "20px", textAlign: "center" }}><h2>Línguas Estrangeiras</h2><p>Em desenvolvimento...</p></div>} />
          <Route path="/artes" element={<div style={{ padding: "20px", textAlign: "center" }}><h2>Artes</h2><p>Em desenvolvimento...</p></div>} />
          <Route path="/sociologia" element={<div style={{ padding: "20px", textAlign: "center" }}><h2>Sociologia</h2><p>Em desenvolvimento...</p></div>} />
          <Route path="/geografia" element={<div style={{ padding: "20px", textAlign: "center" }}><h2>Geografia</h2><p>Em desenvolvimento...</p></div>} />
          <Route path="/edfisica" element={<div style={{ padding: "20px", textAlign: "center" }}><h2>Educação Física</h2><p>Em desenvolvimento...</p></div>} />
          <Route path="/cartoes" element={<Cartoes />} />
          <Route path="/aluno/materias/:disciplinaId" element={<StudentSubjectPage />} />
          <Route path="/aluno/materias/:disciplinaId/:tab" element={<StudentSubjectPage />} />
          <Route path="/aluno/disciplinas/:id" element={<SubjectTopicsPage />} />
          <Route path="/aluno/disciplinas/:id/materiais" element={<Materiais />} />
          <Route path="/aluno/disciplinas/:id/avaliacoes" element={<Avaliacoes />} />
          <Route path="/aluno/disciplinas/:id/cronograma" element={<Cronograma />} />
          <Route path="/aluno/atividades" element={<Avaliacoes />} />
          <Route path="/aluno/biblioteca" element={<Materiais />} />
          <Route path="/aluno/ia" element={<AIAgentPage />} />
          <Route path="/aluno/configuracoes" element={<AlunoSettings />} />
          <Route path="/atividade/:id" element={<ActivityPage />} />
        </Route>

        <Route element={<RequireAuth roles={["professor", "admin"]} />}>
          <Route path="/prof/dashboard" element={<ProfessorDashboard />} />
          <Route path="/prof/atividades" element={<ProfessorActivities />} />
          <Route path="/prof/criar-atividade" element={<CreateActivity />} />
          <Route path="/prof/atividades/:id/editar" element={<EditActivity />} />
          <Route path="/prof/conteudos" element={<ProfessorEditContent />} />
          <Route path="/prof/relatorios" element={<ProfessorReports />} />
          <Route path="/prof/ia" element={<AIAgentPage />} />
          <Route path="/prof/turmas" element={<ProfessorTurmas />} />
          <Route path="/prof/configuracoes" element={<ProfessorSettings />} />
          <Route path="/prof/edit-content" element={<ProfessorEditContent />} />
          <Route path="/prof/itens" element={<CreateItemsPrototype />} />
        </Route>

        <Route element={<RequireAuth roles={["gestor", "admin"]} />}>
          <Route path="/gestor/cadastro-alunos" element={<GestorCadastroAlunos />} />
          <Route path="/gestor/turmas" element={<GestorTurmas />} />
          <Route path="/gestor/configuracoes" element={<div style={{ padding: "20px", textAlign: "center" }}><h2>Configurações</h2><p>Em desenvolvimento...</p></div>} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}
