/* Bảng điều khiển sinh viên: thống kê + sơ đồ cây chương trình (Cách 4) */
(function () {
  if (!window.THP) return;
  const { esc, icon, fmtDate, timeAgo, skelRows, emptyHtml } = THP;

  async function init() {
    const me = THP.user();
    document.getElementById("sd-hello").textContent = `Chào ${me.name.split(" ").pop()}! Hôm nay luyện phím gì? 👋`;
    document.getElementById("sd-stats").innerHTML = skelRows(1).repeat(4);
    document.getElementById("sd-tree").innerHTML = skelRows(3);

    const db = API.snapshot();
    const chapters = [...db.chapters].sort((a, b) => a.order - b.order);
    const myProgress = db.progress.filter((p) => p.userId === me.id && p.done);
    const mySubs = db.submissions.filter((s) => s.studentId === me.id);
    const myAttempts = db.quizAttempts.filter((a) => a.userId === me.id);
    const doneLessonIds = new Set(myProgress.map((p) => p.lessonId));
    const graded = mySubs.filter((s) => s.status === "graded");
    const avgQuiz = myAttempts.length ? (myAttempts.reduce((t, a) => t + a.score, 0) / myAttempts.length).toFixed(1) : "—";
    const avgSub = graded.length ? (graded.reduce((t, s) => t + s.score, 0) / graded.length).toFixed(1) : "—";
    const totalLessons = db.lessons.length;
    const pct = totalLessons ? Math.round((doneLessonIds.size / totalLessons) * 100) : 0;

    const stats = [
      ["Tiến độ lý thuyết", pct + "%", `${doneLessonIds.size}/${totalLessons} bài giảng`, "var(--word-soft)", "var(--word)", "book"],
      ["Bài thực hành đã nộp", mySubs.length, `${graded.length} bài đã chấm · điểm TB ${avgSub}`, "var(--excel-soft)", "var(--excel)", "keyboard"],
      ["Điểm trắc nghiệm TB", avgQuiz, `${myAttempts.length} lượt làm bài`, "var(--magenta-soft)", "var(--magenta)", "quiz"],
      ["Đang chờ chấm", mySubs.filter((s) => s.status === "pending").length, "giảng viên sẽ phản hồi sớm", "var(--amber-soft)", "var(--warn)", "clock"]
    ];
    document.getElementById("sd-stats").innerHTML = stats.map(([label, val, sub, bg, fg, ic]) => `
      <div class="card card-pad-sm stat">
        <span class="stat-label"><span class="stat-ico" style="background:${bg};color:${fg}">${icon(ic, 16)}</span>${label}</span>
        <span class="stat-value" style="color:${fg}">${val}</span>
        <span class="stat-sub">${sub}</span>
      </div>`).join("");

    /* cây chương trình */
    const branchIcon = { "Tin học văn phòng": "📄", "Hệ điều hành": "🖥️", "Mạng": "🌐", "An toàn thông tin": "🔐", "Tư duy thuật toán": "🧠" };
    document.getElementById("sd-tree-sum").textContent = `${chapters.length} nhánh · ${pct}% lý thuyết`;
    document.getElementById("sd-tree").innerHTML = chapters.map((c) => {
      const lessons = db.lessons.filter((l) => l.chapterId === c.id);
      const done = lessons.filter((l) => doneLessonIds.has(l.id)).length;
      const practices = db.practices.filter((p) => p.chapterId === c.id);
      const subDone = mySubs.filter((s) => practices.some((p) => p.id === s.practiceId) && s.status === "graded").length;
      const p = lessons.length ? Math.round((done / lessons.length) * 100) : 0;
      const locked = c.status !== "published";
      const status = locked ? "🔒" : p === 100 ? "✅" : p > 0 ? "📖" : "🌱";
      return `<button type="button" class="tree-node ${locked ? "locked" : ""}" data-ch="${c.id}" style="--branch-color:${c.color}" ${locked ? "disabled" : ""}>
        <span class="tn-status">${status}</span>
        <span class="tn-code">${esc(c.code)} · ${branchIcon[c.branch] || ""} ${esc(c.branch)}</span>
        <div class="tn-title">${esc(c.title)}</div>
        <div class="progress" style="height:7px"><span style="width:${p}%;background:${c.color}"></span></div>
        <div class="tn-meta"><span>📘 ${done}/${lessons.length} bài</span><span>⌨ ${subDone}/${practices.length} thực hành</span></div>
      </button>`;
    }).join("");
    document.querySelectorAll(".tree-node[data-ch]").forEach((b) => b.onclick = () => {
      location.href = "student-lesson-view.html?chapter=" + b.dataset.ch;
    });

    /* tiếp tục học */
    const nextLesson = db.lessons.find((l) => !doneLessonIds.has(l.id) && db.chapters.find((c) => c.id === l.chapterId)?.status === "published");
    const cont = document.getElementById("sd-continue");
    if (nextLesson) {
      const ch = db.chapters.find((c) => c.id === nextLesson.chapterId);
      cont.innerHTML = `
        <span class="eyebrow" style="color:#9aa3ba">Tiếp tục học</span>
        <h3 class="mt-1" style="color:#fff">${esc(nextLesson.title)}</h3>
        <p class="small" style="color:#c6cddd">${esc(ch.title)} · ${nextLesson.duration} phút</p>
        <a class="btn btn-ppt" style="width:100%" href="student-lesson-view.html?lesson=${nextLesson.id}">▶ Học tiếp ngay</a>`;
    } else {
      cont.innerHTML = `<h3 style="color:#fff">🎉 Đã học hết bài giảng!</h3><p class="small" style="color:#c6cddd">Chuyển sang luyện thực hành và trắc nghiệm để chốt kỹ năng.</p><a class="btn btn-ppt" style="width:100%" href="student-practice-do.html">⌨ Vào thực hành</a>`;
    }

    /* cần làm tiếp */
    const todos = [];
    const pendingPractices = db.practices.filter((p) => p.status === "published" && !mySubs.some((s) => s.practiceId === p.id));
    pendingPractices.slice(0, 3).forEach((p) => todos.push(`
      <a class="flex-between small" style="padding:8px 0;border-bottom:1px dashed var(--line);color:var(--ink)" href="student-practice-do.html?practice=${p.id}">
        <span>⌨ ${esc(p.title)}</span><span class="chip chip-word">Làm ngay</span></a>`));
    db.quizzes.forEach((q) => {
      const best = myAttempts.filter((a) => a.quizId === q.id).sort((a, b) => b.score - a.score)[0];
      if (!best || best.score < 8) todos.push(`
        <a class="flex-between small" style="padding:8px 0;border-bottom:1px dashed var(--line);color:var(--ink)" href="student-quiz.html?quiz=${q.id}">
          <span>❓ ${esc(q.title)}</span><span class="chip ${best ? "chip-amber" : "chip-magenta"}">${best ? "Cải thiện " + best.score + "/10" : "Chưa làm"}</span></a>`);
    });
    const rejected = mySubs.filter((s) => s.status === "rejected");
    rejected.forEach((s) => {
      const p = db.practices.find((x) => x.id === s.practiceId);
      todos.push(`<a class="flex-between small" style="padding:8px 0;border-bottom:1px dashed var(--line);color:var(--ink)" href="student-practice-do.html?practice=${s.practiceId}">
        <span>↺ Làm lại: ${esc(p?.title || "")}</span><span class="chip chip-danger">Bị từ chối</span></a>`);
    });
    document.getElementById("sd-todo").innerHTML = todos.join("") || emptyHtml("Không còn việc tồn đọng", "Bạn đang đi rất đúng nhịp!", "🎯");

    /* hoạt động */
    const acts = [
      ...mySubs.map((s) => ({ t: s.submittedAt, c: "var(--excel)", txt: `Nộp bài thực hành "${db.practices.find((p) => p.id === s.practiceId)?.title || "?"}"`, meta: THP.statusBadge(s.status) })),
      ...myAttempts.map((a) => ({ t: a.createdAt, c: "var(--magenta)", txt: `Làm trắc nghiệm "${db.quizzes.find((q) => q.id === a.quizId)?.title || "?"}" — ${a.score}/10 điểm`, meta: "" })),
      ...myProgress.map((p) => ({ t: p.updatedAt, c: "var(--word)", txt: `Hoàn thành bài giảng "${db.lessons.find((l) => l.id === p.lessonId)?.title || "?"}"`, meta: "" }))
    ].sort((a, b) => new Date(b.t) - new Date(a.t)).slice(0, 7);
    document.getElementById("sd-activity").innerHTML = acts.map((a) => `
      <div class="tl-item" style="--tl-color:${a.c}">
        <p class="mb-0 small">${a.txt} ${a.meta}</p>
        <span class="small muted">${timeAgo(a.t)}</span>
      </div>`).join("") || emptyHtml("Chưa có hoạt động", "Bắt đầu từ bài giảng đầu tiên nhé!", "🌱");

    /* phím tắt ngẫu nhiên trong ngày */
    const allKeys = db.lessons.flatMap((l) => l.hotkeys);
    const pick = allKeys[new Date().getDate() % allKeys.length];
    document.getElementById("sd-hotkey").innerHTML = `
      <div class="text-center" style="padding:8px 0">
        <span class="kbd" style="font-size:1.15rem;padding:8px 18px">${esc(pick.keys)}</span>
        <p class="small muted mt-2 mb-0">${esc(pick.action)}</p>
      </div>`;
  }
  init().catch(() => { document.getElementById("sd-tree").innerHTML = THP.errorHtml(); });
})();