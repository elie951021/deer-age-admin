const { validateCredentials } = require("./credentials");

function parseBasicAuth(req) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Basic ")) {
    return null;
  }

  try {
    const decoded = Buffer.from(header.slice(6), "base64").toString("utf8");
    const colon = decoded.indexOf(":");
    if (colon === -1) {
      return null;
    }

    return {
      username: decoded.slice(0, colon),
      password: decoded.slice(colon + 1),
    };
  } catch {
    return null;
  }
}

function getAuthFromRequest(req) {
  const creds = parseBasicAuth(req);
  if (!creds) {
    return null;
  }

  const username = String(creds.username || "").trim();
  const password = String(creds.password || "");
  if (!username || !password || !validateCredentials(username, password)) {
    return null;
  }

  return { username };
}

function requireAuth(req, res, next) {
  const auth = getAuthFromRequest(req);
  if (!auth) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  req.adminUser = auth.username;
  return next();
}

module.exports = { validateCredentials, getAuthFromRequest, requireAuth };
