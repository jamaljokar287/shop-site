"use strict";

function format(level, msg) {
  return `[${new Date().toISOString()}] [${level}] ${msg}`;
}

module.exports = {
  info: (msg) => console.log(format("INFO", msg)),
  warn: (msg) => console.warn(format("WARN", msg)),
  error: (msg) => console.error(format("ERROR", msg)),
};
