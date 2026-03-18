const express = require("express");
const cors = require("cors");
const db = require("./db");
require("dotenv").config();

const app = express();

app.use(cors());
app.use(express.json());

const authV2Routes = require("./routes/authV2");
app.use("/api/auth", authV2Routes);

const authRoutes = require("./routes/auth");
app.use("/api", authRoutes);

app.get("/api/health", (req, res) => {
  db.ping((err) => {
    if (err) return res.status(500).json({ ok: false, db: false });
    res.json({ ok: true, db: true });
  });
});

const activitiesRoutes = require("./routes/activities");
const chaptersRoutes = require("./routes/chapters");
const reportsRoutes = require("./routes/reports");
const classesRoutes = require("./routes/classes");
const libraryRoutes = require("./routes/library");
const flashcardsRoutes = require("./routes/flashcards");
const noticesRoutes = require("./routes/notices");
const aiRoutes = require("./routes/ai");

app.use("/api/activities", activitiesRoutes);
app.use("/api/chapters", chaptersRoutes);
app.use("/api/reports", reportsRoutes);
app.use("/api/classes", classesRoutes);
app.use("/api/library", libraryRoutes);
app.use("/api/flashcards", flashcardsRoutes);
app.use("/api/notices", noticesRoutes);
app.use("/api/ai", aiRoutes);

// Iniciar verificação de atividades expiradas
const { checkExpiredActivities } = require("./scripts/checkExpiredActivities");

app.listen(3000, () => {
  console.log("Servidor rodando na porta 3000 🚀");
  console.log("Sistema de auto-resposta ativado ⏰");
});
