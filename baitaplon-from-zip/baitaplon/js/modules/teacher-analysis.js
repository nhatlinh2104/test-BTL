/* Phân tích năng lực lớp: biểu đồ cột, donut, xếp hạng, nhận định */
(function () {
  if (!window.THP) return;
  const { esc, emptyHtml, avatarHtml } = THP;

  function render() {
    const db = API.snapshot();
    const chFilter = document.getElementById("an-chapter").value;
    const chapters = [...db.chapters].sort((a, b) => a.order - b.order)
      .filter((c) => chFilter === "all" || c.id === chFilter);
    const students = db.users.filter((u) => u.role === "student");

    function quizAvg(chid) {
      const qids = db.quizzes.filter((q) => q.chapterId === chid).map((q) => q.id);
      const att = db.quizAttempts.filter((a) => qids.includes(a.quizId));
      return att.length ? att.reduce((t, a) => t + a.score, 0) / att.length : null;
    }
    function subAvg(chid) {
      const pids = db.practices.filter((p) => p.chapterId === chid).map((p) => p.id);
      const subs = db.submissions.filter((s) => pids.includes(s.practiceId) && s.status === "graded");
      return subs.length ? subs.reduce((t, s) => t + s.score, 0) / subs.length : null;
    }
    function bars(el, getter) {
      const vals = chapters.map((c) => ({ c, v: getter(c.id) }));
      el.innerHTML = vals.map(({ c, v }) => `
        <div class="bar-col">
          <div class="bar" style="--bar-color:${c.color};height:${v == null ? 2 : Math.max(4, v * 9)}%;${v == null ? "opacity:.25" : ""}">
            <b style="color:${c.color}">${v == null ? "—" : v.toFixed(1)}</b>
          </div>
          <span class="bar-label">${esc(c.code)}<br>${esc(c.title.split(" ").slice(-2).join(" "))}</span>
        </div>`).join("");
    }
    bars(document.getElementById("an-quiz-bars"), quizAvg);
    bars(document.getElementById("an-sub-bars"), subAvg);

    /* donut */
    const subs = db.submissions.filter((s) => {
      if (chFilter === "all") return true;
      return db.practices.find((p) => p.id === s.practiceId)?.chapterId === chFilter;
    });
    const counts = { graded: 0, pending: 0, rejected: 0 };
    subs.forEach((s) => counts[s.status] = (counts[s.status] || 0) + 1);
    const total = subs.length;
    document.getElementById("an-donut-total").textContent = total;
    const C = { graded: "#157a4a", pending: "#e8a020", rejected: "#d3312e" };
    const L = { graded: "Đã chấm", pending: "Đang chờ", rejected: "Từ chối" };
    let acc = 0;
    const segs = Object.entries(counts).map(([k, n]) => {
      const from = acc; acc += total ? (n / total) * 360 : 0;
      return `${C[k]} ${from}deg ${acc}deg`;
    });
    document.getElementById("an-donut").style.background = total ? `conic-gradient(${segs.join(",")})` : "var(--paper-3)";
    document.getElementById("an-legend").innerHTML = Object.entries(counts).map(([k, n]) =>
      `<div class="lg"><i style="background:${C[k]}"></i>${L[k]}<span>${n} (${total ? Math.round((n / total) * 100) : 0}%)</span></div>`).join("");

    /* xếp hạng */
    const ranked = students.map((u) => {
      const att = db.quizAttempts.filter((a) => a.userId === u.id && (chFilter === "all" || db.quizzes.find((q) => q.id === a.quizId)?.chapterId === chFilter));
      const ss = db.submissions.filter((s) => s.studentId === u.id && s.status === "graded" && (chFilter === "all" || db.practices.find((p) => p.id === s.practiceId)?.chapterId === chFilter));
      const qa = att.length ? att.reduce((t, a) => t + a.score, 0) / att.length : null;
      const sa = ss.length ? ss.reduce((t, s) => t + s.score, 0) / ss.length : null;
      const parts = [qa, sa].filter((v) => v != null);
      return { u, qa, sa, overall: parts.length ? parts.reduce((a, b) => a + b, 0) / parts.length : null, acts: att.length + ss.length };
    }).sort((a, b) => (b.overall ?? -1) - (a.overall ?? -1));
    document.getElementById("an-students").innerHTML = `
      <div class="table-wrap" style="box-shadow:none"><table class="table" style="min-width:520px">
        <thead><tr><th>#</th><th>Sinh viên</th><th>Quiz TB</th><th>Thực hành TB</th><th>Tổng hợp</th><th>Lượt làm</th></tr></thead>
        <tbody>${ranked.map((r, i) => `<tr>
          <td class="mono">${i === 0 && r.overall != null ? "🥇" : i === 1 && r.overall != null ? "🥈" : i === 2 && r.overall != null ? "🥉" : i + 1}</td>
          <td><div class="flex">${avatarHtml(r.u)}<b class="small">${esc(r.u.name)}</b>${r.u.status === "disabled" ? '<span class="chip chip-ink">đã khóa</span>' : ""}</div></td>
          <td class="mono">${r.qa == null ? "—" : r.qa.toFixed(1)}</td>
          <td class="mono">${r.sa == null ? "—" : r.sa.toFixed(1)}</td>
          <td>${r.overall == null ? '<span class="muted small">chưa có dữ liệu</span>' : `<b class="mono" style="color:${r.overall >= 8 ? "var(--ok)" : r.overall >= 5 ? "var(--warn)" : "var(--danger)"}">${r.overall.toFixed(1)}</b>`}</td>
          <td class="mono">${r.acts}</td>
        </tr>`).join("")}</tbody>
      </table></div>`;

    /* nhận định */
    const withQuiz = chapters.map((c) => ({ c, v: quizAvg(c.id) })).filter((x) => x.v != null);
    const weakest = [...withQuiz].sort((a, b) => a.v - b.v)[0];
    const strongest = [...withQuiz].sort((a, b) => b.v - a.v)[0];
    const noData = chapters.filter((c) => quizAvg(c.id) == null && db.quizzes.some((q) => q.chapterId === c.id));
    const insights = [];
    if (strongest) insights.push(`✅ <b>Mạnh nhất:</b> ${esc(strongest.c.title)} — quiz TB ${strongest.v.toFixed(1)}/10. Có thể tăng độ khó bài thực hành chương này.`);
    if (weakest && weakest.v < 8) insights.push(`⚠️ <b>Cần bồi dưỡng:</b> ${esc(weakest.c.title)} — quiz TB ${weakest.v.toFixed(1)}/10. Nên giao thêm bài thực hành và ôn lý thuyết.`);
    if (counts.pending) insights.push(`⏳ Còn <b>${counts.pending} bài chờ chấm</b> — vào <a href="teacher-grading.html">màn hình chấm bài</a> để xử lý.`);
    if (noData.length) insights.push(`📭 Chưa có lượt quiz ở: ${noData.map((c) => esc(c.code)).join(", ")} — nhắc sinh viên làm trắc nghiệm các chương này.`);
    if (!insights.length) insights.push("Lớp đang học đều, chưa có điểm bất thường.");
    document.getElementById("an-insight").innerHTML = insights.map((s) => `<p class="mb-1">${s}</p>`).join("");
  }

  const sel = document.getElementById("an-chapter");
  sel.innerHTML += [...API.snapshot().chapters].sort((a, b) => a.order - b.order)
    .map((c) => `<option value="${c.id}">${esc(c.code)} · ${esc(c.title)}</option>`).join("");
  sel.addEventListener("change", render);
  render();
})();