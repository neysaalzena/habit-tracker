const express = require("express");
const cookieParser = require("cookie-parser");
const path = require("path");

const authRoutes = require("./routes/auth");
const habitRoutes = require("./routes/habits");
const habitLogRoutes = require("./routes/habitLogs");
const categoryRoutes = require("./routes/categories");
const progressRoutes = require("./routes/progress");
const adminRoutes = require("./routes/admin");

const app = express();

// Di balik proxy hosting (Render/Railway) agar cookie `secure` berfungsi.
if (process.env.NODE_ENV === "production") {
  app.set("trust proxy", 1);
}

app.disable("x-powered-by");

// Header keamanan dasar
app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "same-origin");
  next();
});

// Middleware
app.use(express.json({ limit: "100kb" }));
app.use(cookieParser());

// =========================
// API ROUTES
// =========================

app.get("/api/health", (req, res) => {
  res.json({ status: "ok" });
});

app.use("/api/auth", authRoutes);
app.use("/api/habits", habitRoutes);
app.use("/api/habit-logs", habitLogRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/progress", progressRoutes);
app.use("/api/admin", adminRoutes);

app.get("/api", (req, res) => {
  res.json({
    message: "Habit Tracker API is running"
  });
});

// Endpoint API yang tidak ada -> JSON 404 (bukan halaman HTML)
app.use("/api", (req, res) => {
  res.status(404).json({
    message: "Endpoint tidak ditemukan"
  });
});

// =========================
// FRONTEND
// =========================

app.use(express.static(path.join(__dirname, "../public")));

app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "../public/index.html"));
});

// =========================
// ERROR HANDLER
// =========================

// JSON rusak / terlalu besar -> 400, bukan stack trace HTML
app.use((error, req, res, next) => {
  if (error.type === "entity.parse.failed") {
    return res.status(400).json({ message: "Format JSON tidak valid" });
  }

  if (error.type === "entity.too.large") {
    return res.status(413).json({ message: "Data terlalu besar" });
  }

  console.error(error);
  res.status(500).json({ message: "Terjadi kesalahan pada server" });
});

module.exports = app;
