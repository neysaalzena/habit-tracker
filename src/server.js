require("dotenv").config({ path: require("path").join(__dirname, "../.env") });

const app = require("./app");
const db = require("./config/db");

// Platform hosting (Render, Railway, dll.) menentukan port lewat env PORT.
const PORT = Number(process.env.PORT) || 3000;

if (!process.env.JWT_SECRET) {
  console.error("JWT_SECRET belum diatur. Isi di file .env atau environment hosting.");
  process.exit(1);
}

db.getConnection()
  .then(connection => {
    console.log("Database berhasil terhubung!");
    connection.release();

    app.listen(PORT, () => {
      console.log(`Server berjalan di port ${PORT}`);
    });
  })
  .catch(error => {
    console.error("Gagal terhubung ke database:", error.message);
    process.exit(1);
  });
