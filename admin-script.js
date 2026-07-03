/* ════════════════════════════════════════════
   ADMIN SCRIPT — PT. Mozena Bintang Indonesia
   ════════════════════════════════════════════ */

const API_URL = "api/";
const ADMIN_KEY = "?admin=true";

/*
 * BASE_URL: path ke root project (tempat folder uploads/ berada).
 * Sesuaikan jika project tidak ada di /ART/.
 * Contoh: "" jika di root, "/ART/" jika di subfolder /ART/
 */
const BASE_URL = "/ART/";

/* ─── STATE ─── */
let allArtData = [];
let filteredData = [];
let currentSkillFilter = "";
let currentPage = 1;
const PAGE_SIZE = 10;
let currentRegStatus = "pending";

/* ─── CROPPER STATE ─── */
let cropperInstance = null;
let currentCropTarget = ""; // "add", "edit", "settings"
let croppedAddBlob = null;
let croppedEditBlob = null;
let croppedSettingsBase64 = "";

/* ════════════════════════════════════════════
   HELPER — resolusi URL foto
   ════════════════════════════════════════════ */
function resolvePhoto(raw) {
  if (!raw) return "";
  if (raw.startsWith("http") || raw.startsWith("//")) return raw;
  if (raw.startsWith("/")) return raw;
  // path relatif dari DB, mis. "uploads/registrasi/file.jpg"
  return BASE_URL + raw;
}

/* ════════════════════════════════════════════
   SWITCH PANEL
   ════════════════════════════════════════════ */
function switchPanel(name) {
  document
    .querySelectorAll(".panel")
    .forEach((p) => p.classList.remove("active"));
  document
    .querySelectorAll(".nav-item")
    .forEach((n) => n.classList.remove("active"));

  const panel = document.getElementById("panel-" + name);
  if (panel) panel.classList.add("active");

  const navBtn = document.querySelector(`[onclick="switchPanel('${name}')"]`);
  if (navBtn) navBtn.classList.add("active");

  if (name === "manage") loadArtList();
  if (name === "history") loadHistory();
  if (name === "registrasi") loadRegistrasiList("pending");

  window.scrollTo({ top: 0, behavior: "smooth" });
}

/* ════════════════════════════════════════════
   ALERT HELPER
   ════════════════════════════════════════════ */
function showAlert(message, type, elementId) {
  const el = document.getElementById(elementId);
  if (!el) return;
  el.innerHTML = `<div class="alert alert-${type}">${message}</div>`;
  setTimeout(() => {
    el.innerHTML = "";
  }, 4000);
}

/* ════════════════════════════════════════════
   LOAD ART LIST
   ════════════════════════════════════════════ */
async function loadArtList() {
  try {
    const res = await fetch(`${API_URL}get-art.php${ADMIN_KEY}&status=aktif`);
    const result = await res.json();

    if (result.status === "success") {
      allArtData = result.data || [];
      applyFilters();
      updateStats();
    } else {
      document.getElementById("artTableBody").innerHTML =
        `<tr><td colspan="6"><div class="empty-state"><div class="empty-icon-img"><img src="img/search.png" alt="Error"></div><div class="empty-text">${result.message}</div></div></td></tr>`;
    }
  } catch (err) {
    console.error(err);
    document.getElementById("artTableBody").innerHTML =
      `<tr><td colspan="6"><div class="empty-state"><div class="empty-icon-img"><img src="img/search.png" alt="Error"></div><div class="empty-text">Gagal menghubungi API</div></div></td></tr>`;
  }
}

/* ─── UPDATE STATS ─── */
async function updateStats() {
  const totalCount = allArtData.length;
  const statTotal = document.getElementById("statTotal");
  if (statTotal) statTotal.textContent = totalCount;
  const statTersedia = document.getElementById("statTersedia");
  if (statTersedia) statTersedia.textContent = totalCount;

  const statActiveDashboard = document.getElementById("statActiveDashboard");
  if (statActiveDashboard) {
    statActiveDashboard.textContent = totalCount.toLocaleString("id-ID");
  }

  try {
    const res = await fetch(`${API_URL}get-registrasi.php?status=pending`);
    const result = await res.json();
    const count = result.status === "success" ? (result.data || []).length : 0;
    
    const statPending = document.getElementById("statPending");
    if (statPending) statPending.textContent = count;

    const statPendingDashboard = document.getElementById("statPendingDashboard");
    if (statPendingDashboard) {
      statPendingDashboard.textContent = count;
    }

    const badge = document.getElementById("sidebarRegBadge");
    if (badge) {
      if (count > 0) {
        badge.textContent = count;
        badge.style.display = "";
      } else {
        badge.style.display = "none";
      }
    }
  } catch {
    const statPending = document.getElementById("statPending");
    if (statPending) statPending.textContent = "—";
    const statPendingDashboard = document.getElementById("statPendingDashboard");
    if (statPendingDashboard) statPendingDashboard.textContent = "—";
  }

  try {
    const res = await fetch(`${API_URL}get-history.php${ADMIN_KEY}`);
    const result = await res.json();
    const count = result.status === "success" ? (result.data || []).length : 0;
    
    const statHistory = document.getElementById("statHistory");
    if (statHistory) statHistory.textContent = count;

    const badge = document.getElementById("sidebarHistBadge");
    if (badge) {
      if (count > 0) {
        badge.textContent = count;
        badge.style.display = "";
      } else {
        badge.style.display = "none";
      }
    }
  } catch {
    const statHistory = document.getElementById("statHistory");
    if (statHistory) statHistory.textContent = "—";
  }
}

/* ─── FILTER & SEARCH ─── */
function applyFilters() {
  const query = (
    document.getElementById("searchInput")?.value || ""
  ).toLowerCase();

  filteredData = allArtData.filter((art) => {
    const matchName = !query || (art.nama || "").toLowerCase().includes(query);
    const matchSkill =
      !currentSkillFilter || (art.keahlian || "").split(',').map(s => s.trim()).includes(currentSkillFilter);
    return matchName && matchSkill;
  });

  currentPage = 1;
  renderTable();
}

function filterTable() {
  applyFilters();
}

function filterBySkill(btn, skill) {
  currentSkillFilter = skill;
  document
    .querySelectorAll("#panel-manage .filter-pill")
    .forEach((b) => b.classList.remove("active"));
  btn.classList.add("active");
  applyFilters();
}

/* ─── RENDER TABLE ─── */
function renderTable() {
  const tbody = document.getElementById("artTableBody");
  const bar = document.getElementById("paginationBar");

  if (filteredData.length === 0) {
    tbody.innerHTML = `<tr><td colspan="6"><div class="empty-state"><div class="empty-icon-img"><img src="img/search.png" alt="Search"></div><div class="empty-text">Tidak ada data yang cocok</div></div></td></tr>`;
    bar.style.display = "none";
    return;
  }

  const totalPages = Math.ceil(filteredData.length / PAGE_SIZE);
  if (currentPage > totalPages) currentPage = totalPages;

  const start = (currentPage - 1) * PAGE_SIZE;
  const slice = filteredData.slice(start, start + PAGE_SIZE);

  tbody.innerHTML = "";
  slice.forEach((art) => {
    const tr = document.createElement("tr");
    const src = resolvePhoto(art.photo_url || art.foto || art.photoUrl || "");

    const avatarHtml = src
      ? `<div class="table-avatar"><img src="${src}" alt="${art.nama}" onerror="this.parentElement.textContent='${(art.nama || "?").charAt(0).toUpperCase()}'"></div>`
      : `<div class="table-avatar">${(art.nama || "?").charAt(0).toUpperCase()}</div>`;

    tr.innerHTML = `
      <td>
        <div class="table-name-wrap">
          ${avatarHtml}
          <div>
            <div class="table-name">${art.nama || "—"}</div>
            <div class="table-sub">${art.telepon || "—"}</div>
          </div>
        </div>
      </td>
      <td><span class="skill-pill">${art.keahlian || "—"}</span></td>
      <td style="font-size:11px;color:var(--text-muted)">${art.lokasi || "—"}</td>
      <td style="font-size:11px;color:var(--text-muted)">${art.pengalaman || 0} Thn</td>
      <td><div class="status-dot"><span class="dot dot-green"></span><span style="color:var(--success);font-size:11px">Tersedia</span></div></td>
      <td>
        <div class="action-row">
          <button class="action-btn btn-edit" data-id="${art.id}" title="Edit">Edit</button>
          <button class="action-btn del btn-delete" data-id="${art.id}" title="Hapus">Hapus</button>
        </div>
      </td>`;
    tbody.appendChild(tr);
  });

  /* Pagination */
  bar.style.display = "flex";
  document.getElementById("pgInfo").textContent =
    `Menampilkan ${start + 1}–${Math.min(start + PAGE_SIZE, filteredData.length)} dari ${filteredData.length} data`;

  const pgBtns = document.getElementById("pgBtns");
  pgBtns.innerHTML = "";

  pgBtns.appendChild(
    makePgBtn("‹", currentPage > 1, () => {
      currentPage--;
      renderTable();
    }),
  );
  for (let i = 1; i <= totalPages; i++) {
    const btn = makePgBtn(i, true, () => {
      currentPage = i;
      renderTable();
    });
    if (i === currentPage) btn.classList.add("active");
    pgBtns.appendChild(btn);
  }
  pgBtns.appendChild(
    makePgBtn("›", currentPage < totalPages, () => {
      currentPage++;
      renderTable();
    }),
  );
}

function makePgBtn(label, enabled, onClick) {
  const btn = document.createElement("button");
  btn.className = "pg-btn";
  btn.textContent = label;
  btn.disabled = !enabled;
  if (enabled) btn.addEventListener("click", onClick);
  return btn;
}

/* ─── EVENT DELEGATION: Edit & Delete ART ─── */
document.addEventListener("click", (e) => {
  const editBtn = e.target.closest(".btn-edit");
  const deleteBtn = e.target.closest(".btn-delete");
  if (editBtn) editArt(editBtn.dataset.id);
  if (deleteBtn) deleteArt(deleteBtn.dataset.id);
});

/* ════════════════════════════════════════════
   TAMBAH DATA
   ════════════════════════════════════════════ */
document.getElementById("addArtForm")?.addEventListener("submit", async (e) => {
  e.preventDefault();

  const fd = new FormData();
  fd.append("nama", document.getElementById("addNama").value);
  const addKeahlianSelect = document.getElementById("addKeahlian");
  const selectedSkills = Array.from(addKeahlianSelect.selectedOptions).map(opt => opt.value);
  fd.append("keahlian", selectedSkills.join(", "));
  fd.append("lokasi", document.getElementById("addLokasi").value);
  fd.append("deskripsi", document.getElementById("addDeskripsi").value);
  fd.append("telepon", document.getElementById("addTelepon").value);
  const addExp = parseInt(document.getElementById("addPengalaman").value, 10);
  fd.append("pengalaman", isNaN(addExp) ? 0 : addExp);
  fd.append("tanggal_lahir", document.getElementById("addTanggalLahir").value);

  fd.append("verify_ktp", document.getElementById("addVerifyKtp").checked ? "1" : "0");
  fd.append("verify_skck", document.getElementById("addVerifySkck").checked ? "1" : "0");
  fd.append("skck_expired", document.getElementById("addSkckExpired").value);
  fd.append("verify_sertifikat", document.getElementById("addVerifySertifikat").checked ? "1" : "0");
  fd.append("sertifikat_nama", document.getElementById("addSertifikatNama").value);
  fd.append("verify_kesehatan", document.getElementById("addVerifyKesehatan").checked ? "1" : "0");

  if (croppedAddBlob) {
    fd.append("photo", croppedAddBlob, "cropped_photo.png");
  } else {
    const file = document.getElementById("addPhotoFile").files[0];
    if (file) fd.append("photo", file);
  }
  fd.append("admin_name", localStorage.getItem("admin_name") || "Budi Santoso");

  try {
    const res = await fetch(`${API_URL}add-art.php${ADMIN_KEY}`, {
      method: "POST",
      body: fd,
    });
    const result = await res.json();

    if (result.status === "success") {
      showAlert("Data berhasil ditambahkan", "success", "addAlert");
      document.getElementById("addArtForm").reset();
      clearAddPhoto();
      setTimeout(() => switchPanel("manage"), 1500);
    } else {
      showAlert(result.message, "error", "addAlert");
    }
  } catch (err) {
    console.error(err);
    showAlert("Gagal menambah data", "error", "addAlert");
  }
});

/* ════════════════════════════════════════════
   DELETE ART
   ════════════════════════════════════════════ */
async function deleteArt(id) {
  if (!confirm("Yakin ingin menghapus data ini?")) return;

  try {
    const res = await fetch(`${API_URL}delete-art.php${ADMIN_KEY}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: parseInt(id), admin_name: localStorage.getItem("admin_name") || "Budi Santoso" }),
    });
    const result = await res.json();

    if (result.status === "success") {
      showAlert("Data berhasil dihapus", "success", "manageAlert");
      loadArtList();
    } else {
      showAlert(result.message, "error", "manageAlert");
    }
  } catch (err) {
    console.error(err);
    showAlert("Gagal menghapus data", "error", "manageAlert");
  }
}

/* ════════════════════════════════════════════
   EDIT ART
   ════════════════════════════════════════════ */
async function editArt(id) {
  try {
    const res = await fetch(`${API_URL}get-art.php${ADMIN_KEY}&id=${id}`);
    const result = await res.json();

    if (result.status === "success" && result.data.length > 0) {
      const art = result.data[0];
      document.getElementById("editId").value = art.id || "";
      document.getElementById("editNama").value = art.nama || "";
      const editKeahlianSelect = document.getElementById("editKeahlian");
      if (editKeahlianSelect) {
        const skillsArray = (art.keahlian || "").split(',').map(s => s.trim());
        Array.from(editKeahlianSelect.options).forEach(opt => {
          opt.selected = skillsArray.includes(opt.value);
        });
      }
      document.getElementById("editLokasi").value = art.lokasi || "";
      document.getElementById("editDeskripsi").value = art.deskripsi || "";
      document.getElementById("editTelepon").value = art.telepon || "";
      document.getElementById("editPengalaman").value = art.pengalaman || 0;
      document.getElementById("editTanggalLahir").value = art.tanggal_lahir || "";
      document.getElementById("editPhotoFile").dataset.oldPhoto =
        art.photo_url || "";

      // Populate verification and work history columns
      document.getElementById("editVerifyKtp").checked = parseInt(art.verify_ktp) === 1;
      document.getElementById("editVerifyKesehatan").checked = parseInt(art.verify_kesehatan) === 1;
      document.getElementById("editVerifySkck").checked = parseInt(art.verify_skck) === 1;
      document.getElementById("editSkckExpired").value = art.skck_expired || "2027";
      document.getElementById("editVerifySertifikat").checked = parseInt(art.verify_sertifikat) === 1;
      document.getElementById("editSertifikatNama").value = art.sertifikat_nama || "Sertifikat Pelatihan";

      const photoSrc = resolvePhoto(art.photo_url || "");
      if (photoSrc) {
        document.getElementById("editPhotoPreviewImg").src = photoSrc;
        document.getElementById("editPhotoPreview").style.display = "block";
      } else {
        document.getElementById("editPhotoPreview").style.display = "none";
      }

      openEditModal();
    }
  } catch (err) {
    console.error(err);
    showAlert("Gagal memuat data", "error", "manageAlert");
  }
}

document
  .getElementById("editArtForm")
  ?.addEventListener("submit", async (e) => {
    e.preventDefault();

    const fd = new FormData();
    fd.append("id", document.getElementById("editId").value);
    fd.append("nama", document.getElementById("editNama").value);
    const editKeahlianSelect = document.getElementById("editKeahlian");
    const editSelectedSkills = Array.from(editKeahlianSelect.selectedOptions).map(opt => opt.value);
    fd.append("keahlian", editSelectedSkills.join(", "));
    fd.append("lokasi", document.getElementById("editLokasi").value);
    fd.append("deskripsi", document.getElementById("editDeskripsi").value);
    fd.append("telepon", document.getElementById("editTelepon").value);
    const editExp = parseInt(document.getElementById("editPengalaman").value, 10);
    fd.append("pengalaman", isNaN(editExp) ? 0 : editExp);
    fd.append("tanggal_lahir", document.getElementById("editTanggalLahir").value);
    fd.append(
      "old_photo",
      document.getElementById("editPhotoFile").dataset.oldPhoto || "",
    );

    fd.append("verify_ktp", document.getElementById("editVerifyKtp").checked ? "1" : "0");
    fd.append("verify_skck", document.getElementById("editVerifySkck").checked ? "1" : "0");
    fd.append("skck_expired", document.getElementById("editSkckExpired").value);
    fd.append("verify_sertifikat", document.getElementById("editVerifySertifikat").checked ? "1" : "0");
    fd.append("sertifikat_nama", document.getElementById("editSertifikatNama").value);
    fd.append("verify_kesehatan", document.getElementById("editVerifyKesehatan").checked ? "1" : "0");

    if (croppedEditBlob) {
      fd.append("photo", croppedEditBlob, "cropped_photo.png");
    } else {
      const file = document.getElementById("editPhotoFile").files[0];
      if (file) fd.append("photo", file);
    }
    fd.append("admin_name", localStorage.getItem("admin_name") || "Budi Santoso");

    try {
      const res = await fetch(`${API_URL}update-art.php${ADMIN_KEY}`, {
        method: "POST",
        body: fd,
      });
      const result = await res.json();

      if (result.status === "success") {
        showAlert("Data berhasil diperbarui", "success", "manageAlert");
        closeEditModal();
        loadArtList();
      } else {
        showAlert(result.message, "error", "editAlert");
      }
    } catch (err) {
      console.error(err);
      showAlert("Gagal memperbarui data", "error", "editAlert");
    }
  });

/* ─── MODAL ─── */
function openEditModal() {
  document.getElementById("editModal").classList.add("open");
}
function closeEditModal() {
  document.getElementById("editModal").classList.remove("open");
}
document.getElementById("editModal")?.addEventListener("click", (e) => {
  if (e.target === document.getElementById("editModal")) closeEditModal();
});

document.getElementById("settingsModal")?.addEventListener("click", (e) => {
  if (e.target === document.getElementById("settingsModal")) closeSettingsModal();
});

/* ════════════════════════════════════════════
   PHOTO PREVIEW
   ════════════════════════════════════════════ */
function setupPhotoPreview(inputId, previewId, imgId) {
  const input = document.getElementById(inputId);
  if (!input) return;
  input.addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (!file) return;
    
    if (inputId === "addPhotoFile") {
      currentCropTarget = "add";
    } else if (inputId === "editPhotoFile") {
      currentCropTarget = "edit";
    } else if (inputId === "settingsPhotoFile") {
      currentCropTarget = "settings";
    }
    
    const reader = new FileReader();
    reader.onload = (ev) => {
      openCropperModal(ev.target.result);
    };
    reader.readAsDataURL(file);
  });
}

function openCropperModal(imageSrc) {
  const modal = document.getElementById("cropperModal");
  const image = document.getElementById("cropperImage");
  if (!modal || !image) return;
  
  image.src = imageSrc;
  modal.classList.add("open");
  
  if (cropperInstance) {
    cropperInstance.destroy();
  }
  
  cropperInstance = new Cropper(image, {
    aspectRatio: 1,
    viewMode: 1,
    autoCropArea: 1,
    responsive: true,
  });
}

function closeCropperModal() {
  const modal = document.getElementById("cropperModal");
  if (modal) {
    modal.classList.remove("open");
  }
  if (cropperInstance) {
    cropperInstance.destroy();
    cropperInstance = null;
  }
  
  if (currentCropTarget === "add") {
    document.getElementById("addPhotoFile").value = "";
  } else if (currentCropTarget === "edit") {
    document.getElementById("editPhotoFile").value = "";
  } else if (currentCropTarget === "settings") {
    document.getElementById("settingsPhotoFile").value = "";
  }
}

function applyCrop() {
  if (!cropperInstance) return;
  const canvas = cropperInstance.getCroppedCanvas({
    width: 300,
    height: 300
  });
  
  if (currentCropTarget === "settings") {
    croppedSettingsBase64 = canvas.toDataURL("image/png");
    const preview = document.getElementById("settingsPhotoPreview");
    const previewImg = document.getElementById("settingsPhotoPreviewImg");
    if (previewImg) previewImg.src = croppedSettingsBase64;
    if (preview) preview.style.display = "block";
  } else if (currentCropTarget === "add") {
    canvas.toBlob((blob) => {
      croppedAddBlob = blob;
      const preview = document.getElementById("addPhotoPreview");
      const previewImg = document.getElementById("addPhotoPreviewImg");
      if (previewImg) previewImg.src = canvas.toDataURL("image/png");
      if (preview) preview.style.display = "block";
    }, "image/png");
  } else if (currentCropTarget === "edit") {
    canvas.toBlob((blob) => {
      croppedEditBlob = blob;
      const preview = document.getElementById("editPhotoPreview");
      const previewImg = document.getElementById("editPhotoPreviewImg");
      if (previewImg) previewImg.src = canvas.toDataURL("image/png");
      if (preview) preview.style.display = "block";
    }, "image/png");
  }
  
  const modal = document.getElementById("cropperModal");
  if (modal) {
    modal.classList.remove("open");
  }
  cropperInstance.destroy();
  cropperInstance = null;
}

function clearAddPhoto() {
  const input = document.getElementById("addPhotoFile");
  if (input) input.value = "";
  document.getElementById("addPhotoPreview").style.display = "none";
  croppedAddBlob = null;
}

function clearEditPhoto() {
  const input = document.getElementById("editPhotoFile");
  if (input) {
    input.value = "";
    input.dataset.oldPhoto = "";
  }
  document.getElementById("editPhotoPreview").style.display = "none";
  croppedEditBlob = null;
}


/* ════════════════════════════════════════════
   REGISTRASI
   ════════════════════════════════════════════ */
/* ─── HELPER MOCKUP DETAILS ─── */
function getFriendlyTime(dateTimeStr) {
  if (!dateTimeStr) return "Daftar: Baru saja";
  const now = new Date();
  const registered = new Date(dateTimeStr.replace(/-/g, "/"));
  if (isNaN(registered.getTime())) return "Daftar: Baru saja";
  
  const diffMs = now - registered;
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);
  
  if (diffMins < 1) {
    return "Daftar: Baru saja";
  } else if (diffMins < 60) {
    return `Daftar: ${diffMins} menit yang lalu`;
  } else if (diffHours < 24) {
    return `Daftar: ${diffHours} jam yang lalu`;
  } else if (diffDays === 1) {
    return "Daftar: Kemarin";
  } else {
    return `Daftar: ${diffDays} hari yang lalu`;
  }
}

function getSkillBadgesHtml(keahlian) {
  if (!keahlian) return '<span class="skill-pill-reg skill-badge-other">—</span>';
  
  const skills = keahlian.split(',').map(s => s.trim());
  let badges = [];
  
  skills.forEach(skill => {
    const normalized = skill.toLowerCase();
    if (normalized.includes("suster bayi") || normalized.includes("bayi")) {
      badges.push(`<span class="skill-pill-reg skill-badge-suster">Suster Bayi</span>`);
    } else if (normalized.includes("suster balita") || normalized.includes("balita")) {
      badges.push(`<span class="skill-pill-reg skill-badge-suster">Suster Balita</span>`);
    } else if (normalized.includes("suster lansia") || normalized.includes("lansia")) {
      badges.push(`<span class="skill-pill-reg skill-badge-suster">Suster Lansia</span>`);
    } else if (normalized.includes("semi suster")) {
      badges.push(`<span class="skill-pill-reg skill-badge-suster">Semi Suster</span>`);
    } else if (normalized.includes("masak")) {
      badges.push(`<span class="skill-pill-reg skill-badge-cook">PRT Masak</span>`);
    } else if (normalized.includes("momong")) {
      badges.push(`<span class="skill-pill-reg skill-badge-prt">PRT Momong</span>`);
    } else if (normalized.includes("bersih")) {
      badges.push(`<span class="skill-pill-reg skill-badge-prt">PRT Bersih-bersih</span>`);
    } else if (normalized.includes("serabutan")) {
      badges.push(`<span class="skill-pill-reg skill-badge-prt">PRT Serabutan</span>`);
    } else {
      badges.push(`<span class="skill-pill-reg skill-badge-other">${skill}</span>`);
    }
  });
  
  return badges.join(' ');
}

function getStatusHtml(status, cv_url) {
  if (status === "pending") {
    if (cv_url) {
      return `<div class="status-dot"><span class="dot dot-amber"></span><span style="color:#D97706;font-weight:600;">Review Dokumen</span></div>`;
    } else {
      return `<div class="status-dot"><span class="dot dot-blue"></span><span style="color:#2563EB;font-weight:600;">Verifikasi HP</span></div>`;
    }
  } else if (status === "disetujui") {
    return `<div class="status-dot"><span class="dot dot-green"></span><span style="color:#059669;font-weight:600;">Disetujui</span></div>`;
  } else if (status === "ditolak") {
    return `<div class="status-dot"><span class="dot dot-red"></span><span style="color:#DC2626;font-weight:600;">Ditolak</span></div>`;
  }
  return `<div class="status-dot"><span class="dot dot-amber"></span><span style="color:var(--text-light)">${status}</span></div>`;
}

function exportDataExcel() {
  alert("Fungsi Ekspor Laporan: Mengunduh data registrasi dan analisis ke file Excel...");
}

async function loadRegistrasiList(status, btn) {
  currentRegStatus = status;

  if (btn) {
    document
      .querySelectorAll("#panel-registrasi .filter-pill")
      .forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
  }

  const container = document.getElementById("registrasiTableBody");
  if (container) {
    container.innerHTML = `<tr><td colspan="4"><div class="empty-state"><div class="loading-spinner"></div><div class="empty-text">Memuat data…</div></div></td></tr>`;
  }

  try {
    const res = await fetch(`${API_URL}get-registrasi.php?status=${status}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);

    const result = await res.json();

    if (result.status === "success") {
      window.allRegistrations = result.data || [];
      renderRegistrasi(result.data || [], status);
    } else {
      if (container)
        container.innerHTML = `<tr><td colspan="4"><div class="empty-state"><div class="empty-icon-img"><img src="img/search.png" alt="Error"></div><div class="empty-text">${result.message || "Gagal memuat data"}</div></div></td></tr>`;
    }
  } catch (err) {
    console.error("loadRegistrasiList error:", err);
    if (container)
      container.innerHTML = `<tr><td colspan="4"><div class="empty-state"><div class="empty-icon-img"><img src="img/search.png" alt="Error"></div><div class="empty-text">Gagal menghubungi API</div></div></td></tr>`;
  }
}

function renderRegistrasi(list, status) {
  const tbody = document.getElementById("registrasiTableBody");
  if (!tbody) return;

  if (!list || list.length === 0) {
    tbody.innerHTML = `<tr><td colspan="4"><div class="empty-state"><div class="empty-icon-img"><img src="img/search.png" alt="No Data"></div><div class="empty-text">Tidak ada data ${status}</div></div></td></tr>`;
    return;
  }

  tbody.innerHTML = "";
  list.forEach((reg) => {
    const tr = document.createElement("tr");

    const fotoRaw = reg.foto_badan || reg.foto || "";
    const foto = resolvePhoto(fotoRaw);
    const initial = (reg.nama || "?").charAt(0).toUpperCase();

    const avatarHtml = foto
      ? `<div class="table-avatar"><img src="${foto}" alt="${reg.nama}" onerror="this.parentElement.textContent='${initial}'"></div>`
      : `<div class="table-avatar">${initial}</div>`;

    const friendlyTime = getFriendlyTime(reg.created_at);
    const skillBadges = getSkillBadgesHtml(reg.keahlian);
    const statusHtml = getStatusHtml(reg.status || status, reg.cv_url);

    let actionButtons = "";
    if (status === "pending") {
      actionButtons = `
        <div class="action-row" style="justify-content: flex-start; gap: 8px;">
          <button class="action-btn" onclick="showRegistrasiDetail(${reg.id})" title="Detail" style="background:#EBF1FA;color:#1A3F70;border:1.5px solid #CBECE8; width: auto; padding: 0 10px; font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.5px;">Detail</button>
          <button class="action-btn btn-reject" onclick="rejectRegistrasi(${reg.id})" title="Tolak" style="width: auto; padding: 0 10px; font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.5px;">Tolak</button>
          <button class="action-btn btn-approve" onclick="approveRegistrasi(${reg.id})" title="Setuju" style="width: auto; padding: 0 10px; font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.5px;">Setuju</button>
        </div>`;
    } else {
      actionButtons = `
        <div class="action-row" style="justify-content: flex-start; gap: 8px;">
          <button class="action-btn" onclick="showRegistrasiDetail(${reg.id})" title="Detail" style="background:#EBF1FA;color:#1A3F70;border:1.5px solid #CBECE8; width: auto; padding: 0 10px; font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.5px;">Detail</button>
          <button class="action-btn btn-delete-perm" onclick="deleteRegistrasiPermanent(${reg.id})" title="Hapus Permanen" style="width: auto; padding: 0 10px; font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.5px;">Hapus</button>
        </div>`;
    }

    tr.innerHTML = `
      <td>
        <div class="table-name-wrap">
          ${avatarHtml}
          <div>
            <div class="table-name">${reg.nama || "—"}</div>
            <div class="table-sub">${friendlyTime}</div>
          </div>
        </div>
      </td>
      <td>${skillBadges}</td>
      <td>${statusHtml}</td>
      <td>${actionButtons}</td>
    `;
    tbody.appendChild(tr);
  });
}

/* ─── APPROVE (pending → disetujui) ─── */
function approveRegistrasi(id) {
  const reg = (window.allRegistrations || []).find(r => r.id === parseInt(id));
  
  document.getElementById("approveRegId").value = id;
  
  // Reset checkboxes to checked
  document.getElementById("appVerifyKtp").checked = true;
  document.getElementById("appVerifyKesehatan").checked = true;
  document.getElementById("appVerifySkck").checked = true;
  document.getElementById("appVerifySertifikat").checked = true;
  
  // Set defaults
  document.getElementById("appSkckExpired").value = "2027";
  
  // Prefill certificate based on skill
  let defaultCert = "Sertifikat Pelatihan Tata Graha";
  if (reg) {
    const skillLower = (reg.keahlian || "").toLowerCase();
    if (skillLower.includes("suster") || skillLower.includes("nanny") || skillLower.includes("bayi") || skillLower.includes("balita") || skillLower.includes("lansia") || skillLower.includes("momong")) {
      defaultCert = "Sertifikat Pelatihan Nanny";
    }
  }
  document.getElementById("appSertifikatNama").value = defaultCert;
  
  document.getElementById("approveVerificationModal").classList.add("open");
}

function closeApproveVerificationModal() {
  document.getElementById("approveVerificationModal").classList.remove("open");
}

// Add click listener outside to close modal
document.getElementById("approveVerificationModal")?.addEventListener("click", (e) => {
  if (e.target === document.getElementById("approveVerificationModal")) closeApproveVerificationModal();
});

async function submitApproveVerification(e) {
  e.preventDefault();
  const id = document.getElementById("approveRegId").value;
  
  try {
    const fd = new FormData();
    fd.append("id", id);
    fd.append("admin_name", localStorage.getItem("admin_name") || "Budi Santoso");
    
    fd.append("verify_ktp", document.getElementById("appVerifyKtp").checked ? "1" : "0");
    fd.append("verify_skck", document.getElementById("appVerifySkck").checked ? "1" : "0");
    fd.append("skck_expired", document.getElementById("appSkckExpired").value);
    fd.append("verify_sertifikat", document.getElementById("appVerifySertifikat").checked ? "1" : "0");
    fd.append("sertifikat_nama", document.getElementById("appSertifikatNama").value);
    fd.append("verify_kesehatan", document.getElementById("appVerifyKesehatan").checked ? "1" : "0");

    const res = await fetch(`${API_URL}approve-registrasi.php`, {
      method: "POST",
      body: fd,
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);

    const result = await res.json();
    if (result.status === "success") {
      showAlert(
        "Pendaftar berhasil disetujui dan masuk katalog",
        "success",
        "registrasiAlert",
      );
      closeApproveVerificationModal();
      loadRegistrasiList(currentRegStatus);
      updateStats();
    } else {
      showAlert(
        result.message || "Gagal menyetujui",
        "error",
        "registrasiAlert",
      );
    }
  } catch (err) {
    console.error(err);
    showAlert("Gagal menyetujui pendaftar", "error", "registrasiAlert");
  }
}

/* ─── REJECT (pending → ditolak) ─── */
async function rejectRegistrasi(id) {
  if (!confirm("Tolak pendaftar ini?")) return;
  try {
    const fd = new FormData();
    fd.append("id", id);
    /* keterangan kosong, boleh diisi nanti */
    fd.append("keterangan", "");

    const res = await fetch(`${API_URL}reject-registrasi.php`, {
      method: "POST",
      body: fd,
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);

    const result = await res.json();
    if (result.status === "success") {
      showAlert("Pendaftar berhasil ditolak", "success", "registrasiAlert");
      loadRegistrasiList(currentRegStatus);
      updateStats();
    } else {
      showAlert(result.message || "Gagal menolak", "error", "registrasiAlert");
    }
  } catch (err) {
    console.error(err);
    showAlert("Gagal menolak pendaftar", "error", "registrasiAlert");
  }
}

/* ─── DELETE PERMANEN (disetujui / ditolak) ─── */
async function deleteRegistrasiPermanent(id) {
  if (!confirm("Hapus permanen data ini? Tindakan tidak bisa dibatalkan."))
    return;
  try {
    const fd = new FormData();
    fd.append("id", id);

    const res = await fetch(`${API_URL}delete-registrasi.php`, {
      method: "POST",
      body: fd,
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);

    const result = await res.json();
    if (result.status === "success") {
      showAlert("Data berhasil dihapus", "success", "registrasiAlert");
      loadRegistrasiList(currentRegStatus);
      updateStats();
    } else {
      showAlert(
        result.message || "Gagal menghapus",
        "error",
        "registrasiAlert",
      );
    }
  } catch (err) {
    console.error(err);
    showAlert("Gagal menghapus data", "error", "registrasiAlert");
  }
}

/* ─── DETAIL REGISTRASI MODAL HANDLERS ─── */
window.showRegistrasiDetail = function(id) {
  const reg = (window.allRegistrations || []).find(r => r.id === parseInt(id));
  if (!reg) return;

  const modal = document.getElementById("regDetailModal");
  if (!modal) return;

  // Foto/Avatar
  const fotoUrl = resolvePhoto(reg.foto_badan || reg.foto || "");
  const mFoto = document.getElementById("regDetailFoto");
  const mInisial = document.getElementById("regDetailInisial");
  const initial = (reg.nama || "?").charAt(0).toUpperCase();

  if (mFoto && mInisial) {
    if (fotoUrl) {
      mFoto.src = fotoUrl;
      mFoto.style.display = "block";
      mFoto.onerror = () => {
        mFoto.style.display = "none";
        mInisial.style.display = "";
      };
      mInisial.style.display = "none";
    } else {
      mFoto.style.display = "none";
      mInisial.style.display = "";
      mInisial.textContent = initial;
    }
  }

  // Set text values
  document.getElementById("regDetailNama").textContent = reg.nama || "—";
  const keahlianWrap = document.getElementById("regDetailKeahlianWrap");
  if (keahlianWrap) {
    keahlianWrap.innerHTML = getSkillBadgesHtml(reg.keahlian);
  }
  document.getElementById("regDetailStatus").innerHTML = getStatusHtml(reg.status, reg.cv_url);
  document.getElementById("regDetailWaktu").textContent = reg.created_at || "—";
  document.getElementById("regDetailTelepon").textContent = reg.telepon || "—";
  document.getElementById("regDetailPenempatan").textContent = reg.penempatan || "—";
  const expVal = parseInt(reg.pengalaman) || 0;
  document.getElementById("regDetailPengalamanTahun").textContent = expVal > 0 ? expVal + " Tahun Pengalaman Kerja" : "Tenaga Kerja Baru (Tanpa Pengalaman)";
  
  // Age / birthdate calculation
  const tglLahir = reg.tanggal_lahir || "";
  const age = getAge(tglLahir);
  const umurEl = document.getElementById("regDetailUmur");
  if (umurEl) {
    umurEl.textContent = tglLahir ? `${tglLahir} (${age} Tahun)` : "—";
  }

  document.getElementById("regDetailDeskripsi").textContent = reg.deskripsi_pengalaman || reg.deskripsi || "Tidak ada deskripsi pengalaman.";

  // CV link
  const cvSection = document.getElementById("regDetailCvSection");
  const cvLink = document.getElementById("regDetailCvLink");
  if (cvSection && cvLink) {
    if (reg.cv_url) {
      cvLink.href = resolvePhoto(reg.cv_url);
      cvSection.style.display = "block";
    } else {
      cvSection.style.display = "none";
    }
  }

  // WA button
  let waNum = reg.telepon ? "62" + reg.telepon.replace(/^0+/, "").replace(/\D/g, "") : "";
  let waBtnHtml = "";
  if (waNum) {
    waBtnHtml = `<a href="https://wa.me/${waNum}?text=${encodeURIComponent("Halo " + reg.nama + ", saya admin PT. Mozena Bintang Indonesia ingin menghubungi Anda terkait pendaftaran Anda.")}" target="_blank" class="btn" style="background:#25D366;color:#fff;flex:none;"><img src="img/whatsapp.svg" alt="WhatsApp" style="width: 16px; height: 16px; margin-right: 6px; vertical-align: middle;" /> Hubungi Calon</a>`;
  }

  // Modal actions (Buttons at the bottom)
  const actionsWrap = document.getElementById("regDetailModalActions");
  if (actionsWrap) {
    if (reg.status === "pending") {
      actionsWrap.innerHTML = `
        ${waBtnHtml}
        <button class="btn btn-outline" onclick="rejectRegistrasi(${reg.id}); closeRegDetailModal();" style="border-color:#F87171;color:#EF4444;">Tolak</button>
        <button class="btn btn-primary" onclick="approveRegistrasi(${reg.id}); closeRegDetailModal();">Setujui Pendaftaran</button>
      `;
    } else {
      actionsWrap.innerHTML = `
        ${waBtnHtml}
        <button class="btn btn-outline" onclick="closeRegDetailModal()">Tutup</button>
      `;
    }
  }

  modal.classList.add("open");
};

window.closeRegDetailModal = function() {
  const modal = document.getElementById("regDetailModal");
  if (modal) modal.classList.remove("open");
};

// Listen click outside modal
document.getElementById("regDetailModal")?.addEventListener("click", (e) => {
  if (e.target === document.getElementById("regDetailModal")) closeRegDetailModal();
});

/* ════════════════════════════════════════════
   HISTORY
   ════════════════════════════════════════════ */
async function loadHistory() {
  const tbody = document.getElementById("historyBody");

  if (!tbody) {
    console.error("❌ historyBody tidak ditemukan");
    return;
  }

  tbody.innerHTML = `
    <tr>
      <td colspan="6">
        <div class="empty-state">
          <div class="loading-spinner"></div>
          <div class="empty-text">Memuat riwayat…</div>
        </div>
      </td>
    </tr>`;

  try {
    console.log(
      "📡 Load history dari:",
      `${API_URL}get-history.php${ADMIN_KEY}`,
    );

    const res = await fetch(`${API_URL}get-history.php${ADMIN_KEY}`);

    console.log("📥 Status:", res.status);

    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }

    const result = await res.json();

    console.log("📋 Response history:", result);

    if (result.status === "success") {
      renderHistory(result.data || []);

      const count = (result.data || []).length;

      const statEl = document.getElementById("statHistory");
      if (statEl) statEl.textContent = count;

      const badge = document.getElementById("sidebarHistBadge");
      if (badge) {
        if (count > 0) {
          badge.textContent = count;
          badge.style.display = "inline-flex";
        } else {
          badge.style.display = "none";
        }
      }
    } else {
      tbody.innerHTML = `
        <tr>
          <td colspan="6">
            <div class="empty-state">
              <div class="empty-icon-img"><img src="img/search.png" alt="Error"></div>
              <div class="empty-text">
                ${result.message || "Gagal memuat riwayat"}
              </div>
            </div>
          </td>
        </tr>`;
    }
  } catch (err) {
    console.error("❌ loadHistory error:", err);

    tbody.innerHTML = `
      <tr>
        <td colspan="6">
          <div class="empty-state">
            <div class="empty-icon-img"><img src="img/search.png" alt="Error"></div>
            <div class="empty-text">
              Gagal menghubungi API riwayat
            </div>
          </div>
        </td>
      </tr>`;
  }
}

function renderHistory(list) {
  const tbody = document.getElementById("historyBody");

  if (!tbody) return;

  console.log("🧾 Data history:", list);

  if (!Array.isArray(list) || list.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="6">
          <div class="empty-state">
            <div class="empty-icon-img"><img src="img/search.png" alt="No Data"></div>
            <div class="empty-text">Belum ada riwayat</div>
          </div>
        </td>
      </tr>`;
    return;
  }

  tbody.innerHTML = "";

  list.forEach((item, index) => {
    const tr = document.createElement("tr");

    /* ===== FORMAT TANGGAL ===== */
    let formattedDate = "—";

    if (item.changed_at) {
      const dt = new Date(item.changed_at);

      if (!isNaN(dt.getTime())) {
        formattedDate = dt.toLocaleString("id-ID", {
          day: "2-digit",
          month: "2-digit",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        });
      } else {
        formattedDate = item.changed_at;
      }
    }

    /* ===== AKSI ===== */
    let aksiClass = "";
    let aksiLabel = "";

    switch ((item.aksi || "").toLowerCase()) {
      case "insert":
        aksiClass = "insert";
        aksiLabel = "Ditambah";
        break;

      case "update":
        aksiClass = "update";
        aksiLabel = "Diubah";
        break;

      case "delete":
        aksiClass = "delete";
        aksiLabel = "Dihapus";
        break;

      case "approve_registrasi":
      case "approve":
        aksiClass = "approve";
        aksiLabel = "Disetujui";
        break;

      default:
        aksiClass = "unknown";
        aksiLabel = item.aksi || "—";
    }

    tr.innerHTML = `
      <td style="font-size:12px;color:var(--text-light)">
        ${index + 1}
      </td>

      <td style="font-weight:600">
        ${item.nama || "—"}
      </td>

      <td style="font-size:12px;color:var(--text-muted);max-width:300px;word-wrap:break-word;">
        ${item.keterangan || "—"}
      </td>

      <td style="font-size:12px;color:var(--text-muted)">
        ${item.admin_nama || "—"}
      </td>

      <td style="font-size:11px;color:var(--text-light)">
        ${formattedDate}
      </td>

      <td>
        <span class="history-action ${aksiClass}">
          ${aksiLabel}
        </span>
      </td>
    `;

    tbody.appendChild(tr);
  });
}

/* ════════════════════════════════════════════
   CLEAR HISTORY
   ════════════════════════════════════════════ */
async function clearHistory() {
  if (!confirm("Yakin ingin menghapus semua riwayat?")) return;

  try {
    const res = await fetch(`${API_URL}clear-history.php${ADMIN_KEY}`, {
      method: "POST",
    });

    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }

    const result = await res.json();

    console.log("🗑️ Clear history:", result);

    if (result.status === "success") {
      showAlert("Riwayat berhasil dihapus", "success", "historyAlert");

      loadHistory();
    } else {
      showAlert(
        result.message || "Gagal menghapus riwayat",
        "error",
        "historyAlert",
      );
    }
  } catch (err) {
    console.error("❌ clearHistory error:", err);

    showAlert("Gagal menghapus riwayat", "error", "historyAlert");
  }
}

function logoutAdmin() {
  if (confirm("Apakah Anda yakin ingin keluar?")) {
    localStorage.removeItem("admin_logged_in");
    sessionStorage.removeItem("admin_logged_in");
    window.location.href = "login.html";
  }
}

/* ─── ADMIN PROFILE SETTINGS ─── */
function loadAdminProfile() {
  console.log("🔄 loadAdminProfile called");
  try {
    const name = localStorage.getItem("admin_name") || "Budi Santoso";
    const role = localStorage.getItem("admin_role") || "Super Admin";
    const avatar = localStorage.getItem("admin_avatar") || "img/profile.png";

    const sidebarName = document.getElementById("sidebarName");
    if (sidebarName) sidebarName.textContent = name;

    const sidebarRole = document.getElementById("sidebarRole");
    if (sidebarRole) sidebarRole.textContent = role;

    const sidebarAvatar = document.getElementById("sidebarAvatar");
    if (sidebarAvatar) {
      sidebarAvatar.src = avatar;
      sidebarAvatar.setAttribute(
        "onerror",
        `this.src='https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=00A59A&color=fff'`
      );
    }
    console.log("Loaded profile:", name, role);
  } catch (err) {
    console.error("❌ Error in loadAdminProfile:", err);
  }
}

function openSettingsModal() {
  console.log("⚙️ openSettingsModal called");
  try {
    const name = localStorage.getItem("admin_name") || "Budi Santoso";
    const role = localStorage.getItem("admin_role") || "Super Admin";
    const avatar = localStorage.getItem("admin_avatar") || "";

    console.log("Current profile values:", { name, role, hasAvatar: !!avatar });

    const nameInput = document.getElementById("settingsName");
    const roleInput = document.getElementById("settingsRole");

    if (!nameInput || !roleInput) {
      console.error("❌ settingsName or settingsRole input not found in DOM!");
      return;
    }

    nameInput.value = name;
    roleInput.value = role;

    const preview = document.getElementById("settingsPhotoPreview");
    const img = document.getElementById("settingsPhotoPreviewImg");
    const fileInput = document.getElementById("settingsPhotoFile");
    
    if (fileInput) fileInput.value = "";
    
    if (avatar) {
      if (img) img.src = avatar;
      if (preview) preview.style.display = "block";
    } else {
      const sidebarAvatar = document.getElementById("sidebarAvatar");
      if (sidebarAvatar && sidebarAvatar.src && !sidebarAvatar.src.includes("profile.png") && !sidebarAvatar.src.includes("ui-avatars.com")) {
        if (img) img.src = sidebarAvatar.src;
        if (preview) preview.style.display = "block";
      } else {
        if (preview) preview.style.display = "none";
      }
    }

    const modal = document.getElementById("settingsModal");
    if (!modal) {
      console.error("❌ settingsModal overlay element not found in DOM!");
      return;
    }
    modal.classList.add("open");
    console.log("✅ settingsModal opened successfully!");
  } catch (err) {
    console.error("❌ Error in openSettingsModal:", err);
  }
}

function closeSettingsModal() {
  console.log("🔒 closeSettingsModal called");
  const modal = document.getElementById("settingsModal");
  if (modal) {
    modal.classList.remove("open");
  }
}

function clearSettingsPhoto() {
  console.log("🗑️ clearSettingsPhoto called");
  const fileInput = document.getElementById("settingsPhotoFile");
  if (fileInput) fileInput.value = "";
  const preview = document.getElementById("settingsPhotoPreview");
  if (preview) preview.style.display = "none";
  localStorage.removeItem("admin_avatar");
  croppedSettingsBase64 = "";
}

function saveAdminProfile(event) {
  event.preventDefault();
  console.log("💾 saveAdminProfile called");
  try {
    const name = document.getElementById("settingsName").value;
    const role = document.getElementById("settingsRole").value;

    localStorage.setItem("admin_name", name);
    localStorage.setItem("admin_role", role);
    console.log("Saved basic profile:", { name, role });

    if (croppedSettingsBase64) {
      localStorage.setItem("admin_avatar", croppedSettingsBase64);
      console.log("Cropped settings photo saved.");
      loadAdminProfile();
      closeSettingsModal();
      croppedSettingsBase64 = "";
    } else {
      const fileInput = document.getElementById("settingsPhotoFile");
      const file = fileInput.files[0];

      if (file) {
        console.log("Converting selected file to Base64:", file.name);
        const reader = new FileReader();
        reader.onload = function (e) {
          localStorage.setItem("admin_avatar", e.target.result);
          console.log("Photo saved successfully.");
          loadAdminProfile();
          closeSettingsModal();
        };
        reader.readAsDataURL(file);
      } else {
        console.log("No new photo selected.");
        loadAdminProfile();
        closeSettingsModal();
      }
    }
  } catch (err) {
    console.error("❌ Error in saveAdminProfile:", err);
  }
}

/* ─── LIGHTBOX MODAL HANDLERS ─── */
window.openImageLightbox = function(src) {
  const modal = document.getElementById("imageLightboxModal");
  const img = document.getElementById("imageLightboxImg");
  if (modal && img) {
    img.src = src;
    modal.style.display = "flex";
  }
};

window.closeImageLightbox = function() {
  const modal = document.getElementById("imageLightboxModal");
  if (modal) {
    modal.style.display = "none";
  }
};

/* ════════════════════════════════════════════
   INIT
   ════════════════════════════════════════════ */
document.addEventListener("DOMContentLoaded", () => {
  console.log("🚀 Admin panel initialized");
  loadAdminProfile();
  loadArtList();
  loadHistory();
  setupPhotoPreview("addPhotoFile", "addPhotoPreview", "addPhotoPreviewImg");
  setupPhotoPreview("editPhotoFile", "editPhotoPreview", "editPhotoPreviewImg");
  setupPhotoPreview("settingsPhotoFile", "settingsPhotoPreview", "settingsPhotoPreviewImg");
  switchPanel("registrasi");

  // Auto-refresh data secara berkala (setiap 15 detik) untuk mendeteksi pendaftar baru
  setInterval(() => {
    updateStats();
    const activePanel = document.querySelector(".panel.active");
    if (activePanel) {
      if (activePanel.id === "panel-registrasi") {
        const detailModal = document.getElementById("regDetailModal");
        // Jangan reload list jika admin sedang membuka detail pendaftar
        if (detailModal && !detailModal.classList.contains("open")) {
          loadRegistrasiList(currentRegStatus);
        }
      } else if (activePanel.id === "panel-manage") {
        const editModal = document.getElementById("editModal");
        // Jangan reload list jika admin sedang membuka modal edit ART
        if (editModal && !editModal.classList.contains("open")) {
          loadArtList();
        }
      }
    }
  }, 15000); // 15 detik sekali

  // Enforce digits-only on pengalaman inputs
  const enforceDigitsOnly = (inputEl) => {
    if (!inputEl) return;
    inputEl.addEventListener("keydown", (e) => {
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
    inputEl.addEventListener("input", (e) => {
      e.target.value = e.target.value.replace(/[^0-9]/g, '');
    });
  };
  enforceDigitsOnly(document.getElementById("addPengalaman"));
  enforceDigitsOnly(document.getElementById("editPengalaman"));

  // Permudah multi-select keahlian tanpa harus menekan tombol Ctrl/Cmd
  const setupToggleMultiSelect = (selectId) => {
    const selectEl = document.getElementById(selectId);
    if (!selectEl) return;
    selectEl.addEventListener("mousedown", function(e) {
      if (e.target.tagName === "OPTION") {
        e.preventDefault();
        const option = e.target;
        option.selected = !option.selected;
        selectEl.dispatchEvent(new Event("change"));
        selectEl.dispatchEvent(new Event("input"));
        selectEl.focus();
      }
    });
  };
  setupToggleMultiSelect("addKeahlian");
  setupToggleMultiSelect("editKeahlian");
});

/* ─── AGE CALCULATION HELPER ─── */
function getAge(birthDateString) {
  if (!birthDateString) return "—";
  const today = new Date();
  const birthDate = new Date(birthDateString);
  if (isNaN(birthDate.getTime())) return "—";
  let age = today.getFullYear() - birthDate.getFullYear();
  const m = today.getMonth() - birthDate.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
    age--;
  }
  return age;
}

/* ─── WA PROFILE DROPDOWN MENU ─── */
window.toggleWaProfileMenu = function(e) {
  e.stopPropagation();
  const dropdown = document.getElementById("waProfileDropdown");
  if (dropdown) {
    dropdown.classList.toggle("open");
  }
};

window.closeWaProfileMenu = function() {
  const dropdown = document.getElementById("waProfileDropdown");
  if (dropdown) {
    dropdown.classList.remove("open");
  }
};

// Close dropdown on click outside
document.addEventListener("click", function() {
  window.closeWaProfileMenu();
});
