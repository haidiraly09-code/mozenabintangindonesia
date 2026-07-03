/* ============================================================
   PT. Mozena Bintang Indonesia — script.js
   Modern Client-side Multi-criteria Filtering & Premium Cards
   ============================================================ */

console.log(
  "%c PT. Mozena Bintang Indonesia - Catalog System ",
  "background:#005F59;color:#fff;font-size:14px;font-weight:600;padding:4px 8px;border-radius:4px",
);

/* ─── STATE ─── */
let allArtData = [];
let filteredData = [];
let currentPage = 1;
const PAGE_SIZE = 6; // 3 columns grid, 6 items per page is perfect!

/* ============================================================
   LOAD DATA FROM API
   ============================================================ */
async function loadArtList() {
  const container = document.getElementById("artList");
  if (!container) return;

  showSkeletonLoading(container);

  try {
    const res = await fetch(`api/get-art.php`);
    const result = await res.json();
    if (result.status === "success") {
      allArtData = result.data || [];
      filterArtList();
    } else {
      showApiError(container, result.message);
    }
  } catch (err) {
    console.error("Fetch error:", err);
    showApiError(container, err.message);
  }
}

/* ── SKELETON LOADING ── */
function showSkeletonLoading(container) {
  container.innerHTML = "";
  for (let i = 0; i < 6; i++) {
    const sk = document.createElement("div");
    sk.className = "art-poster-card";
    sk.innerHTML = `
      <div class="card-photo-wrap" style="background:#E2E8F0; aspect-ratio:1.1; animation:pulse 1.5s infinite"></div>
      <div class="card-body">
        <div style="height:16px; background:#E2E8F0; border-radius:4px; margin-bottom:10px; width:70%; animation:pulse 1.5s infinite"></div>
        <div style="height:12px; background:#E2E8F0; border-radius:4px; margin-bottom:10px; width:40%; animation:pulse 1.5s infinite"></div>
        <div style="height:32px; background:#E2E8F0; border-radius:4px; width:100%; animation:pulse 1.5s infinite"></div>
      </div>
    `;
    container.appendChild(sk);
  }
}

/* ── ERROR ── */
function showApiError(container, msg) {
  container.innerHTML = `
    <div style="grid-column:1/-1; background:#fff; border:1px solid #FCA5A5; border-radius:12px; padding:40px; text-align:center;">
      <div style="display:inline-block; margin-bottom:12px;"><img src="img/search.png" style="width:36px; height:36px; opacity:0.35; filter:grayscale(100%);" alt="Error"/></div>
      <h3 style="font-size:16px; font-weight:700; color:#991B1B; margin-bottom:8px;">Gagal Memuat Data</h3>
      <p style="font-size:13px; color:#7F1D1D;">${msg || "Pastikan server dan database berjalan."}</p>
      <button onclick="loadArtList()" style="margin-top:16px; font-family:inherit; font-weight:600; font-size:12.5px; color:#fff; background:#005F59; border:none; border-radius:8px; padding:10px 24px; cursor:pointer;">Coba Lagi</button>
    </div>`;
}

/* ============================================================
   MAPPING HELPERS (SIMULATING PREMIUM DATA)
   ============================================================ */

// Get actual age or deterministic simulated fallback
function getAgeOrSimulated(art) {
  if (art && art.tanggal_lahir) {
    const today = new Date();
    const birthDate = new Date(art.tanggal_lahir);
    if (!isNaN(birthDate.getTime())) {
      let age = today.getFullYear() - birthDate.getFullYear();
      const m = today.getMonth() - birthDate.getMonth();
      if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
        age--;
      }
      return age;
    }
  }
  const idVal = parseInt(art ? art.id : 0) || 0;
  return 22 + (idVal * 3) % 28;
}

/* ============================================================
   MULTI-CRITERIA LOCAL FILTERING LOGIC
   ============================================================ */
function filterArtList() {
  const searchVal = (document.getElementById("searchART")?.value || "").toLowerCase();
  
  const categoryAllChecked = document.getElementById("categoryAll")?.checked;
  // Checked categories (Direct database keahlian values)
  const checkedBoxes = Array.from(document.querySelectorAll(".category-checkbox:checked")).map(el => el.value);
  
  const expVal = document.getElementById("filterExperience")?.value || "";
  const locVal = document.getElementById("filterLocation")?.value || "";

  filteredData = allArtData.filter(art => {
    // 1. Search Query
    const matchSearch = !searchVal || 
                        (art.nama || "").toLowerCase().includes(searchVal) || 
                        (art.keahlian || "").toLowerCase().includes(searchVal) || 
                        (art.deskripsi || "").toLowerCase().includes(searchVal);
    
    // 2. Kategori Checkboxes (Check if any skill of the candidate matches the selected categories)
    let matchCategory = categoryAllChecked || checkedBoxes.length === 0;
    if (!matchCategory && art.keahlian) {
      const artSkills = art.keahlian.split(',').map(s => s.trim());
      matchCategory = artSkills.some(skill => checkedBoxes.includes(skill));
    }
    
    // 3. Pengalaman
    const exp = parseInt(art.pengalaman) || 0;
    let matchExperience = true;
    if (expVal === "0") matchExperience = exp === 0;
    else if (expVal === "1-3") matchExperience = exp >= 1 && exp <= 3;
    else if (expVal === "3-5") matchExperience = exp >= 3 && exp <= 5;
    else if (expVal === "5+") matchExperience = exp >= 5;

    // 4. Lokasi
    const matchLocation = !locVal || (art.lokasi || "") === locVal;

    return matchSearch && matchCategory && matchExperience && matchLocation;
  });

  // Sort Results
  const sortVal = document.getElementById("sortDropdown")?.value || "relevant";
  if (sortVal === "experience-desc") {
    filteredData.sort((a, b) => (parseInt(b.pengalaman) || 0) - (parseInt(a.pengalaman) || 0));
  } else if (sortVal === "experience-asc") {
    filteredData.sort((a, b) => (parseInt(a.pengalaman) || 0) - (parseInt(b.pengalaman) || 0));
  } else {
    // Default: relevant (sort by candidate ID descending)
    filteredData.sort((a, b) => parseInt(b.id) - parseInt(a.id));
  }

  currentPage = 1;
  displayArtList();
}

/* ============================================================
   DISPLAY LIST & PAGINATION
   ============================================================ */
function displayArtList() {
  const container = document.getElementById("artList");
  if (!container) return;
  container.innerHTML = "";

  const totalCount = filteredData.length;
  updateResultCount(totalCount);

  if (totalCount === 0) {
    container.innerHTML = `
      <div style="grid-column:1/-1; background:#fff; border:1px solid rgba(15, 45, 89, 0.06); border-radius:12px; padding:60px 20px; text-align:center;">
        <div style="display:inline-block; margin-bottom:12px;"><img src="img/search.png" style="width:36px; height:36px; opacity:0.35; filter:grayscale(100%);" alt="Search"/></div>
        <h3 style="font-size:15px; font-weight:700; color:var(--navy); margin-bottom:8px;">Kandidat Tidak Ditemukan</h3>
        <p style="font-size:13px; color:var(--text-light);">Coba ubah kata kunci atau filter pencarian Anda.</p>
      </div>`;
    renderPagination(0);
    return;
  }

  const totalPages = Math.ceil(totalCount / PAGE_SIZE);
  if (currentPage > totalPages) currentPage = totalPages;
  if (currentPage < 1) currentPage = 1;

  const startIdx = (currentPage - 1) * PAGE_SIZE;
  const endIdx = Math.min(startIdx + PAGE_SIZE, totalCount);
  const paginatedData = filteredData.slice(startIdx, endIdx);

  paginatedData.forEach((art, i) => {
    const card = createArtCard(art, i);
    container.appendChild(card);
  });

  renderPagination(totalPages);
}

/* ── RESULT COUNT UPDATER ── */
function updateResultCount(n) {
  const el = document.getElementById("resultCount");
  if (el) el.textContent = `Menampilkan ${n} kandidat profesional siap kerja.`;
}

/* ============================================================
   CREATE ART POSTER CARD TEMPLATE
   ============================================================ */
function createArtCard(art, index = 0) {
  const card = document.createElement("div");
  card.className = "art-poster-card";
  card.style.animationDelay = `${index * 0.05}s`;

  const inisial = (art.nama || "?").charAt(0).toUpperCase();
  
  // Resolve path
  let fotoSrc = art.photo_url || art.foto || art.photoUrl || art.photo || art.foto_badan || null;
  if (fotoSrc && !fotoSrc.startsWith("http") && !fotoSrc.startsWith("data:") && !fotoSrc.startsWith("img/")) {
    fotoSrc = "/ART/" + fotoSrc;
  }

  const age = getAgeOrSimulated(art);

  // Foto HTML
  const fotoHtml = fotoSrc
    ? `<img src="${fotoSrc}" alt="${escHtml(art.nama)}" loading="lazy" onerror="this.parentNode.innerHTML='<div class=\\'initials-placeholder\\'>${inisial}</div>'">`
    : `<div class="initials-placeholder">${inisial}</div>`;

  const skillBadges = (art.keahlian || "")
    .split(",")
    .map(s => s.trim())
    .filter(Boolean)
    .map(skill => `<span class="cat-badge category">${escHtml(skill)}</span>`)
    .join("");

  card.innerHTML = `
    <!-- FOTO AREA -->
    <div class="card-photo-wrap">
      ${fotoHtml}
      <!-- Overlay Category Badges -->
      <div class="category-badges">
        ${skillBadges}
        <span class="cat-badge vetted">Vetted</span>
      </div>
    </div>

    <!-- CARD BODY -->
    <div class="card-body">
      <div class="name-row">
        <span class="card-name">${escHtml(art.nama)}, ${age}</span>
      </div>
      <div class="loc-row">
        <span class="loc-icon">📍</span>
        <span>${escHtml(art.lokasi || "Jawa Timur")}</span>
      </div>
      <p class="card-desc">${escHtml(art.deskripsi || "Kandidat ART handal siap membantu menyelesaikan pekerjaan rumah tangga Anda.")}</p>
      
      <button class="btn-profile">Lihat Profil</button>
    </div>
  `;

  // Card click to detail view
  card.addEventListener("click", () => {
    openArtDetail(art);
  });

  return card;
}



/* ── PAGINATION RENDER ── */
function renderPagination(totalPages) {
  const bar = document.getElementById("paginationBar");
  if (!bar) return;
  bar.innerHTML = "";
  if (totalPages <= 1) return;

  // Previous Button
  const prevBtn = document.createElement("button");
  prevBtn.className = "page-btn";
  prevBtn.textContent = "‹";
  prevBtn.disabled = currentPage === 1;
  prevBtn.addEventListener("click", () => {
    currentPage--;
    displayArtList();
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
  bar.appendChild(prevBtn);

  // Pages Buttons
  for (let i = 1; i <= totalPages; i++) {
    const btn = document.createElement("button");
    btn.className = "page-btn";
    if (i === currentPage) btn.classList.add("active");
    btn.textContent = i;
    btn.addEventListener("click", () => {
      currentPage = i;
      displayArtList();
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
    bar.appendChild(btn);
  }

  // Next Button
  const nextBtn = document.createElement("button");
  nextBtn.className = "page-btn";
  nextBtn.textContent = "›";
  nextBtn.disabled = currentPage === totalPages;
  nextBtn.addEventListener("click", () => {
    currentPage++;
    displayArtList();
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
  bar.appendChild(nextBtn);
}

/* ── XSS ESCAPE HELPER ── */
function escHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/* ============================================================
   REGISTRASI FORM HANDLER
   ============================================================ */
function setupFormListener() {
  const form = document.getElementById("registrasiForm");
  if (form) {
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      handleRegistrasi();
    });
  }
}

function handleRegistrasi() {
  const form = document.getElementById("registrasiForm");
  if (!form) return;
  const d = {
    nama: form.nama?.value || "",
    email: form.email?.value || "",
    telepon: form.telepon?.value || "",
    keahlian: form.keahlian?.value || "",
    pengalaman: form.pengalaman?.value || "",
    deskripsi: form.deskripsi?.value || "",
    cv_url: form.cv_url?.value || "",
    timestamp: new Date().toLocaleString("id-ID"),
  };
  
  const reg = JSON.parse(localStorage.getItem("registrations") || "[]");
  reg.push(d);
  localStorage.setItem("registrations", JSON.stringify(reg));
  showSuccessMessage();
  form.reset();
  
  const prev = document.getElementById("photoPreview");
  if (prev) prev.classList.remove("show");
  
  const msg = `Registrasi Calon Pekerja\n\nNama: ${d.nama}\nTelepon: ${d.telepon}\nKeahlian: ${d.keahlian}\nPengalaman: ${d.pengalaman} tahun\nDeskripsi: ${d.deskripsi}\nCV: ${d.cv_url}\nWaktu: ${d.timestamp}`;
  setTimeout(
    () => window.open(`https://wa.me/62895406663336?text=${encodeURIComponent(msg.trim())}`, "_blank"),
    1500,
  );
}

function showSuccessMessage() {
  const el = document.getElementById("formAlert");
  if (el) {
    el.textContent = "✓ Pendaftaran berhasil! Anda akan diarahkan ke WhatsApp…";
    el.className = "alert alert-success show";
    setTimeout(() => el.classList.remove("show"), 6000);
    return;
  }
  const form = document.getElementById("registrasiForm");
  if (!form) return;
  const div = document.createElement("div");
  div.style.cssText = "background:#E8F5ED;color:#1A6B3C;border:1px solid #B2DFCC;border-radius:8px;padding:12px 16px;font-size:13px;margin-top:1rem";
  div.textContent = "✓ Pendaftaran berhasil! Anda akan diarahkan ke WhatsApp…";
  form.parentNode.insertBefore(div, form.nextSibling);
  setTimeout(() => div.remove(), 6000);
}

/* ============================================================
   EVENT LISTENERS SETUP
   ============================================================ */
function setupFilterListeners() {
  const categoryAll = document.getElementById("categoryAll");
  const categoryCheckboxes = document.querySelectorAll(".category-checkbox");

  categoryAll?.addEventListener("change", function() {
    if (this.checked) {
      // Uncheck all other specific checkboxes
      categoryCheckboxes.forEach(box => box.checked = false);
    }
    filterArtList();
  });

  categoryCheckboxes.forEach(box => {
    box.addEventListener("change", function() {
      if (this.checked && categoryAll) {
        // Uncheck "Semua Kategori" if a specific category is selected
        categoryAll.checked = false;
      } else if (!Array.from(categoryCheckboxes).some(b => b.checked) && categoryAll) {
        // Check "Semua Kategori" if no specific category is selected
        categoryAll.checked = true;
      }
      filterArtList();
    });
  });

  // Experience dropdown change triggers filter
  document.getElementById("filterExperience")?.addEventListener("change", filterArtList);

  // Location dropdown change triggers filter
  document.getElementById("filterLocation")?.addEventListener("change", filterArtList);

  // Sort dropdown change triggers filter
  document.getElementById("sortDropdown")?.addEventListener("change", filterArtList);

  // Search input change triggers filter with debounce
  let searchDebounceTimer;
  document.getElementById("searchART")?.addEventListener("input", function () {
    clearTimeout(searchDebounceTimer);
    searchDebounceTimer = setTimeout(filterArtList, 300);
  });
}

/* ============================================================
   MODAL HELPERS
   ============================================================ */
window.openArtDetail = function(art) {
  if (art.id) {
    sessionStorage.setItem("artDetail", JSON.stringify(art));
    window.location.href = `detail-art.html?id=${art.id}`;
    return;
  }
  const modal = document.getElementById("artDetailModal");
  if (!modal) return;

  const fotoSrc = art.photo_url || art.foto || art.photoUrl || art.photo || null;
  const inisial = (art.nama || "?").charAt(0).toUpperCase();

  const mFoto = document.getElementById("modalFoto");
  const mInisial = document.getElementById("modalInisial");
  if (mFoto && mInisial) {
    if (fotoSrc) {
      mFoto.src = fotoSrc;
      mFoto.style.display = "block";
      mFoto.onerror = () => {
        mFoto.style.display = "none";
        mInisial.style.display = "";
      };
      mInisial.style.display = "none";
    } else {
      mFoto.style.display = "none";
      mInisial.style.display = "";
      mInisial.textContent = inisial;
    }
  }

  document.getElementById("detailNama").textContent = art.nama || "—";
  document.getElementById("detailKeahlian").textContent = art.keahlian || "—";
  document.getElementById("detailLokasi").textContent = art.lokasi || "—";
  const expVal = parseInt(art.pengalaman) || 0;
  document.getElementById("detailPengalaman").textContent = expVal > 0 ? expVal + " Tahun" : "Tanpa Pengalaman";
  document.getElementById("detailTelepon").textContent = art.telepon || "—";
  document.getElementById("detailDeskripsi").textContent = art.deskripsi || "Tidak ada deskripsi.";

  const waBtn = document.getElementById("detailWaBtn");
  if (waBtn) {
    const num = art.telepon ? "62" + art.telepon.replace(/^0+/, "").replace(/\D/g, "") : "62895406663336";
    waBtn.href = `https://wa.me/${num}?text=${encodeURIComponent("Saya tertarik dengan kandidat " + art.nama + ". Bisakah saya mendapatkan informasi lebih lanjut?")}`;
  }
  modal.classList.add("active");
  document.body.style.overflow = "hidden";
}

window.closeArtDetail = function() {
  const modal = document.getElementById("artDetailModal");
  if (modal) modal.classList.remove("active");
  document.body.style.overflow = "";
}

/* ============================================================
   INITIALIZATION
   ============================================================ */
document.addEventListener("DOMContentLoaded", () => {
  if (document.getElementById("artList")) {
    loadArtList();
    setupFilterListeners();
  }
  setupFormListener();
});
