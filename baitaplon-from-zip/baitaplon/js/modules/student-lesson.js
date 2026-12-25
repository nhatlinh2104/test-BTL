/* Bài giảng: nội dung + menu/hotkey sống (Cách 2 — hoạt ảnh hướng dẫn menu, phím tắt) */
(function () {
  if (!window.THP) return;
  const { esc, icon, toast, skelRows, emptyHtml, qs } = THP;
  const CH_SW = { ch1: "Word", ch2: "Excel", ch3: "PowerPoint" };

  let db, lessons, current = null, sim = null, simEl = null, keyHandler = null;

  function isDone(lid) {
    const me = THP.user();
    return db.progress.some((p) => p.userId === me.id && p.lessonId === lid && p.done);
  }

  function renderList() {
    const byCh = {};
    lessons.forEach((l) => { (byCh[l.chapterId] = byCh[l.chapterId] || []).push(l); });
    document.getElementById("ls-list").innerHTML = Object.entries(byCh).map(([chid, ls]) => {
      const ch = db.chapters.find((c) => c.id === chid);
      if (!ch) return "";
      return `<div class="mb-2">
        <div class="mono small mb-1" style="color:${ch.color};font-weight:700">${esc(ch.code)} · ${esc(ch.title)}</div>
        ${ls.map((l) => `<button type="button" class="menu-item ${current?.id === l.id ? "active" : ""}" data-l="${l.id}"
          style="${current?.id === l.id ? "background:var(--word-soft);color:var(--word);font-weight:700" : ""};border-radius:8px">
          <span>${isDone(l.id) ? "✅" : "📘"}</span><span style="flex:1">${esc(l.title)}<br><span class="small muted" style="font-weight:400">${l.duration} phút</span></span>
        </button>`).join("")}
      </div>`;
    }).join("");
    document.querySelectorAll("[data-l]").forEach((b) => b.onclick = () => load(b.dataset.l));
  }

  function attachHotspots() {
    if (!sim || !current) return;
    current.hotkeys.forEach((h) => {
      const el = simEl.querySelector(`[data-target="${h.target}"]`);
      if (el && !el.querySelector(".hot-tip")) {
        el.classList.add("hotspot");
        const tip = document.createElement("span");
        tip.className = "hot-tip";
        tip.innerHTML = `${esc(h.action)} · <span class="kbd" style="background:#252c40;color:#fff;border-color:#4a5164">${esc(h.keys)}</span>`;
        el.appendChild(tip);
      }
    });
  }

  function bindKeyboard() {
    if (keyHandler) document.removeEventListener("keydown", keyHandler);
    keyHandler = (e) => {
      if (["INPUT", "TEXTAREA", "SELECT"].includes(e.target.tagName)) return;
      const combo = (e.ctrlKey ? "Ctrl+" : "") + (e.altKey ? "Alt+" : "") + (e.shiftKey ? "Shift+" : "") + (e.key.length === 1 ? e.key.toUpperCase() : e.key);
      const hit = current.hotkeys.find((h) => h.keys.toLowerCase() === combo.toLowerCase());
      if (hit) {
        e.preventDefault();
        sim.setTab && ensureTabFor(hit.target);
        sim.apply(hit.target);
        attachHotspots();
        const el = simEl.querySelector(`[data-target="${hit.target}"]`);
        if (el) { el.classList.add("pulse"); setTimeout(() => el.classList.remove("pulse"), 1300); }
        toast(`${hit.keys} — ${hit.action} ✓`, "success");
      }
    };
    document.addEventListener("keydown", keyHandler);
  }

  function ensureTabFor(target) {
    const cfg = SIM.RIBBONS[CH_SW[current.chapterId] || "Word"];
    const tab = Object.keys(cfg.ribbons).find((t) => cfg.ribbons[t].some((g) => g.b.some(([bt]) => bt === target)));
    if (tab) sim.setTab(tab);
  }

  function load(lid) {
    current = lessons.find((l) => l.id === lid) || lessons[0];
    if (!current) { document.getElementById("ls-main").innerHTML = emptyHtml("Chưa có bài giảng", "Giảng viên sẽ sớm đăng bài.", "📘"); return; }
    history.replaceState(null, "", "?lesson=" + current.id);
    const ch = db.chapters.find((c) => c.id === current.chapterId);
    const sw = CH_SW[current.chapterId] || "Word";
    const idx = lessons.indexOf(current);
    const done = isDone(current.id);
    const relatedPractice = db.practices.find((p) => p.chapterId === current.chapterId && p.status === "published");

    document.getElementById("ls-main").innerHTML = `
      <article class="card">
        <div class="flex-between mb-1">
          <span class="chip" style="background:color-mix(in srgb, ${ch.color} 12%, transparent);color:${ch.color};border-color:${ch.color}">${esc(ch.code)} · ${esc(ch.title)}</span>
          <span class="small muted mono">⏱ ${current.duration} phút</span>
        </div>
        <h2>${esc(current.title)}</h2>
        <p class="muted">${esc(current.summary)}</p>
        ${current.sections.map((s, i) => `
          <section class="mt-3">
            <h3><span class="sec-num">${String(i + 1).padStart(2, "0")}</span>${esc(s.h)}</h3>
            <p class="mb-0">${esc(s.p)}</p>
          </section>`).join("")}
      </article>

      <div class="card mt-2">
        <div class="card-title">
          <h3>⌨ Menu sống — di chuột hoặc bấm phím tắt thật</h3>
          <span class="chip chip-excel">Cách 2 · trực quan</span>
        </div>
        <p class="small muted">Đây là giao diện ${esc(sw)} mô phỏng. <b>Di chuột</b> lên các nút được đánh dấu để xem chức năng + phím tắt; <b>bấm thẳng tổ hợp phím</b> (ví dụ <span class="kbd">${esc(current.hotkeys[0]?.keys || "Ctrl+S")}</span>) để thấy hiệu ứng thật.</p>
        <div id="ls-sim"></div>
      </div>

      <div class="card mt-2">
        <div class="card-title"><h3>🗝 Bảng phím tắt của bài</h3></div>
        <div class="table-wrap" style="box-shadow:none">
          <table class="table" style="min-width:420px">
            <thead><tr><th>Phím tắt</th><th>Tác dụng</th><th>Thử ngay</th></tr></thead>
            <tbody>
              ${current.hotkeys.map((h) => `<tr>
                <td><span class="kbd">${esc(h.keys)}</span></td>
                <td>${esc(h.action)}</td>
                <td><button class="btn btn-ghost btn-sm" data-try="${esc(h.target)}" data-keys="${esc(h.keys)}" data-action="${esc(h.action)}">${icon("play", 13)} Xem hiệu ứng</button></td>
              </tr>`).join("")}
            </tbody>
          </table>
        </div>
      </div>

      <div class="flex-between mt-3">
        <button class="btn btn-ghost" id="ls-prev" ${idx === 0 ? "disabled" : ""}>← Bài trước</button>
        <button class="btn ${done ? "btn-excel" : "btn-word"}" id="ls-done">${done ? "✓ Đã hoàn thành bài này" : "Đánh dấu đã học xong"}</button>
        <button class="btn btn-ghost" id="ls-next" ${idx === lessons.length - 1 ? "disabled" : ""}>Bài sau →</button>
      </div>
      ${relatedPractice ? `<div class="card card-pad-sm mt-2 flex-between" style="border-left:6px solid var(--ppt)">
        <span class="small">Học xong lý thuyết rồi? Thực hành ngay: <b>${esc(relatedPractice.title)}</b></span>
        <a class="btn btn-ppt btn-sm" href="student-practice-do.html?practice=${relatedPractice.id}">⌨ Vào thực hành</a>
      </div>` : ""}`;

    simEl = document.getElementById("ls-sim");
    sim = SIM.mount(simEl, sw);
    sim.onClick((t) => { sim.apply(t); attachHotspots(); });
    attachHotspots();
    bindKeyboard();

    document.querySelectorAll("[data-try]").forEach((b) => b.onclick = () => {
      ensureTabFor(b.dataset.try);
      sim.apply(b.dataset.try);
      attachHotspots();
      const el = simEl.querySelector(`[data-target="${b.dataset.try}"]`);
      if (el) { el.classList.add("pulse"); setTimeout(() => el.classList.remove("pulse"), 1300); el.scrollIntoView({ block: "nearest", behavior: "smooth" }); }
      toast(`${b.dataset.keys} — ${b.dataset.action} ✓`, "success");
    });
    document.getElementById("ls-prev").onclick = () => load(lessons[idx - 1].id);
    document.getElementById("ls-next").onclick = () => load(lessons[idx + 1].id);
    document.getElementById("ls-done").onclick = async () => {
      const me = THP.user();
      const existing = db.progress.find((p) => p.userId === me.id && p.lessonId === current.id);
      if (existing) {
        await API.update("progress", existing.id, { done: !existing.done });
      } else {
        await API.create("progress", { userId: me.id, lessonId: current.id, done: true });
      }
      db = API.snapshot();
      toast(isDone(current.id) ? "Đã ghi nhận hoàn thành bài giảng! 🎉" : "Đã bỏ đánh dấu hoàn thành.", "success");
      renderList(); load(current.id);
      window.scrollTo({ top: 0, behavior: "smooth" });
    };
    renderList();
  }

  async function init() {
    document.getElementById("ls-main").innerHTML = skelRows(6);
    db = API.snapshot();
    lessons = [...db.lessons].filter((l) => l.status === "published");
    const chapterFilter = qs("chapter");
    if (chapterFilter) {
      const inCh = lessons.filter((l) => l.chapterId === chapterFilter);
      if (inCh.length) lessons = inCh;
    }
    load(qs("lesson") || lessons[0]?.id);
  }
  init();
})();