/* Khách: tổng quan khóa học / trải nghiệm thực hành mẫu / góp ý chủ đề */
(function () {
  if (!window.THP) return;
  const { esc, icon, toast, validate, PAGE, debounce, skelRows, emptyHtml, timeAgo, qs } = THP;

  /* ============ TỔNG QUAN KHÓA HỌC ============ */
  if (PAGE === "visitor-overview") {
    const listEl = document.getElementById("ov-list");
    const search = document.getElementById("ov-search");
    const branch = document.getElementById("ov-branch");
    let openId = null;

    async function render() {
      listEl.innerHTML = skelRows(5);
      const db = API.snapshot();
      const { items } = await API.list("chapters", {
        search: search.value, searchFields: ["title", "description", "code"],
        filter: { branch: branch.value }, sort: { key: "order" }
      });
      document.getElementById("ov-stats").innerHTML = [
        ["Chương", db.chapters.length], ["Bài giảng", db.lessons.length],
        ["Bài thực hành", db.practices.length], ["Bộ trắc nghiệm", db.quizzes.length],
        ["Phần mềm", db.softwaretitles.length]
      ].map(([k, v]) => `<div class="flex-between" style="padding:5px 0;border-bottom:1px dashed var(--line)"><span class="muted">${k}</span><b class="mono">${v}</b></div>`).join("");

      if (!items.length) { listEl.innerHTML = emptyHtml("Không tìm thấy chương phù hợp", "Thử từ khóa khác hoặc chọn 'Tất cả nhánh'.", "🔍"); return; }
      listEl.innerHTML = items.map((c) => {
        const lessons = db.lessons.filter((l) => l.chapterId === c.id);
        const practices = db.practices.filter((p) => p.chapterId === c.id);
        const quizzes = db.quizzes.filter((q) => q.chapterId === c.id);
        const open = openId === c.id;
        return `<article class="card mb-2" style="border-left:6px solid ${c.color};padding:0;overflow:hidden">
          <button type="button" class="ov-toggle" data-id="${c.id}" style="all:unset;display:block;width:100%;cursor:pointer;padding:18px 20px;box-sizing:border-box">
            <div class="flex-between">
              <div class="flex">
                <span class="mono" style="color:${c.color};font-weight:700;font-size:.8rem">${esc(c.code)}</span>
                <b style="font-size:1.02rem">${esc(c.title)}</b>
                ${c.status !== "published" ? '<span class="chip chip-amber">Sắp mở</span>' : ""}
              </div>
              <span class="mono muted" style="transition:transform .2s;${open ? "transform:rotate(90deg)" : ""}">▸</span>
            </div>
            <p class="small muted mb-0 mt-1">${esc(c.description)}</p>
            <div class="flex flex-wrap mt-1 small muted">
              <span class="chip chip-ink">${esc(c.branch)}</span>
              <span>📘 ${lessons.length} bài giảng</span><span>⌨ ${practices.length} thực hành</span><span>❓ ${quizzes.length} trắc nghiệm</span>
            </div>
          </button>
          ${open ? `<div style="padding:0 20px 20px;border-top:1.5px dashed var(--line)">
            ${lessons.length ? `<h4 class="mt-2" style="font-size:.8rem;text-transform:uppercase;letter-spacing:.08em;color:var(--ink-2)">Bài giảng lý thuyết</h4>` + lessons.map((l) => `<div class="flex-between small" style="padding:7px 0;border-bottom:1px solid var(--line)"><span>📘 ${esc(l.title)}</span><span class="mono muted">${l.duration} phút</span></div>`).join("") : ""}
            ${practices.length ? `<h4 class="mt-2" style="font-size:.8rem;text-transform:uppercase;letter-spacing:.08em;color:var(--ink-2)">Bài thực hành mô phỏng</h4>` + practices.map((p) => `<div class="flex-between small" style="padding:7px 0;border-bottom:1px solid var(--line)"><span>⌨ ${esc(p.title)}</span><span class="chip chip-ink">${esc(p.level)}</span></div>`).join("") : ""}
            ${quizzes.length ? `<h4 class="mt-2" style="font-size:.8rem;text-transform:uppercase;letter-spacing:.08em;color:var(--ink-2)">Trắc nghiệm</h4>` + quizzes.map((q) => `<div class="flex-between small" style="padding:7px 0"><span>❓ ${esc(q.title)}</span><span class="mono muted">${q.questions.length} câu</span></div>`).join("") : ""}
            <div class="mt-2"><a class="btn btn-sm btn-word" href="register.html">Đăng ký để học chương này ${icon("arrow", 14)}</a></div>
          </div>` : ""}
        </article>`;
      }).join("");
      listEl.querySelectorAll(".ov-toggle").forEach((b) => b.onclick = () => { openId = openId === b.dataset.id ? null : b.dataset.id; render(); });
    }
    search.addEventListener("input", debounce(render));
    branch.addEventListener("change", render);
    render();
  }

  /* ============ TRẢI NGHIỆM THỰC HÀNH MẪU ============ */
  if (PAGE === "visitor-preview") {
    const tabsEl = document.getElementById("pv-tabs");
    const selEl = document.getElementById("pv-practice");
    const simEl = document.getElementById("pv-sim");
    const stepsEl = document.getElementById("pv-steps");
    const demoBtn = document.getElementById("pv-demo");
    let db, sw = qs("sw") || "sw1", practice = null, sim = null, stepIdx = 0, demoTimer = null, demoOn = false;

    function stopDemo() {
      demoOn = false; clearInterval(demoTimer); demoTimer = null;
      demoBtn.innerHTML = "▶ Chạy demo";
      demoBtn.classList.remove("btn-danger"); demoBtn.classList.add("btn-ppt");
    }
    function renderSteps() {
      document.getElementById("pv-count").textContent = `${Math.min(stepIdx, practice.steps.length)}/${practice.steps.length}`;
      stepsEl.innerHTML = practice.steps.map((s, i) => `
        <div class="step-item ${i < stepIdx ? "done" : i === stepIdx ? "current" : ""}">
          <span class="step-n">${i < stepIdx ? "✓" : i + 1}</span>
          <div><div class="step-txt">${esc(s.instruction)}</div>${i === stepIdx ? `<div class="step-hint">💡 ${esc(s.hint)}</div>` : ""}</div>
        </div>`).join("");
      if (sim) sim.highlight(stepIdx < practice.steps.length ? practice.steps[stepIdx].target : null);
    }
    function loadPractice(pid) {
      stopDemo();
      practice = db.practices.find((p) => p.id === pid);
      stepIdx = 0;
      sim = SIM.mount(simEl, db.softwaretitles.find((s) => s.id === practice.softwareId).short);
      sim.onClick((target) => {
        sim.apply(target);
        if (stepIdx < practice.steps.length && target === practice.steps[stepIdx].target) {
          sim.markDone(target); stepIdx++; renderSteps();
          if (stepIdx === practice.steps.length) toast("🎉 Hoàn thành bài mẫu! Đăng ký để nộp bài thật và được chấm điểm.", "success");
        }
      });
      document.getElementById("pv-title").textContent = practice.title;
      document.getElementById("pv-desc").textContent = practice.description;
      renderSteps();
    }
    function renderSelect() {
      const list = db.practices.filter((p) => p.softwareId === sw && p.status === "published");
      selEl.innerHTML = list.map((p) => `<option value="${p.id}">${esc(p.title)} · ${esc(p.level)}</option>`).join("");
      if (list.length) loadPractice(list[0].id);
      else { simEl.innerHTML = emptyHtml("Chưa có bài mẫu cho phần mềm này", "", "⌨"); stepsEl.innerHTML = ""; }
    }
    async function init() {
      simEl.innerHTML = skelRows(5);
      db = API.snapshot();
      const want = qs("practice") && db.practices.find((p) => p.id === qs("practice"));
      if (want) sw = want.softwareId;
      tabsEl.innerHTML = db.softwaretitles.map((s) => `
        <button class="tab-btn ${s.id === sw ? "on" : ""}" data-sw="${s.id}" style="--tab-color:${s.color}">
          <span class="soft-ico" style="background:${s.color};width:24px;height:24px;font-size:.7rem;border-radius:6px;box-shadow:none">${s.letter}</span>${esc(s.short)}
        </button>`).join("");
      tabsEl.querySelectorAll("[data-sw]").forEach((b) => b.onclick = () => {
        sw = b.dataset.sw;
        tabsEl.querySelectorAll(".tab-btn").forEach((x) => x.classList.toggle("on", x === b));
        renderSelect();
      });
      selEl.onchange = () => loadPractice(selEl.value);
      document.getElementById("pv-reset").onclick = () => loadPractice(selEl.value);
      demoBtn.onclick = () => {
        if (demoOn) { stopDemo(); renderSteps(); return; }
        if (!practice) return;
        if (stepIdx >= practice.steps.length) loadPractice(selEl.value);
        demoOn = true;
        demoBtn.innerHTML = "⏸ Dừng demo";
        demoBtn.classList.add("btn-danger"); demoBtn.classList.remove("btn-ppt");
        demoTimer = setInterval(() => {
          if (stepIdx >= practice.steps.length) { stopDemo(); renderSteps(); toast("🎉 Demo hoàn tất! Đây chính là cách sinh viên học từng bước.", "success"); return; }
          const t = practice.steps[stepIdx].target;
          sim.apply(t); sim.markDone(t); stepIdx++; renderSteps();
        }, 1700);
      };
      renderSelect();
      if (want && want.softwareId === sw) { selEl.value = want.id; loadPractice(want.id); }
    }
    init();
    window.addEventListener("beforeunload", stopDemo);
  }

  /* ============ GÓP Ý CHỦ ĐỀ ============ */
  if (PAGE === "visitor-feedback") {
    const form = document.getElementById("fb-form");
    const listEl = document.getElementById("fb-list");
    const filter = document.getElementById("fb-filter");

    async function render() {
      listEl.innerHTML = skelRows(4);
      const { items } = await API.list("feedbacks", { filter: { software: filter.value }, sort: { key: "createdAt", dir: "desc" } });
      if (!items.length) { listEl.innerHTML = emptyHtml("Chưa có góp ý nào cho mục này", "Hãy là người đầu tiên đề xuất chủ đề!", "💬"); return; }
      listEl.innerHTML = items.map((f) => `
        <article class="card card-pad-sm mb-2">
          <div class="flex-between mb-1">
            <div class="flex">${THP.swChip(f.software)}<b style="font-size:.95rem">${esc(f.topic)}</b></div>
            ${THP.statusBadge(f.status)}
          </div>
          <p class="small muted mb-1">${esc(f.detail)}</p>
          <span class="small muted">👤 ${esc(f.name || "Ẩn danh")} · ${timeAgo(f.createdAt)}</span>
        </article>`).join("");
    }
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const data = validate(form, {
        topic: { required: true, min: 6, max: 100 },
        detail: { required: true, min: 15, max: 400 }
      });
      if (!data) return;
      const btn = document.getElementById("fb-btn");
      btn.disabled = true; btn.textContent = "Đang gửi…";
      await API.create("feedbacks", {
        name: data.name || "Ẩn danh", topic: data.topic,
        software: form.elements.software.value, detail: data.detail, status: "new"
      });
      const teachers = (API.snapshot().users || []).filter((u) => u.role === "teacher");
      for (const t of teachers) await THP.notify(t.id, `Góp ý chủ đề mới: "${data.topic}" (${form.elements.software.value}).`, "info");
      form.reset();
      btn.disabled = false; btn.textContent = "Gửi góp ý";
      toast("Cảm ơn bạn! Góp ý đã được gửi tới giảng viên.", "success");
      render();
    });
    filter.addEventListener("change", render);
    render();
  }
})();