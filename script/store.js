"use strict";

const fs = require("fs");
const path = require("path");

const dataDir = path.join(__dirname, "..", "data");

function readJson(name) {
  try {
    const raw = fs.readFileSync(path.join(dataDir, name), "utf8");
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function writeJson(name, data) {
  const file = path.join(dataDir, name);
  fs.writeFileSync(file, JSON.stringify(data, null, 2));
}

module.exports = { readJson, writeJson };
