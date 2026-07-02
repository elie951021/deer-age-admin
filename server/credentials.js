const fs = require("fs");
const path = require("path");

function credentialsPath() {
  const configured = process.env.ADMIN_CREDENTIALS_FILE || "data/admin-credentials.json";
  if (path.isAbsolute(configured)) {
    return configured;
  }
  return path.resolve(__dirname, "..", configured);
}

function ensureCredentialsFile() {
  const filePath = credentialsPath();
  if (fs.existsSync(filePath)) {
    return filePath;
  }

  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(
    filePath,
    JSON.stringify(
      {
        username: "admin",
        password: "change-me",
      },
      null,
      2,
    ),
    "utf8",
  );

  console.warn(`Created default admin credentials at ${filePath}`);
  console.warn("Update the password in that file before deploying.");

  return filePath;
}

function loadCredentials() {
  const filePath = ensureCredentialsFile();
  const raw = fs.readFileSync(filePath, "utf8");
  return JSON.parse(raw);
}

function validateCredentials(username, password) {
  const creds = loadCredentials();
  const expectedUser = String(creds.username || "").trim();
  const expectedPass = String(creds.password || "");

  if (!expectedUser || !expectedPass) {
    return false;
  }

  return username === expectedUser && password === expectedPass;
}

module.exports = {
  validateCredentials,
  loadCredentials,
  credentialsPath,
  ensureCredentialsFile,
};
