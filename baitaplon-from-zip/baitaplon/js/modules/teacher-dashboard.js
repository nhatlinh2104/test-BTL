(function () {
  if (!window.THP) return;
  const { esc, icon, skelRows, emptyHtml, statusBadge, timeAgo, fmtDuration } = THP;

  async function init() {
    const me = THP.user();
    document.getElementById("td-hello").textContent = `Chào ${me.name}, hôm nay lớp học thế nào? 🧑‍🏫`;
    document.getElementById("td-stats").innerHTML = skelRows(1).repeat(4);
    const db = API.snapshot();
    const students = db.users.filter((u) => u.role === "student" && u.status === "active");
    const pending = db.submissions.filter((s) => s.status === "pending");
    const graded = db.submissions.filter((s) => s.status === "graded");
    const avg = graded.length ? (graded.reduce((t, s) => t + s.score, 0) / graded.length).toFixed(1) : "—";

    document.getElementById("td-stats").innerHTML = [
      ["Bài chờ chấm", pending.length, "ưu tiên xử lý hôm nay", "var(--amber-soft)", "var(--warn)", "clock"],
      ["Sinh viên hoạt động", students.length, `${db.users.filter((u) => u.role === "student").length} tài khoản tổng`, "var(--word-soft)", "var(--word)", "users"],
      ["Điểm TB đã chấm", avg, `${graded.length} bài đã có điểm`, "var(--excel-soft)", "var(--excel)", "star"],
      ["Nội dung đang mở", db.practices.filter((p) => p.status === "published").length + db.lessons.filter((l) => l.status === "published").length, "bài thực hành + bài giảng", "var(--ppt-soft)", "var(--ppt)", "book"]
    ].map(([k, v, sub, bg, fg, ic]) => `
      <div class="card card-pad-sm stat">
        <span class="stat-label"><span class="stat-ico" style="background:${bg};color:${fg}">${icon(ic, 16)}</span>${k}</span>
        <span class="stat-value" style="color:${fg}">${v}</span><span class="stat-sub">${sub}</span>
      </div>`).join("");

    document.getElementById("td-pending").innerHTML = pending.length ? pending.map((s) => {
      const st = db.users.find((u) => u.id === s.studentId);
      const p = db.practices.find((x) => x.id === s.practiceId);
      const sw = db.softwaretitles.find((x) => x.id === p?.softwareId);
      return `<div class="flex-between" style="padding:11px 0;border-bottom:1px dashed var(--line)">
        <div class="flex">${THP.avatarHtml(st)}
          <div><b class="small">${esc(st?.name || "?")}</b> <span class="small muted">nộp</span> <b class="small">${esc(p?.title || "?")}</b><br>
          <span class="small muted">${THP.swChip(sw?.short)} ${timeAgo(s.submittedAt)} · làm trong ${fmtDuration(s.durationSec || 0)}</span></div>
        </div>
        <a class="btn btn-word btn-sm" href="teacher-grading.html?focus=${s.id}">Chấm ngay</a>
      </div>`;
    }).join("") : emptyHtml("Không còn bài chờ chấm", "Lớp đang rất gọn gàng. Nghỉ tay uống nước ☕", "🎉");

    const acts = [
      ...db.submissions.map((s) => ({ t: s.submittedAt, c: "var(--excel)", txt: `${db.users.find((u) => u.id === s.studentId)?.name || "?"} nộp "${db.practices.find((p) => p.id === s.practiceId)?.title || "?"}"`, meta: statusBadge(s.status) })),
      ...db.quizAttempts.map((a) => ({ t: a.createdAt, c: "var(--magenta)", txt: `${db.users.find((u) => u.id === a.userId)?.name || "?"} làm quiz "${db.quizzes.find((q) => q.id === a.quizId)?.title || "?"}" — ${a.score}/10`, meta: "" })),
      ...db.feedbacks.map((f) => ({ t: f.createdAt, c: "var(--cyan)", txt: `Góp ý chủ đề mới: "${f.topic}"`, meta: statusBadge(f.status) }))
    ].sort((a, b) => new Date(b.t) - new Date(a.t)).slice(0, 8);
    document.getElementById("td-activity").innerHTML = acts.map((a) => `
      <div class="tl-item" style="--tl-color:${a.c}"><p class="mb-0 small">${esc(a.txt)} ${a.meta}</p><span class="small muted">${timeAgo(a.t)}</span></div>`).join("");

    const fbs = [...db.feedbacks].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 4);
    document.getElementById("td-feedback").innerHTML = fbs.map((f) => `
      <div style="padding:8px 0;border-bottom:1px dashed var(--line)">
        <div class="flex-between"><b class="small">${esc(f.topic)}</b>${statusBadge(f.status)}</div>
        <span class="small muted">${THP.swChip(f.software)} ${esc(f.name)} · ${timeAgo(f.createdAt)}</span>
        ${f.status === "new" ? `<button class="btn btn-ghost btn-sm mt-1" data-fb="${f.id}">Đánh dấu đã xem xét</button>` : ""}
      </div>`).join("") || emptyHtml("Chưa có góp ý", "", "💬");
    document.querySelectorAll("[data-fb]").forEach((b) => b.onclick = async () => {
      await API.update("feedbacks", b.dataset.fb, { status: "reviewed" });
      THP.toast("Đã đánh dấu góp ý là đã xem xét.", "success");
      init();
    });
  }
  init();
})();