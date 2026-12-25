/* Thực hành mô phỏng (Cách 1): bấm từng bước, kiểm tra tức thì, nộp bài */
(function () {
  if (!window.THP) return;
  const { esc, icon, toast, skelRows, emptyHtml, qs, fmtDuration } = THP;

  let db, sw, practice = null, sim = null;
  let stepIdx = 0, mistakes = 0, hintsUsed = 0, seconds = 0, timer = null, finished = false, submitted = false;
  const simEl = document.getElementById("pd-sim");

  function startTimer() {
    stopTimer();
    timer = setInterval(() => {
      seconds++;
      document.getElementById("pd-timer").textContent =
        String(Math.floor(seconds / 60)).padStart(2, "0") + ":" + String(seconds % 60).padStart(2, "0");
    }, 1000);
  }
  function stopTimer() { if (timer) { clearInterval(timer); timer = null; } }

  function renderSteps() {
    const total = practice.steps.length;
    document.getElementById("pd-count").textContent = `${stepIdx}/${total}`;
    document.getElementById("pd-bar").style.width = (stepIdx / total) * 100 + "%";
    document.getElementById("pd-steps").innerHTML = practice.steps.map((s, i) => `
      <div class="step-item ${i < stepIdx ? "done" : i === stepIdx ? "current" : ""}">
        <span class="step-n">${i < stepIdx ? "✓" : i + 1}</span>
        <div>
          <div class="step-txt">${esc(s.instruction)}</div>
          ${i === stepIdx && !finished ? `<div class="step-hint" id="pd-live-hint" style="display:none">💡 ${esc(s.hint)}</div>` : ""}
        </div>
      </div>`).join("");
    sim.highlight(!finished && stepIdx < total ? practice.steps[stepIdx].target : null);
  }

  function finish() {
    finished = true;
    stopTimer();
    sim.highlight(null);
    document.getElementById("pd-submit-zone").innerHTML = `
      <hr class="rule" style="margin:16px 0">
      <div class="text-center">
        <div style="font-size:2rem">🎉</div>
        <b>Hoàn thành cả ${practice.steps.length} bước!</b>
        <p class="small muted mt-1">Thời gian ${fmtDuration(seconds)} · ${mistakes} lần bấm sai · ${hintsUsed} gợi ý</p>
        <button class="btn btn-excel" id="pd-submit" style="width:100%">📤 Nộp bài cho giảng viên</button>
        <a class="small mt-1" style="display:block" href="student-submission-result.html">Xem các bài đã nộp →</a>
      </div>`;
    document.getElementById("pd-submit").onclick = submit;
    toast("Hoàn thành! Bấm 'Nộp bài' để giảng viên chấm điểm.", "success");
  }

  async function submit() {
    if (submitted) return;
    const me = THP.user();
    const btn = document.getElementById("pd-submit");
    btn.disabled = true; btn.textContent = "Đang nộp…";
    const sub = await API.create("submissions", {
      practiceId: practice.id, studentId: me.id, status: "pending", score: null, feedback: "",
      stepsDone: stepIdx, stepsTotal: practice.steps.length, durationSec: seconds,
      mistakes, hintsUsed, submittedAt: new Date().toISOString(), gradedAt: null
    });
    submitted = true;
    const teachers = (API.snapshot().users || []).filter((u) => u.role === "teacher" && u.status === "active");
    for (const t of teachers) await THP.notify(t.id, `${me.name} vừa nộp bài "${practice.title}" — chờ chấm.`, "info");
    THP.openModal(`
      <div class="modal-head"><h3>📤 Đã nộp bài thành công</h3></div>
      <div class="modal-body text-center">
        <div style="font-size:2.6rem">✅</div>
        <p><b>${esc(practice.title)}</b> đang chờ giảng viên chấm.</p>
        <div class="grid grid-3 small mt-2">
          <div class="card card-pad-sm"><b class="mono" style="font-size:1.2rem">${fmtDuration(seconds)}</b><br><span class="muted">Thời gian</span></div>
          <div class="card card-pad-sm"><b class="mono" style="font-size:1.2rem">${mistakes}</b><br><span class="muted">Lần sai</span></div>
          <div class="card card-pad-sm"><b class="mono" style="font-size:1.2rem">${hintsUsed}</b><br><span class="muted">Gợi ý</span></div>
        </div>
        <p class="small muted mt-2">Mã bài nộp: <code class="kbd">${esc(sub.id)}</code></p>
      </div>
      <div class="modal-foot">
        <button class="btn btn-ghost" data-stay>Luyện bài khác</button>
        <a class="btn btn-word" href="student-submission-result.html">Xem kết quả nộp bài</a>
      </div>`);
    document.querySelector("[data-stay]").onclick = THP.closeModal;
    btn.textContent = "✓ Đã nộp — chờ chấm";
  }

  function loadPractice(pid) {
    practice = db.practices.find((p) => p.id === pid);
    if (!practice) return;
    stepIdx = 0; mistakes = 0; hintsUsed = 0; seconds = 0; finished = false; submitted = false;
    document.getElementById("pd-mistakes").textContent = "0";
    document.getElementById("pd-timer").textContent = "00:00";
    document.getElementById("pd-submit-zone").innerHTML = "";
    document.getElementById("pd-title").textContent = practice.title;
    document.getElementById("pd-desc").textContent = practice.description;
    const swShort = db.softwaretitles.find((s) => s.id === practice.softwareId)?.short || "Word";
    sim = SIM.mount(simEl, swShort);
    sim.onClick((target, el) => {
      if (finished || submitted) { sim.apply(target); return; }
      if (stepIdx === 0 && seconds === 0) startTimer();
      const expected = practice.steps[stepIdx].target;
      if (target === expected) {
        sim.apply(target);
        sim.markDone(target);
        stepIdx++;
        renderSteps();
        if (stepIdx >= practice.steps.length) finish();
      } else {
        mistakes++;
        document.getElementById("pd-mistakes").textContent = mistakes;
        el.classList.add("sim-shake");
        setTimeout(() => el.classList.remove("sim-shake"), 450);
        toast(`Chưa đúng bước ${stepIdx + 1}. Đọc hướng dẫn đang tô vàng bên phải nhé!`, "warn");
      }
    });
    renderSteps();
    startTimer();
    history.replaceState(null, "", "?practice=" + practice.id);
  }

  function renderSelect() {
    const list = db.practices.filter((p) => p.softwareId === sw && p.status === "published");
    const sel = document.getElementById("pd-practice");
    sel.innerHTML = list.map((p) => `<option value="${p.id}">${esc(p.title)} · ${esc(p.level)}</option>`).join("");
    if (list.length) loadPractice(list[0].id);
    else { stopTimer(); simEl.innerHTML = emptyHtml("Chưa có bài thực hành cho phần mềm này", "Giảng viên sẽ sớm bổ sung.", "⌨"); document.getElementById("pd-steps").innerHTML = ""; }
  }

  async function init() {
    simEl.innerHTML = skelRows(5);
    db = API.snapshot();
    const wantPractice = qs("practice");
    const fromQuery = wantPractice && db.practices.find((p) => p.id === wantPractice);
    sw = fromQuery ? fromQuery.softwareId : (THP.prefs().defaultSoftware || "sw1");
    const tabsEl = document.getElementById("pd-tabs");
    tabsEl.innerHTML = db.softwaretitles.map((s) => `
      <button class="tab-btn ${s.id === sw ? "on" : ""}" data-sw="${s.id}" style="--tab-color:${s.color}">
        <span class="soft-ico" style="background:${s.color};width:24px;height:24px;font-size:.7rem;border-radius:6px;box-shadow:none">${s.letter}</span>${esc(s.short)}
      </button>`).join("");
    tabsEl.querySelectorAll("[data-sw]").forEach((b) => b.onclick = async () => {
      if (!finished && stepIdx > 0) {
        const ok = await THP.confirm({ title: "Đổi phần mềm?", message: "Tiến độ bài đang làm sẽ mất. Tiếp tục chứ?", okText: "Đổi tab" });
        if (!ok) return;
      }
      sw = b.dataset.sw;
      tabsEl.querySelectorAll(".tab-btn").forEach((x) => x.classList.toggle("on", x === b));
      renderSelect();
    });
    document.getElementById("pd-practice").onchange = async (e) => {
      if (!finished && stepIdx > 0) {
        const ok = await THP.confirm({ title: "Đổi bài thực hành?", message: "Tiến độ bài đang làm sẽ mất. Tiếp tục chứ?", okText: "Đổi bài" });
        if (!ok) { e.target.value = practice.id; return; }
      }
      loadPractice(e.target.value);
    };
    document.getElementById("pd-reset").onclick = async () => {
      if (stepIdx > 0 && !finished) {
        const ok = await THP.confirm({ title: "Làm lại từ đầu?", message: "Toàn bộ bước đã làm và thời gian sẽ đặt lại.", okText: "Làm lại", danger: true });
        if (!ok) return;
      }
      loadPractice(practice.id);
      toast("Đã đặt lại bài thực hành.", "info");
    };
    document.getElementById("pd-hint").onclick = () => {
      const h = document.getElementById("pd-live-hint");
      if (h) {
        if (h.style.display === "none") { hintsUsed++; h.style.display = "block"; }
        else h.style.display = "none";
      } else toast("Bài đã hoàn thành, không cần gợi ý nữa!", "info");
    };
    renderSelect();
    if (fromQuery) { document.getElementById("pd-practice").value = fromQuery.id; loadPractice(fromQuery.id); }
  }
  init();
  window.addEventListener("beforeunload", stopTimer);
})();