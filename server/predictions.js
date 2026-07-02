const http = require("http");
const https = require("https");
const { URL } = require("url");
const { apiRoute } = require("./apiBase");

function adminApiKey() {
  return process.env.ADMIN_API_KEY || "";
}

function fetchJson(url, headers) {
  return new Promise((resolve, reject) => {
    const parsed = new URL(url);
    const client = parsed.protocol === "https:" ? https : http;

    const request = client.request(
      parsed,
      {
        method: "GET",
        headers,
      },
      (response) => {
        let body = "";
        response.on("data", (chunk) => {
          body += chunk;
        });
        response.on("end", () => {
          if (response.statusCode >= 400) {
            let message = body;
            try {
              message = JSON.parse(body).detail || body;
            } catch (_err) {
              // keep raw body
            }
            reject(new Error(message || `API error ${response.statusCode}`));
            return;
          }

          try {
            resolve(JSON.parse(body));
          } catch (err) {
            reject(err);
          }
        });
      },
    );

    request.on("error", reject);
    request.end();
  });
}

async function getAllPredictions(options) {
  const { usermail, hasFeedback, limit = 50, offset = 0 } = options;
  const apiKey = adminApiKey();

  if (!apiKey) {
    throw new Error("ADMIN_API_KEY is not set in admin-web .env");
  }

  const params = new URLSearchParams({
    limit: String(limit),
    offset: String(offset),
  });

  if (usermail) {
    params.set("usermail", usermail);
  }
  if (hasFeedback === true) {
    params.set("has_feedback", "true");
  } else if (hasFeedback === false) {
    params.set("has_feedback", "false");
  }

  const url = `${apiRoute("/api/admin/predictions")}?${params.toString()}`;

  return fetchJson(url, {
    "X-Admin-Key": apiKey,
  });
}

async function getPredictionsByIds(ids) {
  const idSet = new Set(ids.map((id) => Number(id)).filter((id) => Number.isFinite(id)));
  if (idSet.size === 0) {
    return [];
  }

  const matched = [];
  let offset = 0;
  const limit = 500;

  while (true) {
    const page = await getAllPredictions({ limit, offset });
    for (const item of page.predictions || []) {
      if (idSet.has(item.id)) {
        matched.push(item);
      }
    }

    if (matched.length >= idSet.size) {
      break;
    }

    const fetched = page.predictions?.length || 0;
    if (offset + fetched >= page.total || fetched === 0) {
      break;
    }
    offset += limit;
  }

  return ids
    .map((id) => matched.find((item) => item.id === Number(id)))
    .filter(Boolean);
}

module.exports = { getAllPredictions, getPredictionsByIds };
