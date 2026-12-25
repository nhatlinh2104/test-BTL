/* TinHocPortal — khung dùng chung: phiên đăng nhập, điều hướng, toast,
   modal/drawer, kiểm tra biểu mẫu, trạng thái rỗng/đang tải. */
(function () {
  const body = document.body;
  const ROOT = body.dataset.root || "";
  const PAGE = body.dataset.page || "";
  const NEED = body.dataset.role || "public";
  const SESSION_KEY = "thp_session";
  const PREF_KEY = "thp_prefs";

  /* ---------- prefs (theme, density, motion) ---------- */
  function prefs() {
    try { return JSON.parse(localStorage.getItem(PREF_KEY)) || {}; } catch (e) { return {}; }
  }
  function setPrefs(p) {
    localStorage.setItem(PREF_KEY, JSON.stringify({ ...prefs(), ...p }));
    applyPrefs();
  }
  function applyPrefs() {
    const p = prefs();
    document.documentElement.dataset.theme = p.theme || "light";
    document.documentElement.dataset.density = p.density || "cozy";
    document.documentElement.dataset.motion = p.motion === "off" ? "off" : "on";
  }
  applyPrefs();

  /* ---------- session ---------- */
  function user() {
    const id = localStorage.getItem(SESSION_KEY);
    if (!id) return null;
    const u = (API.snapshot().users || []).find((x) => x.id === id);
    if (!u || u.status === "disabled") { localStorage.removeItem(SESSION_KEY); return null; }
    return u;
  }
  function login(id) { localStorage.setItem(SESSION_KEY, id); }
  function logout() { localStorage.removeItem(SESSION_KEY); location.href = ROOT + "index.html"; }

  const ROLE_VN = { student: "Sinh viên", teacher: "Giảng viên", admin: "Quản trị viên", guest: "Khách" };
  const DASH = { student: "pages/student-dashboard.html", teacher: "pages/teacher-dashboard.html", admin: "pages/admin-dashboard.html" };

  /* ---------- guard ---------- */
  const me = user();
  if (NEED !== "public") {
    if (!me) { location.replace(ROOT + "pages/login.html?next=" + encodeURIComponent(location.pathname.split("/").pop())); return; }
    if (NEED !== "any" && me.role !== NEED) { location.replace(ROOT + "pages/403.html"); return; }
  }

  /* ---------- icons ---------- */
  const ICONS = {
    home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/>',
    book: '<path d="M4 4h7a2 2 0 0 1 2 2v14a2 2 0 0 0-2-2H4z"/><path d="M20 4h-7a2 2 0 0 0-2 2v14a2 2 0 0 1 2-2h7z"/>',
    keyboard: '<rect x="2" y="6" width="20" height="12" rx="2"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M6 14h.01M18 14h.01M9 14h6"/>',
    quiz: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 3.4 2.3c-.8.3-.9 1-.9 1.7"/><path d="M12 17h.01"/>',
    filecheck: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="m9 15 2 2 4-4"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.2 3.4-5 6.5-5s5.7 1.8 6.5 5"/><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8"/><path d="M18.2 15.4c1.7.8 2.9 2.3 3.3 4.6"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1-1.6 1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.6-1 1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.9.3h0a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5h0a1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.9v0a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
    chart: '<path d="M3 3v18h18"/><rect x="7" y="10" width="3" height="8" rx="1"/><rect x="12" y="6" width="3" height="12" rx="1"/><rect x="17" y="13" width="3" height="5" rx="1"/>',
    bell: '<path d="M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    edit: '<path d="M17 3a2.8 2.8 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5z"/>',
    trash: '<path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><path d="M10 11v6M14 11v6"/>',
    eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7"/><circle cx="12" cy="12" r="3"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    check: '<path d="m4 12.5 5 5L20 6.5"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4.5-6 8-6s7 2 8 6"/>',
    menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
    arrow: '<path d="M5 12h14"/><path d="m13 6 6 6-6 6"/>',
    play: '<path d="m6 4 14 8-14 8z"/>',
    save: '<path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><path d="M17 21v-8H7v8M7 3v5h8"/>',
    refresh: '<path d="M21 12a9 9 0 1 1-2.6-6.4"/><path d="M21 3v6h-6"/>',
    alert: '<path d="M12 3 2 20h20z"/><path d="M12 9v5"/><path d="M12 17.5h.01"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 3"/>',
    star: '<path d="m12 3 2.7 5.6 6.3.9-4.5 4.3 1 6.2-5.5-3-5.5 3 1-6.2L3 9.5l6.3-.9z"/>',
    grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    mail: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m2 7 10 7L22 7"/>',
    lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    tree: '<path d="M12 3v6"/><circle cx="12" cy="3" r="0"/><path d="M12 9 6 15M12 9l6 6"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="18" r="3"/><rect x="9" y="3" width="6" height="6" rx="1.5"/>',
    send: '<path d="m22 2-11 11"/><path d="M22 2 15 22l-4-9-9-4z"/>',
    download: '<path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M4 21h16"/>',
    moon: '<path d="M21 12.8A9 9 0 1 1 11.2 3 7 7 0 0 0 21 12.8z"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>'
  };
  function icon(name, size = 18) {
    return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ICONS.grid}</svg>`;
  }

  /* ---------- utils ---------- */
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  function fmtDate(iso, withTime = false) {
    if (!iso) return "—";
    const d = new Date(iso);
    const date = d.toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" });
    return withTime ? date + " " + d.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" }) : date;
  }
  function timeAgo(iso) {
    const s = (Date.now() - new Date(iso).getTime()) / 1000;
    if (s < 60) return "vừa xong";
    if (s < 3600) return Math.floor(s / 60) + " phút trước";
    if (s < 86400) return Math.floor(s / 3600) + " giờ trước";
    if (s < 86400 * 30) return Math.floor(s / 86400) + " ngày trước";
    return fmtDate(iso);
  }
  const initials = (name) => String(name || "?").trim().split(/\s+/).slice(-2).map((w) => w[0]).join("").toUpperCase();
  const debounce = (fn, ms = 280) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
  const qs = (k) => new URLSearchParams(location.search).get(k);
  const go = (path) => { location.href = ROOT + path; };
  const fmtDuration = (sec) => sec >= 60 ? `${Math.floor(sec / 60)} phút ${sec % 60}s` : `${sec}s`;

  const STATUS = {
    pending: ["Đang chờ", "chip-amber"], graded: ["Đã chấm", "chip-ok"], rejected: ["Bị từ chối", "chip-danger"],
    active: ["Hoạt động", "chip-ok"], disabled: ["Vô hiệu hóa", "chip-ink"],
    published: ["Đã xuất bản", "chip-ok"], draft: ["Bản nháp", "chip-amber"],
    new: ["Mới", "chip-cyan"], reviewed: ["Đã xem xét", "chip-violet"],
    done: ["Hoàn thành", "chip-ok"], loading: ["Đang tải", "chip-cyan"], error: ["Lỗi", "chip-danger"], empty: ["Rỗng", "chip-ink"]
  };
  const statusBadge = (s) => { const [t, c] = STATUS[s] || [s, "chip-ink"]; return `<span class="chip ${c}">${esc(t)}</span>`; };
  const SW_CHIP = { Word: "chip-word", Excel: "chip-excel", PowerPoint: "chip-ppt" };
  const swChip = (short) => `<span class="chip ${SW_CHIP[short] || "chip-ink"}">${esc(short || "Khác")}</span>`;
  const swByShort = (db, short) => (db.softwaretitles || []).find((s) => s.short === short);
  const initialsColor = (u) => u && u.color ? u.color : "#2451d8";
  const avatarHtml = (u, cls = "avatar") => `<span class="${cls}" style="background:${initialsColor(u)}">${esc(initials(u?.name))}</span>`;

  /* ---------- toast ---------- */
  let zone;
  function toast(msg, type = "info") {
    if (!zone) { zone = document.createElement("div"); zone.className = "toast-zone"; zone.setAttribute("aria-live", "polite"); document.body.appendChild(zone); }
    const t = document.createElement("div");
    t.className = "toast " + (type === "success" ? "ok" : type === "error" ? "err" : type === "warn" ? "warn" : "");
    const ic = type === "success" ? "check" : type === "error" ? "alert" : type === "warn" ? "alert" : "bell";
    t.innerHTML = icon(ic, 18) + `<div>${esc(msg)}</div>`;
    zone.appendChild(t);
    setTimeout(() => { t.classList.add("out"); setTimeout(() => t.remove(), 260); }, 3400);
  }

  /* ---------- modal / drawer / confirm ---------- */
  let modalEl = null, drawerEl = null;
  function closeModal() { if (modalEl) { modalEl.remove(); modalEl = null; } }
  function openModal(html, opts = {}) {
    closeModal();
    modalEl = document.createElement("div");
    modalEl.className = "modal-scrim";
    modalEl.innerHTML = `<div class="modal ${opts.lg ? "modal-lg" : ""}" role="dialog" aria-modal="true">${html}</div>`;
    modalEl.addEventListener("mousedown", (e) => { if (e.target === modalEl) closeModal(); });
    document.body.appendChild(modalEl);
    const f = modalEl.querySelector("input, select, textarea, button");
    if (f) setTimeout(() => f.focus(), 60);
    return { el: modalEl.querySelector(".modal"), close: closeModal };
  }
  function closeDrawer() { if (drawerEl) { drawerEl.remove(); drawerEl = null; } }
  function openDrawer(html) {
    closeDrawer();
    drawerEl = document.createElement("div");
    drawerEl.innerHTML = `<div class="drawer-scrim"></div><aside class="drawer" role="dialog" aria-modal="true">${html}</aside>`;
    drawerEl.querySelector(".drawer-scrim").addEventListener("click", closeDrawer);
    document.body.appendChild(drawerEl);
    return { el: drawerEl.querySelector(".drawer"), close: closeDrawer };
  }
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") { closeModal(); closeDrawer(); } });

  function confirmBox({ title = "Xác nhận", message = "", okText = "Đồng ý", danger = false }) {
    return new Promise((resolve) => {
      const { el, close } = openModal(`
        <div class="modal-head"><h3>${esc(title)}</h3><button class="btn btn-ghost btn-icon btn-sm" data-x aria-label="Đóng">${icon("x", 16)}</button></div>
        <div class="modal-body"><p class="mb-0">${message}</p></div>
        <div class="modal-foot">
          <button class="btn btn-ghost" data-no>Hủy bỏ</button>
          <button class="btn ${danger ? "btn-danger" : "btn-word"}" data-yes>${esc(okText)}</button>
        </div>`);
      el.querySelector("[data-x]").onclick = () => { close(); resolve(false); };
      el.querySelector("[data-no]").onclick = () => { close(); resolve(false); };
      el.querySelector("[data-yes]").onclick = () => { close(); resolve(true); };
    });
  }

  /* ---------- form validation ---------- */
  function validate(form, rules) {
    let ok = true; const data = {};
    for (const [name, rule] of Object.entries(rules)) {
      const input = form.elements[name];
      if (!input) continue;
      const field = input.closest(".field");
      const val = (input.value || "").trim();
      data[name] = val;
      let err = "";
      if (rule.required && !val) err = rule.msg || "Trường này là bắt buộc.";
      else if (val && rule.email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(val)) err = "Email không hợp lệ.";
      else if (val && rule.min && val.length < rule.min) err = `Tối thiểu ${rule.min} ký tự.`;
      else if (val && rule.max && val.length > rule.max) err = `Tối đa ${rule.max} ký tự.`;
      else if (val && rule.number && (isNaN(Number(val)) || Number(val) < (rule.minVal ?? -Infinity) || Number(val) > (rule.maxVal ?? Infinity))) err = rule.numMsg || `Giá trị từ ${rule.minVal ?? "?"} đến ${rule.maxVal ?? "?"}.`;
      else if (rule.match && val !== (form.elements[rule.match]?.value || "")) err = "Giá trị không khớp.";
      else if (rule.custom) err = rule.custom(val, form) || "";
      if (field) {
        field.classList.toggle("invalid", !!err);
        const em = field.querySelector(".err-msg");
        if (em && err) em.textContent = err;
      }
      if (err) ok = false;
    }
    return ok ? data : null;
  }

  /* ---------- state html ---------- */
  const skelRows = (n = 4) => Array.from({ length: n }, () => '<div class="skeleton skel-row"></div>').join("");
  const emptyHtml = (title, sub = "", ico = "📭") => `<div class="empty-state"><span class="empty-ico">${ico}</span><h3>${esc(title)}</h3><p class="small mb-0">${esc(sub)}</p></div>`;
  const errorHtml = (msg = "Không tải được dữ liệu.") => `<div class="error-state">${icon("alert", 26)}<p class="mt-1 mb-0"><b>${esc(msg)}</b><br><span class="small">Thử tải lại trang hoặc khôi phục dữ liệu mẫu trong Cài đặt.</span></p></div>`;

  /* ---------- notifications ---------- */
  async function notify(userId, text, type = "info") {
    await API.create("notifications", { userId, text, type, read: false });
    refreshBell();
  }
  function unread() {
    const u = user(); if (!u) return 0;
    return (API.snapshot().notifications || []).filter((n) => n.userId === u.id && !n.read).length;
  }
  function refreshBell() {
    const b = document.querySelector(".nav-bell .dot");
    if (!b) return;
    const n = unread();
    b.textContent = n; b.style.display = n ? "grid" : "none";
  }

  /* ---------- nav & footer ---------- */
  const NAVS = {
    guest: [
      ["index.html", "Trang chủ", "home"],
      ["pages/visitor-course-overview.html", "Tổng quan khóa học", "book"],
      ["pages/visitor-practice-preview.html", "Trải nghiệm thử", "keyboard"],
      ["pages/visitor-topic-feedback.html", "Góp ý chủ đề", "send"]
    ],
    student: [
      ["pages/student-dashboard.html", "Bảng điều khiển", "grid"],
      ["pages/student-lesson-view.html", "Bài giảng", "book"],
      ["pages/student-practice-do.html", "Thực hành", "keyboard"],
      ["pages/student-quiz.html", "Trắc nghiệm", "quiz"],
      ["pages/student-submission-result.html", "Kết quả nộp bài", "filecheck"]
    ],
    teacher: [
      ["pages/teacher-dashboard.html", "Tổng quan", "grid"],
      ["pages/teacher-practice-manage.html", "Bài thực hành", "keyboard"],
      ["pages/teacher-lesson-manage.html", "Bài giảng", "book"],
      ["pages/teacher-grading.html", "Chấm bài", "filecheck"],
      ["pages/teacher-analysis.html", "Phân tích lớp", "chart"]
    ],
    admin: [
      ["pages/admin-dashboard.html", "Tổng quan", "grid"],
      ["pages/admin-user-management.html", "Người dùng", "users"],
      ["pages/admin-curriculum-config.html", "Chương trình học", "settings"]
    ]
  };

  function renderNav() {
    const holder = document.getElementById("site-nav");
    if (!holder || body.dataset.nav === "none") return;
    const role = me ? me.role : "guest";
    const links = NAVS[role] || NAVS.guest;
    const cur = location.pathname.split("/").pop();
    const linkHtml = links.map(([href, label, ic]) => {
      const file = href.split("/").pop();
      return `<a class="nav-link ${file === cur ? "active" : ""}" href="${ROOT}${href}">${label}</a>`;
    }).join("");
    const right = me ? `
      <a class="btn btn-ghost btn-icon nav-bell" href="${ROOT}pages/notifications.html" aria-label="Thông báo">${icon("bell", 18)}<span class="dot" style="display:none">0</span></a>
      <div class="user-menu">
        <button class="btn btn-ghost btn-icon" data-umenu aria-label="Tài khoản" style="border:0;padding:2px">${avatarHtml(me)}</button>
        <div class="user-menu-pop">
          <div class="who"><b>${esc(me.name)}</b><span>${ROLE_VN[me.role]} · ${esc(me.email)}</span></div>
          <a class="menu-item" href="${ROOT}pages/profile.html">${icon("user", 16)} Hồ sơ cá nhân</a>
          <a class="menu-item" href="${ROOT}pages/settings.html">${icon("settings", 16)} Cài đặt</a>
          <a class="menu-item" href="${ROOT}pages/visitor-course-overview.html">${icon("book", 16)} Tổng quan khóa học</a>
          <button class="menu-item" data-theme-toggle>${icon(document.documentElement.dataset.theme === "dark" ? "sun" : "moon", 16)} Giao diện sáng / tối</button>
          <button class="menu-item danger" data-logout>${icon("logout", 16)} Đăng xuất</button>
        </div>
      </div>` : `
      <a class="btn btn-ghost btn-sm" href="${ROOT}pages/login.html"><span class="hide-m">Đăng nhập</span>${icon("logout", 15)}</a>
      <a class="btn btn-word btn-sm" href="${ROOT}pages/register.html">Đăng ký</a>`;
    holder.outerHTML = `
      <header class="navbar" id="navbar">
        <div class="navbar-inner">
          <button class="hamburger" data-burger aria-label="Mở menu">${icon("menu", 20)}</button>
          <a class="brand" href="${ROOT}${me ? DASH[me.role] : "index.html"}">
            <span class="brand-key">T▸</span>
            <span>TinHocPortal<small>CSE122 · Tin học đại cương</small></span>
          </a>
          <nav class="nav-links" id="nav-links" aria-label="Điều hướng chính">${linkHtml}</nav>
          <div class="nav-actions">${right}</div>
        </div>
      </header>`;
    const nb = document.getElementById("navbar");
    addEventListener("scroll", () => nb.classList.toggle("scrolled", scrollY > 8), { passive: true });
    nb.querySelector("[data-burger]")?.addEventListener("click", () => document.getElementById("nav-links").classList.toggle("open"));
    const um = nb.querySelector(".user-menu");
    um?.querySelector("[data-umenu]").addEventListener("click", (e) => { e.stopPropagation(); um.classList.toggle("open"); });
    document.addEventListener("click", () => um?.classList.remove("open"));
    nb.querySelector("[data-logout]")?.addEventListener("click", logout);
    nb.querySelector("[data-theme-toggle]")?.addEventListener("click", () => {
      setPrefs({ theme: document.documentElement.dataset.theme === "dark" ? "light" : "dark" });
      toast("Đã đổi giao diện " + (document.documentElement.dataset.theme === "dark" ? "tối" : "sáng"), "success");
      nb.querySelector("[data-theme-toggle]").innerHTML = icon(document.documentElement.dataset.theme === "dark" ? "sun" : "moon", 16) + " Giao diện sáng / tối";
    });
    refreshBell();
  }

  function renderFooter() {
    const holder = document.getElementById("site-footer");
    if (!holder || body.dataset.nav === "none") return;
    holder.outerHTML = `
      <footer class="footer">
        <div class="container">
          <div class="footer-grid">
            <div>
              <a class="brand mb-1" href="${ROOT}index.html"><span class="brand-key">T▸</span><span>TinHocPortal</span></a>
              <p class="small muted mt-1">Hệ thống hỗ trợ giảng dạy và học tập Tin học đại cương. Học bằng cách <b>làm thật</b> — mô phỏng thao tác từng bước ngay trên trình duyệt.</p>
            </div>
            <div><h4>Khám phá</h4>
              <a href="${ROOT}pages/visitor-course-overview.html">Tổng quan khóa học</a>
              <a href="${ROOT}pages/visitor-practice-preview.html">Trải nghiệm thử</a>
              <a href="${ROOT}pages/visitor-topic-feedback.html">Góp ý chủ đề</a>
            </div>
            <div><h4>Học tập</h4>
              <a href="${ROOT}pages/student-lesson-view.html">Bài giảng lý thuyết</a>
              <a href="${ROOT}pages/student-practice-do.html">Thực hành mô phỏng</a>
              <a href="${ROOT}pages/student-quiz.html">Trắc nghiệm</a>
            </div>
            <div><h4>Tài khoản</h4>
              <a href="${ROOT}pages/login.html">Đăng nhập</a>
              <a href="${ROOT}pages/register.html">Đăng ký</a>
              <a href="${ROOT}pages/forgot-password.html">Quên mật khẩu</a>
            </div>
          </div>
          <div class="fine">
            <span>© 2026 TinHocPortal — Đồ án CSE122 · Nhóm 3 sinh viên · Mock API + LocalStorage</span>
            <span class="mono">Word · Excel · PowerPoint · Windows · Network · Security</span>
          </div>
        </div>
      </footer>`;
  }

  /* ---------- reveal on scroll ---------- */
  function revealInit() {
    const els = document.querySelectorAll(".reveal");
    if (!els.length) return;
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { threshold: 0.12 });
    els.forEach((el) => io.observe(el));
  }

  renderNav();
  renderFooter();
  revealInit();
  window.addEventListener("db:change", refreshBell);

  window.THP = {
    ROOT, PAGE, me, user, login, logout, prefs, setPrefs,
    icon, esc, fmtDate, timeAgo, initials, debounce, qs, go, fmtDuration,
    toast, openModal, closeModal, openDrawer, closeDrawer, confirm: confirmBox,
    validate, skelRows, emptyHtml, errorHtml, statusBadge, swChip, swByShort,
    avatarHtml, initialsColor, notify, unread, refreshBell, revealInit,
    ROLE_VN, DASH
  };
})();