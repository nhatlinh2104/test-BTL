/* Chấm bài: duyệt / từ chối / cho điểm + phản hồi, thông báo tới sinh viên */
(function () {
  if (!window.THP) return;
  const { esc, icon, toast, skelRows, emptyHtml, statusBadge, timeAgo, fmtDate, debounce, fmtDuration, qs } = THP;
  let db, status = "pending";

  const practiceOf = (s) => db.practices.find((p) => p.id === s.practiceId);
  const studentOf = (s) => db.users.find((u) => u.id === s.studentId);
  const swOf = (s) => db.softwaretitles.find((x) => x.id === practiceOf(s)?.softwareId);

  function openGrade(s) {
    const p = practiceOf(s), st = studentOf(s), sw = swOf(s);
    const { el, close } = THP.openDrawer(`
      <div class="drawer-head">
        <div class="flex">${THP.avatarHtml(st)}
          <div><h3 class="mb-0" style="font-size:1.05rem">${esc(st?.name || "?")}</h3><span class="small muted">${esc(p?.title || "Bài đã xóa")} · ${THP.swChip(sw?.short)}</span></div>
        </div>
        <button class="btn btn-ghost btn-icon btn-sm" data-x>${icon("x", 16)}</button>
      </div>
      <div class="drawer-body">
        <div class="flex-between mb-2">${statusBadge(s.status)}<span class="small muted mono">${esc(s.id)}</span></div>
        <div class="grid grid-2 small">
          <div class="card card-pad-sm"><span class="muted">Nộp lúc</span><br><b>${fmtDate(s.submittedAt, true)}</b></div>
          <div class="card card-pad-sm"><span class="muted">Thời gian làm</span><br><b>${fmtDuration(s.durationSec || 0)}</b></div>
          <div class="card card-pad-sm"><span class="muted">Bước đúng</span><br><b style="color:${s.stepsDone === s.stepsTotal ? "var(--ok)" : "var(--warn)"}">${s.stepsDone}/${s.stepsTotal}</b></div>
          <div class="card card-pad-sm"><span class="muted">Bấm sai / gợi ý</span><br><b>${s.mistakes ?? 0} / ${s.hintsUsed ?? 0}</b></div>
        </div>
        <h4 class="mt-3" style="font-size:.85rem;text-transform:uppercase;letter-spacing:.08em;color:var(--ink-2)">Đối chiếu chuỗi bước</h4>
        ${(p?.steps || []).map((stp, i) => `
          <div class="step-item ${i < s.stepsDone ? "done" : ""}">
            <span class="step-n">${i < s.stepsDone ? "✓" : i + 1}</span>
            <div><div class="step-txt">${esc(stp.instruction)}</div><span class="small mono muted">🎯 ${esc(stp.target)}</span></div>
          </div>`).join("")}
        <hr class="rule" style="margin:18px 0">
        <form id="gr-form" novalidate>
          <div class="field">
            <label>Điểm (hệ 10) <span class="req">*</span></label>
            <input class="input" name="score" type="number" min="0" max="10" step="0.5" value="${s.score ?? suggestScore(s)}">
            <div class="hint">Gợi ý tự động: ${suggestScore(s)}/10 dựa trên bước đúng, tốc độ và số lần sai.</div>
            <div class="err-msg"></div>
          </div>
          <div class="field">
            <label>Phản hồi cho sinh viên <span class="req">*</span></label>
            <textarea class="textarea" name="feedback" placeholder="Nhận xét cụ thể: bước nào tốt, bước nào cần luyện lại…">${esc(s.feedback || "")}</textarea>
            <div class="err-msg"></div>
          </div>
          <div class="flex" style="gap:10px">
            <button type="button" class="btn btn-excel" style="flex:1" id="gr-approve">✓ Chấm & duyệt</button>
            <button type="button" class="btn btn-danger" style="flex:1" id="gr-reject">✗ Từ chối, yêu cầu làm lại</button>
          </div>
        </form>
      </div>`);
    el.querySelector("[data-x]").onclick = close;
    const form = el.querySelector("#gr-form");

    async function save(newStatus) {
      const rules = newStatus === "graded"
        ? { score: { required: true, number: true, minVal: 0, maxVal: 10, numMsg: "Điểm từ 0 đến 10." }, feedback: { required: true, min: 10 } }
        : { feedback: { required: true, min: 10, msg: "Hãy giải thích lý do từ chối (≥10 ký tự) để sinh viên biết sửa." } };
      const data = THP.validate(form, rules);
      if (!data) return;
      await API.update("submissions", s.id, {
        status: newStatus,
        score: newStatus === "graded" ? Number(data.score) : null,
        feedback: data.feedback,
        gradedAt: new Date().toISOString()
      });
      await THP.notify(s.studentId,
        newStatus === "graded"
          ? `Bài "${p?.title}" đã được chấm: ${data.score}/10 điểm. Xem nhận xét trong Kết quả nộp bài.`
          : `Bài "${p?.title}" bị từ chối: ${data.feedback}`,
        newStatus === "graded" ? "grade" : "warn");
      close();
      toast(newStatus === "graded" ? `Đã chấm ${data.score}/10 và gửi phản hồi.` : "Đã từ chối và yêu cầu làm lại.", "success");
      render();
    }
    el.querySelector("#gr-approve").onclick = () => save("graded");
    el.querySelector("#gr-reject").onclick = () => save("rejected");
  }

  function suggestScore(s) {
    let score = 10 * (s.stepsDone / Math.max(1, s.stepsTotal));
    score -= Math.min(2, (s.mistakes || 0) * 0.4);
    score -= Math.min(1, (s.hintsUsed || 0) * 0.3);
    if ((s.durationSec || 0) > 180) score -= 0.5;
    return Math.max(0, Math.round(score * 2) / 2);
  }

  async function render() {
    db = API.snapshot();
    ["pending", "graded", "rejected"].forEach((st) => {
      document.getElementById("gr-n-" + st).textContent = db.submissions.filter((s) => s.status === st).length;
    });
    const wrap = document.getElementById("gr-table");
    wrap.innerHTML = skelRows(5);
    const search = document.getElementById("gr-search").value.toLowerCase().trim();
    const swf = document.getElementById("gr-software").value;
    const sortMode = document.getElementById("gr-sort").value;
    let items = db.submissions.filter((s) => status === "all" || s.status === status);
    if (swf !== "all") items = items.filter((s) => practiceOf(s)?.softwareId === swf);
    if (search) items = items.filter((s) => (studentOf(s)?.name || "").toLowerCase().includes(search) || (practiceOf(s)?.title || "").toLowerCase().includes(search));
    items.sort((a, b) => sortMode === "old" ? new Date(a.submittedAt) - new Date(b.submittedAt)
      : sortMode === "slow" ? (b.durationSec || 0) - (a.durationSec || 0)
      : new Date(b.submittedAt) - new Date(a.submittedAt));

    if (!items.length) {
      wrap.innerHTML = emptyHtml(status === "pending" ? "Không còn bài chờ chấm 🎉" : "Không có bài nộp khớp bộ lọc", status === "pending" ? "Tất cả bài nộp đã được xử lý." : "Thử đổi tab hoặc từ khóa.", "📥");
      return;
    }
    wrap.innerHTML = `
      <div class="table-wrap"><table class="table">
        <thead><tr><th>Sinh viên</th><th>Bài thực hành</th><th>Phần mềm</th><th>Nộp</th><th>Bước</th><th>Sai</th><th>Điểm</th><th>Trạng thái</th><th></th></tr></thead>
        <tbody>${items.map((s) => {
          const st = studentOf(s), p = practiceOf(s), sw = swOf(s);
          return `<tr>
            <td><div class="flex">${THP.avatarHtml(st)}<b class="small">${esc(st?.name || "?")}</b></div></td>
            <td class="small"><b>${esc(p?.title || "Bài đã xóa")}</b></td>
            <td>${THP.swChip(sw?.short)}</td>
            <td class="small">${timeAgo(s.submittedAt)}</td>
            <td class="mono small">${s.stepsDone}/${s.stepsTotal}</td>
            <td class="mono small">${s.mistakes ?? "—"}</td>
            <td>${s.score != null ? `<b class="mono">${s.score}</b>` : '<span class="muted">—</span>'}</td>
            <td>${statusBadge(s.status)}</td>
            <td><button class="btn ${s.status === "pending" ? "btn-word" : "btn-ghost"} btn-sm" data-grade="${s.id}">${s.status === "pending" ? "Chấm" : "Xem / sửa"}</button></td>
          </tr>`;
        }).join("")}</tbody>
      </table></div>
      <div class="table-foot"><span>${items.length} bài nộp</span></div>`;
    wrap.querySelectorAll("[data-grade]").forEach((b) => b.onclick = () => openGrade(db.submissions.find((s) => s.id === b.dataset.grade)));
  }

  const swSel = document.getElementById("gr-software");
  swSel.innerHTML += API.snapshot().softwaretitles.map((s) => `<option value="${s.id}">${esc(s.short)}</option>`).join("");
  document.querySelectorAll("#gr-tabs .tab-btn").forEach((b) => b.onclick = () => {
    document.querySelectorAll("#gr-tabs .tab-btn").forEach((x) => x.classList.remove("on"));
    b.classList.add("on"); status = b.dataset.status; render();
  });
  document.getElementById("gr-search").addEventListener("input", debounce(render));
  swSel.addEventListener("change", render);
  document.getElementById("gr-sort").addEventListener("change", render);
  render();

  const focus = qs("focus");
  if (focus) {
    const s = API.snapshot().submissions.find((x) => x.id === focus);
    if (s) { status = s.status === "pending" ? "pending" : "all"; setTimeout(() => openGrade(s), 400); }
  }
})();