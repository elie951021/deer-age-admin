function apiHost() {
  return (process.env.API_HOST || "http://localhost:8000").replace(/\/$/, "");
}

function apiRoute(path) {
  const normalized = path.startsWith("/") ? path : `/${path}`;
  return `${apiHost()}${normalized}`;
}

module.exports = { apiHost, apiRoute };
