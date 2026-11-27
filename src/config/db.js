const mysql = require("mysql2/promise");
require("dotenv").config({ path: require("path").join(__dirname, "../../.env") });

// Database cloud (Aiven, TiDB, PlanetScale, dll.) biasanya mewajibkan SSL.
// Aktifkan dengan DB_SSL=true di environment.
const ssl =
  process.env.DB_SSL === "true"
    ? { rejectUnauthorized: false }
    : undefined;

const db = mysql.createPool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
  dateStrings: false,
  ssl
});

module.exports = db;
