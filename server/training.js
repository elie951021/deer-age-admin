const { requestJson } = require("./apiClient");

async function createTrainCsv(options = {}) {
  const ids = Array.isArray(options.ids) ? options.ids : [];
  if (!ids.length) {
    throw new Error("Select at least one image before creating the CSV.");
  }

  if (!process.env.ADMIN_API_KEY) {
    throw new Error("ADMIN_API_KEY is not set in admin-web .env");
  }

  return requestJson("POST", "/api/train/csv", { ids });
}

async function getTrainingStatus() {
  if (!process.env.ADMIN_API_KEY) {
    throw new Error("ADMIN_API_KEY is not set in admin-web .env");
  }

  return requestJson("GET", "/api/train/status");
}

async function startTraining() {
  if (!process.env.ADMIN_API_KEY) {
    throw new Error("ADMIN_API_KEY is not set in admin-web .env");
  }

  return requestJson("POST", "/api/train");
}

module.exports = {
  createTrainCsv,
  getTrainingStatus,
  startTraining,
};
