// Tes API dengan database tiruan (stub). Menguji validasi, autentikasi, dan
// hak akses tanpa membutuhkan MariaDB. Jalankan: npm test
const { test, before, after, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");

process.env.JWT_SECRET = "secret-untuk-tes";
process.env.NODE_ENV = "test";

// Ganti modul database dengan stub sebelum app dimuat.
const dbPath = require.resolve(path.join(__dirname, "../src/config/db.js"));
const fakeDb = {
  handler: async () => [[]],
  execute(sql, params) {
    return this.handler(sql, params);
  }
};
require.cache[dbPath] = { id: dbPath, filename: dbPath, loaded: true, exports: fakeDb };

const app = require("../src/app");

let server;
let base;

before(async () => {
  await new Promise(resolve => {
    server = app.listen(0, resolve);
  });
  base = `http://127.0.0.1:${server.address().port}`;
});

after(() => server.close());

beforeEach(() => {
  fakeDb.handler = async () => [[]];
});

const tokenFor = (id, role = "user") =>
  `token=${jwt.sign({ id, role }, process.env.JWT_SECRET, { expiresIn: "1h" })}`;

const call = (method, url, { body, cookie } = {}) =>
  fetch(base + url, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(cookie ? { Cookie: cookie } : {})
    },
    body: body === undefined ? undefined : JSON.stringify(body)
  });

// ---------- umum ----------

test("GET /api/health mengembalikan ok", async () => {
  const res = await call("GET", "/api/health");
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { status: "ok" });
});

test("endpoint API yang tidak ada mengembalikan JSON 404", async () => {
  const res = await call("GET", "/api/tidak-ada");
  assert.equal(res.status, 404);
  assert.match(res.headers.get("content-type"), /json/);
});

test("JSON rusak mengembalikan 400, bukan 500", async () => {
  const res = await fetch(base + "/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: "{rusak"
  });
  assert.equal(res.status, 400);
});

test("halaman utama dilayani", async () => {
  const res = await call("GET", "/");
  assert.equal(res.status, 200);
});

// ---------- auth ----------

test("register menolak data tidak lengkap, email salah, dan password pendek", async () => {
  let res = await call("POST", "/api/auth/register", { body: { name: "A" } });
  assert.equal(res.status, 400);

  res = await call("POST", "/api/auth/register", {
    body: { name: "A", email: "bukan-email", password: "password123" }
  });
  assert.equal(res.status, 400);

  res = await call("POST", "/api/auth/register", {
    body: { name: "A", email: "a@b.com", password: "pendek" }
  });
  assert.equal(res.status, 400);
});

test("register berhasil menghasilkan 201", async () => {
  fakeDb.handler = async sql =>
    sql.startsWith("INSERT") ? [{ insertId: 1 }] : [[]];

  const res = await call("POST", "/api/auth/register", {
    body: { name: "Neysa", email: "Neysa@Mail.com", password: "password123" }
  });
  assert.equal(res.status, 201);
});

test("register menolak email yang sudah terdaftar (409)", async () => {
  fakeDb.handler = async () => [[{ id: 1 }]];

  const res = await call("POST", "/api/auth/register", {
    body: { name: "Neysa", email: "a@b.com", password: "password123" }
  });
  assert.equal(res.status, 409);
});

test("login salah password -> 401, benar -> cookie httpOnly", async () => {
  const hash = await bcrypt.hash("password123", 4);
  fakeDb.handler = async () => [[
    { id: 7, name: "N", email: "a@b.com", role: "user", password_hash: hash }
  ]];

  let res = await call("POST", "/api/auth/login", {
    body: { email: "a@b.com", password: "salah-salah" }
  });
  assert.equal(res.status, 401);

  res = await call("POST", "/api/auth/login", {
    body: { email: "a@b.com", password: "password123" }
  });
  assert.equal(res.status, 200);
  const cookie = res.headers.get("set-cookie");
  assert.match(cookie, /token=/);
  assert.match(cookie, /HttpOnly/i);
  assert.match(cookie, /SameSite=Strict/i);
  assert.equal((await res.json()).user.password_hash, undefined);
});

test("endpoint terlindungi menolak permintaan tanpa token (401)", async () => {
  for (const url of ["/api/habits", "/api/habit-logs", "/api/categories", "/api/progress"]) {
    const res = await call("GET", url);
    assert.equal(res.status, 401, url);
  }
});

// ---------- habits ----------

const validHabit = {
  name: "Minum air",
  target: 8,
  frequency: "daily"
};

test("POST /api/habits menolak frekuensi dan target tidak valid", async () => {
  const cookie = tokenFor(1);

  let res = await call("POST", "/api/habits", {
    cookie,
    body: { ...validHabit, frequency: "monthly" }
  });
  assert.equal(res.status, 400);

  res = await call("POST", "/api/habits", {
    cookie,
    body: { ...validHabit, target: 0 }
  });
  assert.equal(res.status, 400);

  res = await call("POST", "/api/habits", {
    cookie,
    body: { ...validHabit, target: 2.5 }
  });
  assert.equal(res.status, 400);
});

test("POST /api/habits menolak kategori yang tidak ada (400, bukan 500)", async () => {
  fakeDb.handler = async () => [[]];

  const res = await call("POST", "/api/habits", {
    cookie: tokenFor(1),
    body: { ...validHabit, category_id: 999 }
  });
  assert.equal(res.status, 400);
});

test("POST /api/habits berhasil -> 201 dan memakai user dari token", async () => {
  const seen = [];
  fakeDb.handler = async (sql, params) => {
    seen.push({ sql, params });
    return sql.startsWith("INSERT") ? [{ insertId: 5 }] : [[]];
  };

  const res = await call("POST", "/api/habits", {
    cookie: tokenFor(42),
    body: validHabit
  });
  assert.equal(res.status, 201);

  const insert = seen.find(q => q.sql.includes("INSERT INTO habits"));
  assert.equal(insert.params[0], 42);
});

test("PUT /api/habits/:id menolak status di luar active/inactive", async () => {
  const res = await call("PUT", "/api/habits/1", {
    cookie: tokenFor(1),
    body: { ...validHabit, status: "archived" }
  });
  assert.equal(res.status, 400);
});

// ---------- habit logs ----------

test("POST /api/habit-logs menolak tanggal tidak valid dan status salah", async () => {
  const cookie = tokenFor(1);

  let res = await call("POST", "/api/habit-logs", {
    cookie,
    body: { habit_id: 1, log_date: "2025-02-31", status: "completed" }
  });
  assert.equal(res.status, 400);

  res = await call("POST", "/api/habit-logs", {
    cookie,
    body: { habit_id: 1, log_date: "27/11/2026", status: "completed" }
  });
  assert.equal(res.status, 400);

  res = await call("POST", "/api/habit-logs", {
    cookie,
    body: { habit_id: 1, log_date: "2026-11-27", status: "done" }
  });
  assert.equal(res.status, 400);
});

test("POST /api/habit-logs mengembalikan 404 jika habit milik user lain", async () => {
  fakeDb.handler = async () => [[]];

  const res = await call("POST", "/api/habit-logs", {
    cookie: tokenFor(1),
    body: { habit_id: 99, log_date: "2026-11-27", status: "completed" }
  });
  assert.equal(res.status, 404);
});

// ---------- kategori ----------

test("PUT /api/categories/:id menolak nama kategori ganda (409)", async () => {
  fakeDb.handler = async sql =>
    sql.includes("name = ? AND id != ?") ? [[{ id: 2 }]] : [{ affectedRows: 1 }];

  const res = await call("PUT", "/api/categories/1", {
    cookie: tokenFor(1),
    body: { name: "Kesehatan" }
  });
  assert.equal(res.status, 409);
});

// ---------- admin ----------

test("endpoint admin menolak user biasa (403)", async () => {
  const res = await call("GET", "/api/admin/users", { cookie: tokenFor(1, "user") });
  assert.equal(res.status, 403);
});

test("admin bisa melihat daftar user", async () => {
  fakeDb.handler = async () => [[{ id: 1, name: "A", email: "a@b.com", role: "admin" }]];

  const res = await call("GET", "/api/admin/users", { cookie: tokenFor(1, "admin") });
  assert.equal(res.status, 200);
  assert.equal((await res.json()).users.length, 1);
});

test("admin tidak bisa menurunkan peran atau menghapus akun sendiri", async () => {
  const cookie = tokenFor(3, "admin");

  let res = await call("PUT", "/api/admin/users/3/role", { cookie, body: { role: "user" } });
  assert.equal(res.status, 400);

  res = await call("DELETE", "/api/admin/users/3", { cookie });
  assert.equal(res.status, 400);
});

// ---------- progress ----------

test("GET /api/progress/monthly menolak format bulan salah", async () => {
  const res = await call("GET", "/api/progress/monthly?month=2026-13", {
    cookie: tokenFor(1)
  });
  assert.equal(res.status, 400);
});
