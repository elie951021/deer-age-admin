require("dotenv").config();

const path = require("path");
const express = require("express");
const { getAllPredictions } = require("./predictions");
const { createTrainCsv, getTrainingStatus, startTraining } = require("./training");
const { validateCredentials, getAuthFromRequest, requireAuth } = require("./auth");
require("./credentials").ensureCredentialsFile();

const app = express();
const PORT = Number(process.env.PORT || 3001);
const isProduction = process.env.NODE_ENV === "production";

app.use(express.json());

function uploadRoot() {
  const configured = process.env.UPLOAD_DIR || "../api/upload";
  if (path.isAbsolute(configured)) {
    return configured;
  }
  return path.resolve(__dirname, "..", configured);
}

app.post("/api/auth/login", (req, res) => {
  const username = String(req.body.username || "").trim();
  const password = String(req.body.password || "");

  if (!username || !password) {
    return res.status(400).json({ error: "Username and password are required" });
  }

  if (!validateCredentials(username, password)) {
    return res.status(401).json({ error: "Invalid credentials" });
  }

  return res.json({ ok: true, username });
});

app.post("/api/auth/logout", (req, res) => {
  return res.json({ ok: true });
});

app.get("/api/auth/me", (req, res) => {
  const auth = getAuthFromRequest(req);
  if (!auth) {
    return res.json({ isLoggedIn: false });
  }

  return res.json({
    isLoggedIn: true,
    username: auth.username,
  });
});

app.get("/api/predictions", requireAuth, async (req, res) => {
  const usermail = req.query.usermail || undefined;
  const hasFeedbackParam = req.query.has_feedback;
  const limit = Math.min(Math.max(Number(req.query.limit || 24), 1), 500);
  const offset = Math.max(Number(req.query.offset || 0), 0);

  let hasFeedback;
  if (hasFeedbackParam === "true") {
    hasFeedback = true;
  } else if (hasFeedbackParam === "false") {
    hasFeedback = false;
  }

  try {
    const data = await getAllPredictions({
      usermail,
      hasFeedback,
      limit,
      offset,
    });
    return res.json(data);
  } catch (err) {
    return res.status(502).json({
      error: err.message || "Failed to load predictions from API",
    });
  }
});

app.post("/api/train/csv", requireAuth, async (req, res) => {
  try {
    const data = await createTrainCsv({ ids: req.body?.ids || [] });
    return res.json(data);
  } catch (err) {
    const status = /select at least|not found|could not be resolved/i.test(err.message)
      ? 400
      : 500;
    return res.status(status).json({ error: err.message || "Failed to create train CSV" });
  }
});

app.post("/api/train", requireAuth, async (req, res) => {
  try {
    const data = await startTraining();
    const status = data.ok ? 200 : 500;
    return res.status(status).json(data);
  } catch (err) {
    let code = 500;
    if (/not found|create it first/i.test(err.message)) {
      code = 400;
    }
    return res.status(code).json({ error: err.message || "Failed to start training" });
  }
});

app.get("/api/train/status", requireAuth, async (req, res) => {
  try {
    const data = await getTrainingStatus();
    return res.json(data);
  } catch (err) {
    return res.status(500).json({ error: err.message || "Failed to load training status" });
  }
});

app.use("/api/images", requireAuth, express.static(uploadRoot(), { fallthrough: false }));

if (isProduction) {
  const distPath = path.resolve(__dirname, "..", "dist");
  app.use(express.static(distPath));

  app.get("*", (req, res) => {
    if (req.path.startsWith("/api")) {
      return res.status(404).json({ error: "Not found" });
    }
    return res.sendFile(path.join(distPath, "index.html"));
  });
}

app.listen(PORT, () => {
  console.log(`Admin server running on http://localhost:${PORT}`);
});
