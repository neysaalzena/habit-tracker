// Opsi cookie token. `secure` aktif otomatis saat NODE_ENV=production (HTTPS).
const isProduction = process.env.NODE_ENV === "production";

const cookieOptions = {
  httpOnly: true,
  secure: isProduction,
  sameSite: "strict"
};

module.exports = {
  cookieOptions,
  maxAge: 24 * 60 * 60 * 1000
};
