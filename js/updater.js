(function() {
  // Naikkan angka ini setiap kali kamu mem-build APK versi baru (misal: 1, 2, 3...)
  const APP_VERSION_CODE = 1; 

  function showForceUpdateOverlay(latestName, downloadUrl, message) {
    // Hentikan koneksi jaringan/mabar jika ada
    if (window.PA_NET) {
      window.PA_NET.databaseURL = "";
    }

    // Buat layar pengunci penuh yang tidak bisa ditutup
    const overlay = document.createElement("div");
    overlay.style.cssText = `
      position: fixed; inset: 0; z-index: 999999;
      background: rgba(10, 14, 23, 0.97);
      display: flex; flex-direction: column; align-items: center; justify-content: center;
      color: #ffffff; font-family: sans-serif; text-align: center; padding: 24px;
    `;

    overlay.innerHTML = `
      <div style="max-width: 380px; background: #161e2e; border: 1px solid #2d3b55; border-radius: 16px; padding: 24px; box-shadow: 0 12px 32px rgba(0,0,0,0.6);">
        <div style="font-size: 40px; margin-bottom: 12px;">🚀</div>
        <h2 style="margin: 0 0 8px; font-size: 20px; color: #38bdf8;">Update Wajib (${latestName || 'Versi Baru'})</h2>
        <p style="margin: 0 0 20px; font-size: 14px; line-height: 1.5; color: #cbd5e1;">
          ${message || 'Versi game ini sudah usang dan diputus dari server. Silakan unduh versi terbaru untuk melanjutkan permainan dan mabar.'}
        </p>
        <button id="btn-force-update" style="
          width: 100%; padding: 14px; border: none; border-radius: 10px;
          background: #22c55e; color: #052e16; font-weight: bold; font-size: 15px; cursor: pointer;
        ">
          Unduh Versi Terbaru
        </button>
      </div>
    `;

    document.body.appendChild(overlay);

    document.getElementById("btn-force-update").onclick = function() {
      if (downloadUrl) {
        window.open(downloadUrl, "_system");
      } else {
        alert("Link download belum diatur oleh admin.");
      }
    };
  }

  async function checkForceUpdate() {
    try {
      const dbUrl = window.PA_NET && window.PA_NET.databaseURL;
      if (!dbUrl) return;

      const res = await fetch(dbUrl.replace(/\/$/, "") + "/app_config.json", { cache: "no-store" });
      if (!res.ok) return;

      const config = await res.json();
      if (!config || !config.minVersionCode) return;

      // Jika versi di HP lebih kecil dari minVersionCode di Firebase -> KUNCI GAME
      if (APP_VERSION_CODE < Number(config.minVersionCode)) {
        showForceUpdateOverlay(config.latestVersionName, config.downloadUrl, config.message);
      }
    } catch (e) {
      // Abaikan jika tidak ada internet
    }
  }

  window.addEventListener("load", () => {
    setTimeout(checkForceUpdate, 1500);
  });
})();
