(function () {
  if (!window.THP) return;
  const { esc, icon, skelRows, emptyHtml } = THP;

  async function init() {
    const softGrid = document.getElementById("soft-grid");
    const chGrid = document.getElementById("chapter-grid");
    softGrid.innerHTML = skelRows(2); chGrid.innerHTML = skelRows(3);

    const [softs, chapters, practices, quizzes, lessons] = await Promise.all([
      API.list("softwaretitles", { sort: { key: "id" } }),
      API.list("chapters", { sort: { key: "order" } }),
      API.list("practices"), API.list("quizzes"), API.list("lessons")
    ]);

    document.getElementById("hero-stats").innerHTML =
      `<span>${chapters.total} chương</span><span>·</span><span>${practices.total} bài thực hành</span><span>·</span><span>${quizzes.total} bộ trắc nghiệm</span><span>·</span><span>${lessons.total} bài giảng</span>`;

    const perSoft = {};
    practices.items.forEach((p) => { perSoft[p.softwareId] = (perSoft[p.softwareId] || 0) + 1; });
    const descMap = {
      sw1: "Soạn thảo báo cáo chuẩn: định dạng, bảng biểu, in ấn. Học từ nút Bold đầu tiên đến trộn thư.",
      sw2: "Công thức, hàm SUM, sắp xếp, lọc dữ liệu — kỹ năng sống còn của mọi bảng điểm, bảng chi tiêu.",
      sw3: "Bố cục slide, theme, trình chiếu F5 — để bài thuyết trình nhóm không còn là thảm họa chữ."
    };
    softGrid.innerHTML = softs.items.map((s, i) => `
      <article class="card card-hover soft-card reveal" style="--soft-color:${s.color}">
        <div class="flex">
          <span class="soft-ico" style="background:${s.color}">${esc(s.letter)}</span>
          <div><h3 class="mb-0">${esc(s.short)}</h3><span class="small muted">${esc(s.category)} · ${esc(s.version)}</span></div>
        </div>
        <p class="small muted mt-2">${descMap[s.id] || esc(s.category)}</p>
        <div class="flex-between">
          <span class="chip chip-ink">${perSoft[s.id] || 0} bài thực hành</span>
          <a class="btn btn-sm btn-ghost" href="pages/visitor-practice-preview.html?sw=${s.id}">Xem thử ${icon("arrow", 14)}</a>
        </div>
      </article>`).join("") || emptyHtml("Chưa có phần mềm", "Quản trị viên hãy thêm trong Cấu hình chương trình.");

    const branchIcon = { "Tin học văn phòng": "📄", "Hệ điều hành": "🖥️", "Mạng": "🌐", "An toàn thông tin": "🔐", "Tư duy thuật toán": "🧠" };
    chGrid.innerHTML = chapters.items.map((c) => `
      <article class="card card-hover reveal" style="border-left:6px solid ${c.color}">
        <div class="flex-between mb-1">
          <span class="mono small" style="color:${c.color};font-weight:700">${esc(c.code)}</span>
          <span>${branchIcon[c.branch] || "📘"}</span>
        </div>
        <h3 style="font-size:1rem">${esc(c.title)}</h3>
        <p class="small muted mb-1">${esc(c.description)}</p>
        <div class="flex-between">
          <span class="chip chip-ink">${esc(c.branch)}</span>
          ${c.status === "published" ? '<span class="chip chip-ok">Đã mở</span>' : '<span class="chip chip-amber">Sắp mở</span>'}
        </div>
      </article>`).join("") || emptyHtml("Chưa có chương nào");

    THP.revealInit();
  }
  init().catch(() => { document.getElementById("chapter-grid").innerHTML = THP.errorHtml(); });
})();