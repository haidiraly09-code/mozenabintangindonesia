// ==================== REGISTRASI FORM HANDLER ====================
document.addEventListener("DOMContentLoaded", () => {
  console.log("📋 Registrasi page loaded");

  const form = document.getElementById("registrasiForm");
  if (form) {
    form.addEventListener("submit", handleRegistrasiSubmit);
  }

  // Enforce digits-only on pengalaman input
  const pengalamanInput = document.querySelector('input[name="pengalaman"]');
  if (pengalamanInput) {
    pengalamanInput.addEventListener("keydown", (e) => {
      // Allow: backspace, delete, tab, escape, enter
      if ([46, 8, 9, 27, 13].indexOf(e.keyCode) !== -1 ||
          // Allow: Ctrl+A, Ctrl+C, Ctrl+V, Ctrl+X
          (e.ctrlKey === true || e.metaKey === true) ||
          // Allow: home, end, left, right
          (e.keyCode >= 35 && e.keyCode <= 40)) {
               return;
      }
      // Ensure that e.key is a number (0-9) and prevent other keys (like minus, plus, e, dots)
      if ((e.shiftKey || (e.keyCode < 48 || e.keyCode > 57)) && (e.keyCode < 96 || e.keyCode > 105)) {
          e.preventDefault();
      }
    });

    // Strip non-digits just in case (e.g. paste)
    pengalamanInput.addEventListener("input", (e) => {
      e.target.value = e.target.value.replace(/[^0-9]/g, '');
    });
  }
});

async function handleRegistrasiSubmit(e) {
  e.preventDefault();
  console.log("📤 Form submitted");

  const form = e.target;
  const submitBtn = form.querySelector('button[type="submit"]');

  try {
    submitBtn.disabled = true;
    submitBtn.textContent = "Sedang Daftar...";

    const formData = new FormData(form);

    // Gabungkan keahlian terpilih (karena bisa pilih lebih dari satu keahlian menggunakan checkbox)
    const selectedSkills = formData.getAll("keahlian");
    const indexLainnya = selectedSkills.indexOf("Lainnya");
    if (indexLainnya !== -1) {
      const keahlianLainnyaText = document.getElementById("keahlianLainnya")?.value.trim() || "";
      if (keahlianLainnyaText) {
        selectedSkills[indexLainnya] = keahlianLainnyaText;
      } else {
        selectedSkills.splice(indexLainnya, 1);
      }
    }
    formData.set("keahlian", selectedSkills.join(", "));

    // Debug — pastikan semua nilai terkirim
    console.log("nama:", formData.get("nama"));
    console.log("telepon:", formData.get("telepon"));
    console.log("tanggal_lahir:", formData.get("tanggal_lahir"));
    console.log("keahlian:", formData.get("keahlian"));
    console.log("pengalaman:", formData.get("pengalaman"));
    console.log("deskripsi:", formData.get("deskripsi"));
    console.log("penempatan:", formData.get("penempatan"));

    // Pastikan pengalaman terkirim sebagai angka (bukan string kosong)
    const pengalamanRaw = formData.get("pengalaman");
    const pengalamanVal = parseInt(pengalamanRaw, 10);
    formData.set("pengalaman", isNaN(pengalamanVal) ? 0 : pengalamanVal);

    // Validasi foto
    const fotoFile = formData.get("foto_badan");
    if (!fotoFile || fotoFile.size === 0) {
      throw new Error("Foto wajib diunggah");
    }

    console.log("📸 Foto:", fotoFile.name, "Size:", fotoFile.size);

    // Submit ke API
    const response = await fetch("api/add-registrasi.php", {
      method: "POST",
      body: formData,
    });

    const result = await response.json();
    console.log("✅ API Response:", result);

    if (!response.ok) {
      throw new Error(result.message || "Gagal registrasi");
    }

    // Render Google-style success screen replacing form content
    const nameVal = formData.get("nama") || "Mitra";
    const phoneVal = formData.get("telepon") || "";
    
    // Hide steps indicator row
    const stepsRow = document.querySelector(".steps-row-premium");
    if (stepsRow) stepsRow.style.display = "none";
    
    // Replace form-card HTML
    const formCard = document.querySelector(".form-card");
    if (formCard) {
      formCard.innerHTML = `
        <div class="success-screen-container" style="text-align: center; padding: 20px 10px; animation: fadeIn 0.6s cubic-bezier(0.4, 0, 0.2, 1); display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 24px;">
          <!-- Centered Success Mark -->
          <div class="success-icon-wrap" style="width: 80px; height: 80px; border-radius: 50%; background: #E6F7F6; display: flex; align-items: center; justify-content: center; color: var(--primary); margin-bottom: 8px; box-shadow: 0 4px 14px rgba(0, 95, 89, 0.1);">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" width="40" height="40">
              <polyline points="20 6 9 17 4 12"></polyline>
            </svg>
          </div>
          
          <div style="display: flex; flex-direction: column; gap: 8px;">
            <h2 style="font-family: 'Plus Jakarta Sans', sans-serif; font-size: 24px; font-weight: 700; color: var(--primary); letter-spacing: -0.5px;">Registrasi Berhasil!</h2>
            <p style="font-size: 16px; font-weight: 600; color: var(--secondary);">Selamat bergabung di Mozena-Agency, <span style="color: var(--primary-mid);">${nameVal}</span>.</p>
          </div>
          
          <p style="font-size: 13.5px; color: var(--text-body); line-height: 1.6; max-width: 480px; margin: 0 auto; text-align: center;">
            Data pendaftaran Anda telah tersimpan dengan aman dan saat ini sedang dalam antrean verifikasi oleh tim admin kami. Kami akan menghubungi Anda kembali melalui nomor WhatsApp <strong>${phoneVal}</strong> dalam waktu maksimal 24 jam untuk verifikasi dokumen pendukung.
          </p>
          
          <div style="width: 100%; max-width: 320px; height: 4px; background: #E5E7EB; border-radius: 2px; overflow: hidden; margin-top: 10px; position: relative;">
            <div id="countdownProgress" style="width: 100%; height: 100%; background: var(--primary); transition: width 8s linear; width: 0%;"></div>
          </div>
          <span style="font-size: 12px; color: var(--text-muted);">Mengarahkan kembali ke Beranda dalam <span id="countdownText">8</span> detik...</span>
          
          <div style="display: flex; gap: 12px; margin-top: 12px; width: 100%; justify-content: center; flex-wrap: wrap;">
            <a href="index.html" class="btn-prev-wizard" style="text-decoration: none; padding: 12px 24px; font-size: 13px; font-weight: 700;">Ke Beranda</a>
            <a href="katalog.html" class="btn-next-wizard" style="text-decoration: none; padding: 12px 24px; font-size: 13px; font-weight: 700;">Lihat Katalog</a>
          </div>
        </div>
      `;
      
      // Animate progress bar width expansion
      setTimeout(() => {
        const progressBar = document.getElementById("countdownProgress");
        if (progressBar) progressBar.style.width = "100%";
      }, 50);

      // Trigger countdown timer
      let timeLeft = 8;
      const countdownInterval = setInterval(() => {
        timeLeft--;
        const countdownText = document.getElementById("countdownText");
        if (countdownText) countdownText.textContent = timeLeft;
        if (timeLeft <= 0) {
          clearInterval(countdownInterval);
          window.location.href = "index.html";
        }
      }, 1000);
      
      // Scroll form card into view smoothly
      formCard.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  } catch (error) {
    console.error("❌ Error:", error);
    showAlert("Registrasi Gagal: " + error.message, "error");
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = "Kirim Pendaftaran →";
  }
}

// ==================== ALERT ====================
function showAlert(message, type = "error") {
  const el = document.getElementById("formAlert");
  if (el) {
    el.textContent = message;
    el.className = "alert alert-" + type + " show";
    el.style.display = "flex";
    el.scrollIntoView({ behavior: "smooth", block: "center" });
  } else {
    const toast = document.createElement("div");
    toast.style.cssText = `
      position: fixed;
      top: 20px;
      right: 20px;
      padding: 14px 20px;
      border-radius: 8px;
      background: ${type === "success" ? "#10b981" : "#ef4444"};
      color: white;
      font-weight: 600;
      font-size: 13.5px;
      z-index: 10000;
      box-shadow: 0 4px 12px rgba(0,0,0,0.15);
      max-width: 400px;
      animation: slideIn 0.3s ease-out;
    `;
    toast.textContent = message;
    document.body.appendChild(toast);
    setTimeout(() => {
      toast.style.animation = "slideOut 0.3s ease-out";
      setTimeout(() => toast.remove(), 300);
    }, 5000);
  }
}

// ==================== ANIMASI ====================
if (!document.querySelector("style[data-registrasi-animations]")) {
  const style = document.createElement("style");
  style.setAttribute("data-registrasi-animations", "1");
  style.textContent = `
    @keyframes slideIn {
      from { transform: translateX(400px); opacity: 0; }
      to   { transform: translateX(0);     opacity: 1; }
    }
    @keyframes slideOut {
      from { transform: translateX(0);     opacity: 1; }
      to   { transform: translateX(400px); opacity: 0; }
    }
  `;
  document.head.appendChild(style);
}
