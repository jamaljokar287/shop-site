"use strict";

module.exports = {
  port: process.env.PORT || 3000,
  sessionMaxAge: 1000 * 60 * 60 * 24,
  viewsDir: "views",
  dataDir: "data",
  version: "1.0.0",
};
