/* Trắc nghiệm kèm giải thích (Cách 3) */
(function () {
  if (!window.THP) return;
  const { esc, icon, toast, skelRows, emptyHtml, qs, timeAgo } = THP;
  const KEYS = ["A", "B", "C", "D"];

  let db, quiz = null, qIdx = 0, answers = [], phase = "intro";

  function myAttempts() {
    const me = THP.user();
    return db.quizAttempts.filter((a) => a.userId === me.id).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }

  function renderList() {
    document.getElementById("qz-list").innerHTML = db.quizzes.map((q) => {
      const ch = db.chapters.find((c) => c.id === q.chapterId);
      const best = myAttempts().filter((a) => a.quizId === q.id).sort((a, b) => b.score - a.score)[0];
      return `<button type="button" class="menu-item" data-q="${q.id}" style="${quiz?.id === q.id ? "background:var(--magenta-soft);color:var(--magenta);font-weight:700" : ""}">
        <span>❓</span><span style="flex:1">${esc(q.title)}<br>
        <span class="small muted" style="font-weight:400">${q.questions.length} câu · ${esc(ch?.code || "")}</span></span>
        ${best ? `<span class="chip ${best.score >= 8 ? "chip-ok" : "chip-amber"}">${best.score}/10</span>` : ""}
      </button>`;
    }).join("");
    document.querySelectorAll("[data-q]").forEach((b) => b.onclick = () => { quiz = db.quizzes.find((x) => x.id === b.dataset.q); qIdx = 0; answers = []; phase = "intro"; render(); });

    const hist = myAttempts().slice(0, 6);
    document.getElementById("qz-history").innerHTML = hist.map((a) => {
      const q = db.quizzes.find((x) => x.id === a.quizId);
      return `<div class="flex-between small" style="padding:6px 0;border-bottom:1px dashed var(--line)">
        <span style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(q?.title || "?")}<br><span class="muted">${timeAgo(a.createdAt)}</span></span>
        <span class="chip ${a.score >= 8 ? "chip-ok" : a.score >= 5 ? "chip-amber" : "chip-danger"}">${a.score}/10</span>
      </div>`;
    }).join("") || `<p class="small muted mb-0">Chưa có lượt làm nào.</p>`;
  }

  function renderIntro() {
    const ch = db.chapters.find((c) => c.id === quiz.chapterId);
    const attempts = myAttempts().filter((a) => a.quizId === quiz.id);
    document.getElementById("qz-main").innerHTML = `
      <div class="card">
        <span class="chip chip-magenta">${esc(ch?.title || "")}</span>
        <h2 class="mt-2">${esc(quiz.title)}</h2>
        <div class="grid grid-3 mt-2">
          <div class="card card-pad-sm text-center"><b class="mono" style="font-size:1.5rem">${quiz.questions.length}</b><br><span class="small muted">câu hỏi</span></div>
          <div class="card card-pad-sm text-center"><b class="mono" style="font-size:1.5rem">${attempts.length}</b><br><span class="small muted">lượt đã làm</span></div>
          <div class="card card-pad-sm text-center"><b class="mono" style="font-size:1.5rem">${attempts.length ? Math.max(...attempts.map((a) => a.score)) : "—"}</b><br><span class="small muted">điểm cao nhất</span></div>
        </div>
        <ul class="check-list mt-3">
          <li>Chọn 1 đáp án mỗi câu, bấm "Câu tiếp" để đi tiếp.</li>
          <li>Nộp bài xong mới hiện đáp án + giải thích từng câu.</li>
          <li>Điểm hệ 10, làm lại không giới hạn — điểm tốt nhất được ghi nhận.</li>
        </ul>
        <button class="btn btn-lg mt-2" style="background:var(--magenta);border-color:var(--magenta);color:#fff" id="qz-start">▶ Bắt đầu làm bài</button>
      </div>`;
    document.getElementById("qz-start").onclick = () => { phase = "doing"; qIdx = 0; answers = new Array(quiz.questions.length).fill(null); render(); };
  }

  function renderQuestion() {
    const q = quiz.questions[qIdx];
    const picked = answers[qIdx];
    document.getElementById("qz-main").innerHTML = `
      <div class="card">
        <div class="flex-between mb-2">
          <span class="chip chip-magenta">Câu ${qIdx + 1}/${quiz.questions.length}</span>
          <span class="small muted mono">${answers.filter((a) => a !== null).length} đã trả lời</span>
        </div>
        <div class="progress pg-magenta mb-3"><span style="width:${((qIdx + 1) / quiz.questions.length) * 100}%"></span></div>
        <h2 style="font-size:1.25rem">${esc(q.q)}</h2>
        <div class="mt-2" role="radiogroup" aria-label="Đáp án">
          ${q.options.map((o, i) => `
            <button type="button" class="quiz-opt ${picked === i ? "picked" : ""}" data-opt="${i}" role="radio" aria-checked="${picked === i}">
              <span class="opt-key">${KEYS[i]}</span><span>${esc(o)}</span>
            </button>`).join("")}
        </div>
        <div class="flex-between mt-3">
          <button class="btn btn-ghost" id="qz-prev" ${qIdx === 0 ? "disabled" : ""}>← Câu trước</button>
          ${qIdx < quiz.questions.length - 1
            ? `<button class="btn btn-word" id="qz-next" ${picked === null ? "disabled" : ""}>Câu tiếp →</button>`
            : `<button class="btn" style="background:var(--magenta);border-color:var(--magenta);color:#fff" id="qz-finish" ${answers.some((a) => a === null) ? "disabled" : ""}>📤 Nộp bài & xem giải thích</button>`}
        </div>
        ${answers.some((a) => a === null) && qIdx === quiz.questions.length - 1 ? `<p class="small mt-1 mb-0" style="color:var(--warn)">Còn ${answers.filter((a) => a === null).length} câu chưa trả lời — quay lại hoàn thành nhé.</p>` : ""}
      </div>`;
    document.querySelectorAll("[data-opt]").forEach((b) => b.onclick = () => { answers[qIdx] = Number(b.dataset.opt); renderQuestion(); });
    document.getElementById("qz-prev").onclick = () => { qIdx--; renderQuestion(); };
    document.getElementById("qz-next")?.addEventListener("click", () => { qIdx++; renderQuestion(); });
    document.getElementById("qz-finish")?.addEventListener("click", finish);
  }

  async function finish() {
    const me = THP.user();
    let correct = 0;
    quiz.questions.forEach((q, i) => { if (answers[i] === q.answer) correct++; });
    const score = Math.round((correct / quiz.questions.length) * 10);
    await API.create("quizAttempts", { quizId: quiz.id, userId: me.id, score, correct, total: quiz.questions.length, answers: [...answers] });
    db = API.snapshot();
    phase = "result";
    render();
    toast(`Nộp bài thành công: ${correct}/${quiz.questions.length} câu đúng (${score}/10 điểm).`, score >= 8 ? "success" : "warn");
    renderList();
  }

  function renderResult() {
    const me = THP.user();
    const attempt = myAttempts()[0];
    const score = attempt.score;
    const ringColor = score >= 8 ? "var(--ok)" : score >= 5 ? "var(--amber)" : "var(--danger)";
    document.getElementById("qz-main").innerHTML = `
      <div class="card text-center">
        <div class="score-ring" style="background:conic-gradient(${ringColor} ${score * 36}deg, var(--paper-3) 0deg)">
          <div class="sr-in"><div><b style="color:${ringColor}">${score}</b><span>/ 10 điểm</span></div></div>
        </div>
        <h2 class="mt-2">${score >= 8 ? "🎉 Xuất sắc!" : score >= 5 ? "💪 Khá ổn, còn cải thiện được" : "📖 Cần ôn lại bài giảng"}</h2>
        <p class="muted small">${attempt.correct}/${attempt.total} câu đúng. Đọc giải thích từng câu bên dưới — đó là phần học giá trị nhất.</p>
        <div class="flex" style="justify-content:center">
          <button class="btn btn-ghost" id="qz-retry">↺ Làm lại bộ đề</button>
          <a class="btn btn-word" href="student-lesson-view.html?chapter=${quiz.chapterId}">📘 Ôn bài giảng chương này</a>
        </div>
      </div>
      <div class="mt-3">
        ${quiz.questions.map((q, i) => {
          const my = attempt.answers[i];
          const good = my === q.answer;
          return `<div class="card mb-2" style="border-left:6px solid ${good ? "var(--ok)" : "var(--danger)"}">
            <div class="flex-between mb-1">
              <b>Câu ${i + 1}. ${esc(q.q)}</b>
              <span class="chip ${good ? "chip-ok" : "chip-danger"}">${good ? "✓ Đúng" : "✗ Sai"}</span>
            </div>
            ${q.options.map((o, oi) => `
              <div class="quiz-opt ${oi === q.answer ? "correct" : oi === my ? "wrong" : ""}" style="cursor:default;margin-bottom:6px">
                <span class="opt-key">${KEYS[oi]}</span>
                <span>${esc(o)} ${oi === my ? '<span class="small muted">· bạn chọn</span>' : ""} ${oi === q.answer ? '<span class="small" style="color:var(--ok)">· đáp án đúng</span>' : ""}</span>
              </div>`).join("")}
            <div class="explain"><b>💡 Vì sao:</b> ${esc(q.explain)}</div>
          </div>`;
        }).join("")}
      </div>`;
    document.getElementById("qz-retry").onclick = () => { phase = "doing"; qIdx = 0; answers = new Array(quiz.questions.length).fill(null); render(); window.scrollTo({ top: 0, behavior: "smooth" }); };
  }

  function render() {
    if (!quiz) { document.getElementById("qz-main").innerHTML = emptyHtml("Chọn một bộ đề bên trái", "", "❓"); return; }
    if (phase === "intro") renderIntro();
    else if (phase === "doing") renderQuestion();
    else renderResult();
    renderList();
  }

  async function init() {
    document.getElementById("qz-main").innerHTML = skelRows(4);
    db = API.snapshot();
    quiz = db.quizzes.find((q) => q.id === qs("quiz")) || db.quizzes[0];
    render();
  }
  init();
})();