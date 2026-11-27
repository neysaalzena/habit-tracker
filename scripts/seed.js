// Mengisi data awal: kategori, akun admin, akun demo, dan contoh habit.
// Aman dijalankan berulang kali (tidak membuat data ganda).
//
// Pemakaian: npm run seed
// Kata sandi dapat diganti lewat SEED_ADMIN_PASSWORD dan SEED_USER_PASSWORD.
const path = require("path");
const bcrypt = require("bcryptjs");
const mysql = require("mysql2/promise");

require("dotenv").config({ path: path.join(__dirname, "../.env") });

const ADMIN = {
  name: "Administrator",
  email: "admin@habittracker.local",
  password: process.env.SEED_ADMIN_PASSWORD || "Admin12345",
  role: "admin"
};

const DEMO_USER = {
  name: "Pengguna Demo",
  email: "demo@habittracker.local",
  password: process.env.SEED_USER_PASSWORD || "Demo12345",
  role: "user"
};

const CATEGORIES = [
  ["Kesehatan", "Olahraga, tidur, dan pola makan"],
  ["Belajar", "Membaca dan mengerjakan tugas"],
  ["Produktivitas", "Rutinitas kerja dan perencanaan"],
  ["Ibadah", "Kegiatan spiritual harian"]
];

const DEMO_HABITS = [
  ["Minum 8 gelas air", "Jaga hidrasi sepanjang hari", "Kesehatan", 8, "daily"],
  ["Membaca buku 30 menit", "Baca sebelum tidur", "Belajar", 1, "daily"],
  ["Olahraga", "Lari atau gym", "Kesehatan", 3, "weekly"]
];

async function upsertUser(connection, user) {
  const [rows] = await connection.execute(
    "SELECT id FROM users WHERE email = ?",
    [user.email]
  );

  if (rows.length > 0) return rows[0].id;

  const hash = await bcrypt.hash(user.password, 10);

  const [result] = await connection.execute(
    "INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)",
    [user.name, user.email, hash, user.role]
  );

  return result.insertId;
}

function formatDate(date) {
  return date.toISOString().slice(0, 10);
}

async function main() {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    ssl: process.env.DB_SSL === "true" ? { rejectUnauthorized: false } : undefined
  });

  try {
    for (const [name, description] of CATEGORIES) {
      await connection.execute(
        "INSERT IGNORE INTO categories (name, description) VALUES (?, ?)",
        [name, description]
      );
    }

    await upsertUser(connection, ADMIN);
    const demoId = await upsertUser(connection, DEMO_USER);

    for (const [name, description, categoryName, target, frequency] of DEMO_HABITS) {
      const [existing] = await connection.execute(
        "SELECT id FROM habits WHERE user_id = ? AND name = ?",
        [demoId, name]
      );

      if (existing.length > 0) continue;

      const [category] = await connection.execute(
        "SELECT id FROM categories WHERE name = ?",
        [categoryName]
      );

      const [habit] = await connection.execute(
        `INSERT INTO habits
         (user_id, category_id, name, description, target, frequency, status)
         VALUES (?, ?, ?, ?, ?, ?, 'active')`,
        [demoId, category[0]?.id ?? null, name, description, target, frequency]
      );

      // Contoh riwayat 5 hari terakhir
      for (let i = 0; i < 5; i++) {
        const day = new Date();
        day.setDate(day.getDate() - i);

        await connection.execute(
          "INSERT IGNORE INTO habit_logs (habit_id, log_date, status) VALUES (?, ?, ?)",
          [habit.insertId, formatDate(day), i === 3 ? "skipped" : "completed"]
        );
      }
    }

    console.log("Seed selesai.");
    console.log(`Admin : ${ADMIN.email}`);
    console.log(`User  : ${DEMO_USER.email}`);
    console.log("Kata sandi: lihat README atau variabel SEED_*_PASSWORD.");
  } finally {
    await connection.end();
  }
}

main().catch(error => {
  console.error("Seed gagal:", error.message);
  process.exit(1);
});
