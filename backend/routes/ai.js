const express = require("express");
const rateLimit = require("express-rate-limit");
const { z } = require("zod");
const { requireAuth, requireRole } = require("../middleware/auth");

const router = express.Router();

const limiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
});

const chatSchema = z.object({
  messages: z
    .array(
      z.object({
        role: z.enum(["system", "user", "assistant"]),
        content: z.string().min(1),
      })
    )
    .min(1),
});

router.post("/chat", requireAuth, requireRole("aluno", "professor", "admin"), limiter, async (req, res) => {
  const parsed = chatSchema.safeParse(req.body || {});
  if (!parsed.success) return res.status(400).json({ error: "Payload inválido" });

  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) return res.status(500).json({ error: "GROQ_API_KEY não configurada" });

  try {
    const groqRes = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: process.env.GROQ_MODEL || "llama-3.1-70b-versatile",
        temperature: 0.3,
        messages: parsed.data.messages,
      }),
    });

    const data = await groqRes.json().catch(() => null);
    if (!groqRes.ok) {
      const msg = data?.error?.message || data?.error || `Groq error ${groqRes.status}`;
      return res.status(502).json({ error: msg });
    }

    const text = data?.choices?.[0]?.message?.content ?? "";
    return res.json({ text, raw: data });
  } catch (err) {
    return res.status(500).json({ error: "Falha ao chamar Groq" });
  }
});

module.exports = router;

