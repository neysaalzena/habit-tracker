// Membuat tabel dari database/schema.sql pada database yang ditentukan DB_NAME.
// Cocok untuk database cloud: baris CREATE DATABASE / USE dilewati karena
// database sudah disediakan oleh hosting.
//
// Pemakaian: npm run db:init
const fs = require("fs");
const path = require("path");
const mysql = require("mysql2/promise");

require("dotenv").config({ path: path.join(__dirname, "../.env") });

async function main() {
  const schemaPath = path.join(__dirname, "../database/schema.sql");

  const sql = fs
    .readFileSync(schemaPath, "utf8")
    .replace(/CREATE DATABASE[\s\S]*?;/i, "")
    .replace(/^\s*USE\s+[^;]+;/im, "");

  const connection = await mysql.createConnection({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    multipleStatements: true,
    ssl: process.env.DB_SSL === "true" ? { rejectUnauthorized: false } : undefined
  });

  try {
    await connection.query(sql);
    console.log(`Tabel berhasil dibuat di database "${process.env.DB_NAME}".`);
  } finally {
    await connection.end();
  }
}

main().catch(error => {
  console.error("Gagal membuat tabel:", error.message);
  process.exit(1);
});
