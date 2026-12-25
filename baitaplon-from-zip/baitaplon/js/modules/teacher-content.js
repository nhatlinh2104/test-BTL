/* Giảng viên: CRUD bài thực hành & bài giảng (2 màn hình dùng chung engine) */
(function () {
  if (!window.THP) return;
  const { esc, icon, toast, skelRows, emptyHtml, statusBadge, fmtDate, debounce, qs, PAGE } = THP;
  const MODE = PAGE === "teacher-practice" ? "practice" : "lesson";
  const ENTITY = MODE === "practice" ? "practices" : "lessons";
  const PAGE_SIZE = 6;
  let page = 1;
  let db = API.snapshot();

  const CH_SW = { ch1: "Word", ch2: "Excel", ch3: "PowerPoint" };
  function swShortOfPractice(p) { return db.softwaretitles.find((s) => s.id === p.softwareId)?.short || "Word"; }
  function swShortOfChapter(chid) { return CH_SW[chid] || "Word"; }

  function targetOptions(swShort) {
    const cfg = SIM.RIBBONS[swShort] || SIM.RIBBONS.Word;
    const opts = [];
    cfg.tabs.forEach(([t, l]) => opts.push([t, "Tab " + l]));
    Object.entries(cfg.ribbons).forEach(([tab, groups]) => groups.forEach((g) => g.b.forEach(([t, , label]) => {
      if (!opts.some((o) => o[0] === t)) opts.push([t, `${label} (${tab.replace("tab-", "")})`]);
    })));
    const extras = {
      Word: [["doc-title", "Tiêu đề trong tài liệu"], ["doc-para", "Đoạn văn trong tài liệu"]],
      Excel: [["cell-e2", "Ô E2"], ["cell-e3", "Ô E3"], ["cell-e4", "Ô E4"], ["cell-e5", "Ô E5 (ô tổng)"], ["formula-bar", "Thanh công thức"]],
      PowerPoint: [["slide-title", "Khung tiêu đề slide"], ["slide-body", "Thân slide"]]
    };
    return opts.concat(extras[swShort] || []);
  }
  const targetSelect = (swShort, val, cls) => `<select class="select ${cls}" style="min-width:150px">${targetOptions(swShort).map(([t, l]) => `<option value="${t}" ${t === val ? "selected" : ""}>${esc(l)}</option>`).join("")}</select>`;

  /* ---------------- bảng ---------------- */
  async function render() {
    db = API.snapshot();
    const wrap = document.getElementById("tc-table");
    wrap.innerHTML = skelRows(5);
    const search = document.getElementById("tc-search").value;
    const f1 = document.getElementById("tc-filter1").value;
    const status = document.getElementById("tc-filter2").value;
    const sortMode = document.getElementById("tc-sort").value;
    const filter = { status };
    filter[MODE === "practice" ? "softwareId" : "chapterId"] = f1;
    let { items } = await API.list(ENTITY, { search, searchFields: ["title", "description", "summary"], filter });
    items.sort((a, b) => {
      if (sortMode === "title") return a.title.localeCompare(b.title, "vi");
      if (sortMode === "steps") return (b.steps?.length || 0) - (a.steps?.length || 0);
      if (sortMode === "duration") return (b.duration || 0) - (a.duration || 0);
      return new Date(b.updatedAt) - new Date(a.updatedAt);
    });
    const total = items.length;
    const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
    if (page > pages) page = pages;
    const shown = items.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

    if (!total) {
      wrap.innerHTML = emptyHtml("Không có bài nào khớp bộ lọc", "Thử xóa từ khóa hoặc bấm nút Tạo mới.", "🗂");
      return;
    }
    const rows = shown.map((it) => {
      if (MODE === "practice") {
        const sw = db.softwaretitles.find((s) => s.id === it.softwareId);
        const ch = db.chapters.find((c) => c.id === it.chapterId);
        return `<tr>
          <td><b>${esc(it.title)}</b><br><span class="small muted">${esc(it.description.slice(0, 70))}${it.description.length > 70 ? "…" : ""}</span></td>
          <td>${THP.swChip(sw?.short)}</td>
          <td class="small mono">${esc(ch?.code || "—")}</td>
          <td class="mono">${it.steps.length} bước</td>
          <td><span class="chip chip-ink">${esc(it.level)}</span></td>
          <td>${statusBadge(it.status)}</td>
          <td class="small muted">${fmtDate(it.updatedAt)}</td>
          <td><div class="row-actions">
            <button class="btn btn-ghost btn-icon btn-sm" data-view="${it.id}" title="Xem">${icon("eye", 15)}</button>
            <button class="btn btn-ghost btn-icon btn-sm" data-edit="${it.id}" title="Sửa">${icon("edit", 15)}</button>
            <button class="btn btn-ghost btn-icon btn-sm" data-del="${it.id}" title="Xóa" style="color:var(--danger)">${icon("trash", 15)}</button>
          </div></td>
        </tr>`;
      }
      const ch = db.chapters.find((c) => c.id === it.chapterId);
      return `<tr>
        <td><b>${esc(it.title)}</b><br><span class="small muted">${esc(it.summary.slice(0, 70))}${it.summary.length > 70 ? "…" : ""}</span></td>
        <td><span class="chip" style="background:color-mix(in srgb,${ch?.color || "#888"} 12%,transparent);color:${ch?.color || "#888"}">${esc(ch?.code || "—")}</span></td>
        <td class="mono">${it.duration}′</td>
        <td class="mono">${it.sections.length} mục</td>
        <td class="mono">${it.hotkeys.length} phím</td>
        <td>${statusBadge(it.status)}</td>
        <td class="small muted">${fmtDate(it.updatedAt)}</td>
        <td><div class="row-actions">
          <button class="btn btn-ghost btn-icon btn-sm" data-view="${it.id}" title="Xem">${icon("eye", 15)}</button>
          <button class="btn btn-ghost btn-icon btn-sm" data-edit="${it.id}" title="Sửa">${icon("edit", 15)}</button>
          <button class="btn btn-ghost btn-icon btn-sm" data-del="${it.id}" title="Xóa" style="color:var(--danger)">${icon("trash", 15)}</button>
        </div></td>
      </tr>`;
    }).join("");
    const heads = MODE === "practice"
      ? ["Bài thực hành", "Phần mềm", "Chương", "Số bước", "Mức độ", "Trạng thái", "Cập nhật", ""]
      : ["Bài giảng", "Chương", "Thời lượng", "Nội dung", "Hotkey", "Trạng thái", "Cập nhật", ""];
    wrap.innerHTML = `
      <div class="table-wrap"><table class="table">
        <thead><tr>${heads.map((h) => `<th>${h}</th>`).join("")}</tr></thead>
        <tbody>${rows}</tbody>
      </table></div>
      <div class="table-foot">
        <span>${total} bài · trang ${page}/${pages}</span>
        <div class="pager">
          <button data-pg="${page - 1}" ${page === 1 ? "disabled" : ""}>←</button>
          ${Array.from({ length: pages }, (_, i) => `<button data-pg="${i + 1}" class="${i + 1 === page ? "on" : ""}">${i + 1}</button>`).join("")}
          <button data-pg="${page + 1}" ${page === pages ? "disabled" : ""}>→</button>
        </div>
      </div>`;
    wrap.querySelectorAll("[data-pg]").forEach((b) => b.onclick = () => { page = Number(b.dataset.pg); render(); });
    wrap.querySelectorAll("[data-view]").forEach((b) => b.onclick = () => viewItem(b.dataset.view));
    wrap.querySelectorAll("[data-edit]").forEach((b) => b.onclick = () => openForm(b.dataset.edit));
    wrap.querySelectorAll("[data-del]").forEach((b) => b.onclick = () => delItem(b.dataset.del));
  }

  /* ---------------- xem ---------------- */
  function viewItem(id) {
    const it = db[ENTITY].find((x) => x.id === id);
    if (!it) return;
    const { el, close } = THP.openDrawer(`
      <div class="drawer-head">
        <div><h3 class="mb-0">${esc(it.title)}</h3><span class="small muted mono">${esc(it.id)} · cập nhật ${fmtDate(it.updatedAt, true)}</span></div>
        <button class="btn btn-ghost btn-icon btn-sm" data-x>${icon("x", 16)}</button>
      </div>
      <div class="drawer-body">
        <div class="flex flex-wrap mb-2">${statusBadge(it.status)}
          ${MODE === "practice" ? `${THP.swChip(swShortOfPractice(it))}<span class="chip chip-ink">${esc(it.level)}</span>` : `<span class="chip chip-ink">${it.duration} phút</span>`}
        </div>
        <p class="small muted">${esc(MODE === "practice" ? it.description : it.summary)}</p>
        ${MODE === "practice" ? `
          <h4 style="font-size:.85rem;text-transform:uppercase;letter-spacing:.08em;color:var(--ink-2)">Chuỗi bước thao tác</h4>
          ${it.steps.map((s, i) => `<div class="step-item"><span class="step-n">${i + 1}</span><div><div class="step-txt">${esc(s.instruction)}</div><div class="small muted mono mt-1">🎯 ${esc(s.target)} · 💡 ${esc(s.hint)}</div></div></div>`).join("")}
          <a class="btn btn-word mt-3" style="width:100%" href="visitor-practice-preview.html?practice=${it.id}">▶ Xem thử trên giao diện mô phỏng</a>
        ` : `
          ${it.sections.map((s, i) => `<section class="mb-2"><h4>${i + 1}. ${esc(s.h)}</h4><p class="small muted mb-0">${esc(s.p)}</p></section>`).join("")}
          <h4 style="font-size:.85rem;text-transform:uppercase;letter-spacing:.08em;color:var(--ink-2)">Phím tắt dạy trong bài</h4>
          ${it.hotkeys.map((h) => `<div class="flex-between small" style="padding:6px 0;border-bottom:1px dashed var(--line)"><span class="kbd">${esc(h.keys)}</span><span style="flex:1;margin-left:10px">${esc(h.action)}</span><span class="mono muted">${esc(h.target)}</span></div>`).join("")}
        `}
      </div>`);
    el.querySelector("[data-x]").onclick = close;
  }

  /* ---------------- xóa ---------------- */
  async function delItem(id) {
    const it = db[ENTITY].find((x) => x.id === id);
    const refs = MODE === "practice"
      ? db.submissions.filter((s) => s.practiceId === id).length
      : db.progress.filter((p) => p.lessonId === id).length;
    const ok = await THP.confirm({
      title: "Xóa bài này?",
      message: `"<b>${esc(it.title)}</b>" sẽ bị xóa vĩnh viễn.${refs ? `<br><br>⚠️ Có <b>${refs}</b> ${MODE === "practice" ? "bài nộp" : "bản ghi tiến độ"} liên quan — chúng sẽ hiển thị "nội dung đã xóa".` : ""}`,
      okText: "Xóa vĩnh viễn", danger: true
    });
    if (!ok) return;
    await API.remove(ENTITY, id);
    toast("Đã xóa bài.", "success");
    render();
  }

  /* ---------------- form ---------------- */
  function openForm(id) {
    db = API.snapshot();
    const it = id ? db[ENTITY].find((x) => x.id === id) : null;
    if (MODE === "practice") practiceForm(it);
    else lessonForm(it);
  }

  function practiceForm(it) {
    const sws = db.softwaretitles;
    const chs = db.chapters;
    let steps = it ? it.steps.map((s) => ({ ...s })) : [{ target: "btn-save", instruction: "", hint: "" }];
    const { el, close } = THP.openModal(`
      <div class="modal-head"><h3>${it ? "Sửa bài thực hành" : "Tạo bài thực hành mới"}</h3><button class="btn btn-ghost btn-icon btn-sm" data-x>${icon("x", 16)}</button></div>
      <div class="modal-body">
        <form id="pf" novalidate>
          <div class="field"><label>Tên bài <span class="req">*</span></label><input class="input" name="title" value="${esc(it?.title || "")}" placeholder="VD: Định dạng tiêu đề báo cáo"><div class="err-msg"></div></div>
          <div class="form-row">
            <div class="field"><label>Phần mềm</label><select class="select" name="softwareId">${sws.map((s) => `<option value="${s.id}" ${it?.softwareId === s.id ? "selected" : ""}>${esc(s.short)}</option>`).join("")}</select></div>
            <div class="field"><label>Chương</label><select class="select" name="chapterId">${chs.map((c) => `<option value="${c.id}" ${it?.chapterId === c.id ? "selected" : ""}>${esc(c.code)} · ${esc(c.title)}</option>`).join("")}</select></div>
          </div>
          <div class="form-row">
            <div class="field"><label>Mức độ</label><select class="select" name="level">${["Cơ bản", "Trung bình", "Nâng cao"].map((l) => `<option ${it?.level === l ? "selected" : ""}>${l}</option>`).join("")}</select></div>
            <div class="field"><label>Trạng thái</label><select class="select" name="status"><option value="published" ${it?.status !== "draft" ? "selected" : ""}>Đã xuất bản</option><option value="draft" ${it?.status === "draft" ? "selected" : ""}>Bản nháp</option></select></div>
          </div>
          <div class="field"><label>Mô tả <span class="req">*</span></label><textarea class="textarea" name="description" placeholder="Bài này dạy thao tác gì, vì sao quan trọng?">${esc(it?.description || "")}</textarea><div class="err-msg"></div></div>
          <div class="field">
            <label>Chuỗi bước thao tác <span class="req">*</span></label>
            <div class="hint mb-1">Mỗi bước = một đích bấm trên giao diện mô phỏng + câu hướng dẫn + gợi ý khi sai.</div>
            <div id="pf-steps"></div>
            <button type="button" class="btn btn-ghost btn-sm mt-1" id="pf-add">+ Thêm bước</button>
            <div class="err-msg" id="pf-steps-err"></div>
          </div>
        </form>
      </div>
      <div class="modal-foot"><button class="btn btn-ghost" data-cancel>Hủy</button><button class="btn btn-ppt" id="pf-save">${it ? "Lưu thay đổi" : "Tạo bài"}</button></div>`, { lg: true });

    const form = el.querySelector("#pf");
    const stepsBox = el.querySelector("#pf-steps");
    function renderStepRows() {
      const swShort = sws.find((s) => s.id === form.elements.softwareId.value)?.short || "Word";
      stepsBox.innerHTML = steps.map((s, i) => `
        <div class="card card-pad-sm mb-1" style="box-shadow:none" data-step="${i}">
          <div class="flex-between mb-1"><b class="small mono">Bước ${i + 1}</b>
            <button type="button" class="btn btn-ghost btn-icon btn-sm" data-rm="${i}" style="color:var(--danger)" ${steps.length === 1 ? "disabled" : ""}>${icon("trash", 14)}</button></div>
          <div class="grid" style="grid-template-columns:1fr;gap:8px">
            ${targetSelect(swShort, s.target, "pf-target")}
            <input class="input pf-inst" placeholder="Câu hướng dẫn, VD: Bấm nút Bold để in đậm tiêu đề." value="${esc(s.instruction)}">
            <input class="input pf-hint" placeholder="Gợi ý khi bấm sai (vị trí nút…)" value="${esc(s.hint)}">
          </div>
        </div>`).join("");
      stepsBox.querySelectorAll("[data-rm]").forEach((b) => b.onclick = () => { collect(); steps.splice(Number(b.dataset.rm), 1); renderStepRows(); });
    }
    function collect() {
      stepsBox.querySelectorAll("[data-step]").forEach((row, i) => {
        steps[i] = {
          target: row.querySelector(".pf-target").value,
          instruction: row.querySelector(".pf-inst").value.trim(),
          hint: row.querySelector(".pf-hint").value.trim()
        };
      });
    }
    form.elements.softwareId.onchange = () => { collect(); steps.forEach((s) => s.target = "btn-save"); renderStepRows(); };
    el.querySelector("#pf-add").onclick = () => { collect(); steps.push({ target: "btn-save", instruction: "", hint: "" }); renderStepRows(); };
    renderStepRows();

    el.querySelector("[data-x]").onclick = close;
    el.querySelector("[data-cancel]").onclick = close;
    el.querySelector("#pf-save").onclick = async () => {
      const data = THP.validate(form, {
        title: { required: true, min: 6, max: 90 },
        description: { required: true, min: 10, max: 300 }
      });
      collect();
      const badStep = steps.findIndex((s) => s.instruction.length < 5);
      const errEl = el.querySelector("#pf-steps-err");
      const stepsField = errEl.closest(".field");
      stepsField.classList.toggle("invalid", badStep >= 0);
      if (badStep >= 0) errEl.textContent = `Bước ${badStep + 1} thiếu câu hướng dẫn (tối thiểu 5 ký tự).`;
      if (!data || badStep >= 0) return;
      const payload = { ...data, level: form.elements.level.value, status: form.elements.status.value, steps };
      if (it) await API.update("practices", it.id, payload);
      else await API.create("practices", payload);
      close();
      toast(it ? "Đã cập nhật bài thực hành." : "Đã tạo bài thực hành mới.", "success");
      render();
    };
  }

  function lessonForm(it) {
    const chs = db.chapters;
    let hotkeys = it ? it.hotkeys.map((h) => ({ ...h })) : [{ keys: "", action: "", target: "btn-save" }];
    const sectionsText = it ? it.sections.map((s) => `${s.h} | ${s.p}`).join("\n") : "";
    const { el, close } = THP.openModal(`
      <div class="modal-head"><h3>${it ? "Sửa bài giảng" : "Soạn bài giảng mới"}</h3><button class="btn btn-ghost btn-icon btn-sm" data-x>${icon("x", 16)}</button></div>
      <div class="modal-body">
        <form id="lf" novalidate>
          <div class="field"><label>Tên bài giảng <span class="req">*</span></label><input class="input" name="title" value="${esc(it?.title || "")}" placeholder="VD: Hàm IF phân loại điểm"><div class="err-msg"></div></div>
          <div class="form-row">
            <div class="field"><label>Chương</label><select class="select" name="chapterId">${chs.map((c) => `<option value="${c.id}" ${it?.chapterId === c.id ? "selected" : ""}>${esc(c.code)} · ${esc(c.title)}</option>`).join("")}</select></div>
            <div class="field"><label>Thời lượng (phút) <span class="req">*</span></label><input class="input" name="duration" type="number" value="${it?.duration || 25}"><div class="err-msg"></div></div>
          </div>
          <div class="form-row">
            <div class="field"><label>Trạng thái</label><select class="select" name="status"><option value="published" ${it?.status !== "draft" ? "selected" : ""}>Đã xuất bản</option><option value="draft" ${it?.status === "draft" ? "selected" : ""}>Bản nháp</option></select></div>
            <div class="field"><label>Tóm tắt <span class="req">*</span></label><input class="input" name="summary" value="${esc(it?.summary || "")}" placeholder="Một câu nêu ý chính của bài"><div class="err-msg"></div></div>
          </div>
          <div class="field">
            <label>Nội dung các mục <span class="req">*</span></label>
            <textarea class="textarea" name="sections" style="min-height:130px" placeholder="Mỗi dòng một mục, dạng: Tiêu đề | Nội dung&#10;VD: Ribbon là gì? | Ribbon là dải công cụ...">${esc(sectionsText)}</textarea>
            <div class="hint">Mỗi dòng = một mục: <code>Tiêu đề | Nội dung chi tiết</code></div>
            <div class="err-msg"></div>
          </div>
          <div class="field">
            <label>Phím tắt tương tác</label>
            <div id="lf-keys"></div>
            <button type="button" class="btn btn-ghost btn-sm mt-1" id="lf-add">+ Thêm phím tắt</button>
          </div>
        </form>
      </div>
      <div class="modal-foot"><button class="btn btn-ghost" data-cancel>Hủy</button><button class="btn btn-ppt" id="lf-save">${it ? "Lưu thay đổi" : "Tạo bài giảng"}</button></div>`, { lg: true });

    const form = el.querySelector("#lf");
    const keysBox = el.querySelector("#lf-keys");
    function renderKeys() {
      const swShort = swShortOfChapter(form.elements.chapterId.value);
      keysBox.innerHTML = hotkeys.map((h, i) => `
        <div class="flex mb-1" data-key="${i}" style="align-items:flex-start">
          <input class="input" style="width:110px;flex:none" placeholder="Ctrl+S" value="${esc(h.keys)}" data-f="keys">
          <input class="input" style="flex:1" placeholder="Tác dụng" value="${esc(h.action)}" data-f="action">
          ${targetSelect(swShort, h.target, "lf-target")}
          <button type="button" class="btn btn-ghost btn-icon btn-sm" data-rm="${i}" style="color:var(--danger)">${icon("trash", 14)}</button>
        </div>`).join("");
      keysBox.querySelectorAll("[data-rm]").forEach((b) => b.onclick = () => { collectKeys(); hotkeys.splice(Number(b.dataset.rm), 1); renderKeys(); });
    }
    function collectKeys() {
      keysBox.querySelectorAll("[data-key]").forEach((row, i) => {
        hotkeys[i] = {
          keys: row.querySelector('[data-f="keys"]').value.trim(),
          action: row.querySelector('[data-f="action"]').value.trim(),
          target: row.querySelector(".lf-target").value
        };
      });
    }
    form.elements.chapterId.onchange = () => { collectKeys(); renderKeys(); };
    el.querySelector("#lf-add").onclick = () => { collectKeys(); hotkeys.push({ keys: "", action: "", target: "btn-save" }); renderKeys(); };
    renderKeys();

    el.querySelector("[data-x]").onclick = close;
    el.querySelector("[data-cancel]").onclick = close;
    el.querySelector("#lf-save").onclick = async () => {
      const data = THP.validate(form, {
        title: { required: true, min: 6, max: 90 },
        summary: { required: true, min: 10, max: 200 },
        duration: { required: true, number: true, minVal: 5, maxVal: 180, numMsg: "Thời lượng từ 5 đến 180 phút." },
        sections: {
          required: true,
          custom: (v) => v.split("\n").filter((l) => l.includes("|") && l.split("|")[0].trim() && l.split("|").slice(1).join("|").trim()).length ? "" : "Cần ít nhất 1 dòng đúng dạng 'Tiêu đề | Nội dung'."
        }
      });
      if (!data) return;
      collectKeys();
      const sections = data.sections.split("\n").map((l) => l.split("|")).filter((p) => p.length >= 2 && p[0].trim() && p.slice(1).join("|").trim())
        .map((p) => ({ h: p[0].trim(), p: p.slice(1).join("|").trim() }));
      const payload = {
        title: data.title, chapterId: form.elements.chapterId.value, duration: Number(data.duration),
        status: form.elements.status.value, summary: data.summary, sections,
        hotkeys: hotkeys.filter((h) => h.keys && h.action)
      };
      if (it) await API.update("lessons", it.id, payload);
      else await API.create("lessons", payload);
      close();
      toast(it ? "Đã cập nhật bài giảng." : "Đã tạo bài giảng mới.", "success");
      render();
    };
  }

  /* ---------------- init ---------------- */
  const f1 = document.getElementById("tc-filter1");
  if (MODE === "practice") {
    f1.innerHTML = `<option value="all">Mọi phần mềm</option>` + db.softwaretitles.map((s) => `<option value="${s.id}">${esc(s.short)}</option>`).join("");
  } else {
    f1.innerHTML = `<option value="all">Mọi chương</option>` + db.chapters.map((c) => `<option value="${c.id}">${esc(c.code)} · ${esc(c.title)}</option>`).join("");
  }
  document.getElementById("tc-search").addEventListener("input", debounce(() => { page = 1; render(); }));
  f1.addEventListener("change", () => { page = 1; render(); });
  document.getElementById("tc-filter2").addEventListener("change", () => { page = 1; render(); });
  document.getElementById("tc-sort").addEventListener("change", render);
  document.getElementById("tc-new").onclick = () => openForm(null);
  render();
  if (qs("new")) openForm(null);
})();