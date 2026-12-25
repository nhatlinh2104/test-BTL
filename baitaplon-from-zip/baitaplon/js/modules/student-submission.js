/* Kết quả nộp bài của sinh viên + drawer chi tiết */
(function () {
  if (!window.THP) return;
  const { esc, icon, toast, skelRows, emptyHtml, statusBadge, fmtDate, timeAgo, debounce, fmtDuration } = THP;
  let db;

  function practiceOf(s) { return db.practices.find((p) => p.id === s.practiceId); }
  function swOf(s) { const p = practiceOf(s); return db.softwaretitles.find((x) => x.id === p?.softwareId); }

  function openDetail(s) {
    const p = practiceOf(s);
    const sw = swOf(s);
    const { el, close } = THP.openDrawer(`
      <div class="drawer-head">
        <div>
          <span class="chip ${sw?.short === "Excel" ? "chip-excel" : sw?.short === "PowerPoint" ? "chip-ppt" : "chip-word"}">${esc(sw?.short || "?")}</span>
          <h3 class="mt-1 mb-0">${esc(p?.title || "Bài thực hành")}</h3>
          <span class="small muted mono">Mã bài nộp: ${esc(s.id)}</span>
        </div>
        <button class="btn btn-ghost btn-icon btn-sm" data-x>${icon("x", 16)}</button>
      </div>
      <div class="drawer-body">
        <div class="flex-between mb-2">${statusBadge(s.status)}
          ${s.status === "graded" ? `<span class="mono" style="font-size:1.6rem;font-weight:700;color:${s.score >= 8 ? "var(--ok)" : s.score >= 5 ? "var(--warn)" : "var(--danger)"}">${s.score}/10</span>` : ""}
        </div>
        <div class="grid grid-2 small">
          <div class="card card-pad-sm"><span class="muted">Nộp lúc</span><br><b>${fmtDate(s.submittedAt, true)}</b></div>
          <div class="card card-pad-sm"><span class="muted">Thời gian làm</span><br><b>${fmtDuration(s.durationSec || 0)}</b></div>
          <div class="card card-pad-sm"><span class="muted">Bước hoàn thành</span><br><b>${s.stepsDone}/${s.stepsTotal}</b></div>
          <div class="card card-pad-sm"><span class="muted">Bấm sai / gợi ý</span><br><b>${s.mistakes ?? "—"} / ${s.hintsUsed ?? "—"}</b></div>
        </div>
        <h4 class="mt-3" style="font-size:.85rem;text-transform:uppercase;letter-spacing:.08em;color:var(--ink-2)">Các bước của bài</h4>
        ${(p?.steps || []).map((st, i) => `
          <div class="step-item ${i < s.stepsDone ? "done" : ""}">
            <span class="step-n">${i < s.stepsDone ? "✓" : i + 1}</span>
            <div class="step-txt">${esc(st.instruction)}</div>
          </div>`).join("")}
        <h4 class="mt-3" style="font-size:.85rem;text-transform:uppercase;letter-spacing:.08em;color:var(--ink-2)">Phản hồi của giảng viên</h4>
        ${s.status === "pending"
          ? `<div class="card card-pad-sm" style="background:var(--amber-soft);border-color:color-mix(in srgb,var(--amber) 45%,transparent)"><p class="small mb-0">⏳ Bài đang chờ chấm. Giảng viên thường phản hồi trong 1–2 ngày.</p></div>`
          : `<div class="card card-pad-sm" style="border-left:5px solid ${s.status === "rejected" ? "var(--danger)" : "var(--ok)"}">
              <p class="small mb-1">${esc(s.feedback || "(Không có nhận xét)")}</p>
              <span class="small muted">Chấm lúc ${fmtDate(s.gradedAt, true)}</span>
            </div>`}
        ${s.status === "rejected" ? `<a class="btn btn-ppt mt-3" style="width:100%" href="student-practice-do.html?practice=${s.practiceId}">↺ Làm lại & nộp bài mới</a>` : ""}
      </div>`);
    el.querySelector("[data-x]").onclick = close;
  }

  async function render() {
    const me = THP.user();
    db = API.snapshot();
    const wrap = document.getElementById("sr-table");
    wrap.innerHTML = skelRows(5);
    const search = document.getElementById("sr-search").value.toLowerCase().trim();
    const status = document.getElementById("sr-status").value;
    const sortMode = document.getElementById("sr-sort").value;

    let mine = db.submissions.filter((s) => s.studentId === me.id);
    const all = mine.length;
    const graded = mine.filter((s) => s.status === "graded");
    const avg = graded.length ? (graded.reduce((t, s) => t + s.score, 0) / graded.length).toFixed(1) : "—";
    document.getElementById("sr-stats").innerHTML = [
      ["Tổng bài đã nộp", all, "var(--word)"], ["Điểm trung bình", avg, "var(--excel)"], ["Đang chờ chấm", mine.filter((s) => s.status === "pending").length, "var(--warn)"]
    ].map(([k, v, c]) => `<div class="card card-pad-sm stat"><span class="stat-label">${k}</span><span class="stat-value" style="color:${c}">${v}</span></div>`).join("");

    if (status !== "all") mine = mine.filter((s) => s.status === status);
    if (search) mine = mine.filter((s) => (practiceOf(s)?.title || "").toLowerCase().includes(search));
    mine.sort((a, b) => sortMode === "old" ? new Date(a.submittedAt) - new Date(b.submittedAt)
      : sortMode === "score" ? (b.score ?? -1) - (a.score ?? -1)
      : new Date(b.submittedAt) - new Date(a.submittedAt));

    if (!mine.length) {
      wrap.innerHTML = emptyHtml(all ? "Không có bài nộp khớp bộ lọc" : "Bạn chưa nộp bài nào", all ? "Thử đổi trạng thái hoặc từ khóa." : "Vào màn hình Thực hành, hoàn thành các bước rồi bấm Nộp bài.", "📭");
      return;
    }
    wrap.innerHTML = `
      <div class="table-wrap"><table class="table">
        <thead><tr><th>Bài thực hành</th><th>Phần mềm</th><th>Nộp lúc</th><th>Bước</th><th>Điểm</th><th>Trạng thái</th><th></th></tr></thead>
        <tbody>
          ${mine.map((s) => {
            const p = practiceOf(s); const sw = swOf(s);
            return `<tr>
              <td><b>${esc(p?.title || "?")}</b><br><span class="small muted mono">${esc(s.id)}</span></td>
              <td>${THP.swChip(sw?.short)}</td>
              <td class="small">${timeAgo(s.submittedAt)}</td>
              <td class="mono small">${s.stepsDone}/${s.stepsTotal}</td>
              <td>${s.status === "graded" ? `<b class="mono" style="color:${s.score >= 8 ? "var(--ok)" : s.score >= 5 ? "var(--warn)" : "var(--danger)"}">${s.score}/10</b>` : '<span class="muted">—</span>'}</td>
              <td>${statusBadge(s.status)}</td>
              <td><div class="row-actions"><button class="btn btn-ghost btn-sm" data-view="${s.id}">${icon("eye", 14)} Chi tiết</button></div></td>
            </tr>`;
          }).join("")}
        </tbody>
      </table></div>
      <div class="table-foot"><span>${mine.length} bài nộp</span><span class="small muted">Bấm "Chi tiết" để xem nhận xét của giảng viên</span></div>`;
    wrap.querySelectorAll("[data-view]").forEach((b) => b.onclick = () => openDetail(db.submissions.find((s) => s.id === b.dataset.view)));
  }

  document.getElementById("sr-search").addEventListener("input", debounce(render));
  document.getElementById("sr-status").addEventListener("change", render);
  document.getElementById("sr-sort").addEventListener("change", render);
  render();
})();