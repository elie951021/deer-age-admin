const http = require("http");
const https = require("https");
const { URL } = require("url");
const { apiRoute } = require("./apiBase");

function adminApiKey() {
  return process.env.ADMIN_API_KEY || "";
}

function requestJson(method, path, body) {
  return new Promise((resolve, reject) => {
    const url = apiRoute(path);
    const parsed = new URL(url);
    const client = parsed.protocol === "https:" ? https : http;
    const payload = body ? JSON.stringify(body) : null;

    const request = client.request(
      parsed,
      {
        method,
        headers: {
          "X-Admin-Key": adminApiKey(),
          "Content-Type": "application/json",
          ...(payload ? { "Content-Length": Buffer.byteLength(payload) } : {}),
        },
      },
      (response) => {
        let data = "";
        response.on("data", (chunk) => {
          data += chunk;
        });
        response.on("end", () => {
          let parsedBody = {};
          if (data) {
            try {
              parsedBody = JSON.parse(data);
            } catch (_err) {
              parsedBody = { detail: data };
            }
          }

          if (response.statusCode >= 400) {
            const detail = parsedBody.detail;
            const message = Array.isArray(detail)
              ? detail.map((item) => item.msg || JSON.stringify(item)).join(", ")
              : detail || parsedBody.error || `API error ${response.statusCode}`;
            reject(new Error(message));
            return;
          }

          resolve(parsedBody);
        });
      },
    );

    request.on("error", reject);
    if (payload) {
      request.write(payload);
    }
    request.end();
  });
}

module.exports = { requestJson };
