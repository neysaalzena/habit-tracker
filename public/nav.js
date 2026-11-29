// Menampilkan menu Admin hanya untuk pengguna dengan peran admin.
(async function showAdminMenu() {
  const adminNav = document.getElementById("admin-nav");

  if (!adminNav) return;

  try {
    const response = await fetch("/api/auth/me", { credentials: "include" });

    if (!response.ok) return;

    const data = await response.json();

    if (data.user && data.user.role === "admin") {
      adminNav.classList.add("visible");
    }
  } catch (error) {
    // Jika gagal, menu tetap tersembunyi.
  }
})();
