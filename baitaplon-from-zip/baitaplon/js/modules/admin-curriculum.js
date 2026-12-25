/* Quản trị: cấu hình chương học + danh mục phần mềm (CRUD 2 thực thể) */
(function () {
  if (!window.THP) return;
  const { esc, icon, toast, skelRows, emptyHtml, statusBadge, fmtDate, debounce } = THP;
  let tab = "chapters";
  const BRANCHES = ["Tin học văn phòng", "Hệ điều hành", "Mạng", "An toàn thông tin", "Tư duy thuật toán"];
  const PALETTE = ["#2451d8", "#157a4a", "#e04e1b", "#6a3bd8", "#0e8fa3", "#c81e6e", "#e8a020", "#d3312e"];

  function statusVal(s) { return s === "published" || s === "active"; }

  async function render() {
    const db = API.snapshot();
    document.getElementById("cc-n-ch").textContent = db.chapters.length;
    document.getElementById("cc-n-sw").textContent = db.softwaretitles.length;
    const wrap = document.getElementById("cc-table");
    wrap.innerHTML = skelRows(4);
    const statusF = document.getElementById("cc-status").value;
    let { items } = await API.list(tab, {
      search: document.getElementById("cc-search").value,
      searchFields: tab === "chapters" ? ["title", "code", "description", "branch"] : ["name", "short", "category"]
    });
    if (statusF !== "all") items = items.filter((it) => statusF === "published" ? statusVal(it.status) : !statusVal(it.status));
    if (tab === "chapters") items.sort((a, b) => a.order - b.order);
    if (!items.length) { wrap.innerHTML = emptyHtml("Không có mục nào khớp", "Thử xóa từ khóa hoặc thêm mới.", "🗂"); return; }

    if (tab === "chapters") {
      wrap.innerHTML = `
        <div class="table-wrap"><table class="table">
          <thead><tr><th>Mã</th><th>Chương</th><th>Nhánh</th><th>Thứ tự</th><th>Nội dung</th><th>Trạng thái</th><th style="text-align:right">Thao tác</th></tr></thead>
          <tbody>${items.map((c) => {
            const db2 = API.snapshot();
            const nL = db2.lessons.filter((l) => l.chapterId === c.id).length;
            const nP = db2.practices.filter((p) => p.chapterId === c.id).length;
            const nQ = db2.quizzes.filter((q) => q.chapterId === c.id).length;
            return `<tr>
              <td><span class="mono" style="color:${c.color};font-weight:700">${esc(c.code)}</span></td>
              <td><div class="flex"><i style="width:12px;height:12px;border-radius:4px;background:${c.color};flex:none"></i><b>${esc(c.title)}</b></div><span class="small muted">${esc(c.description.slice(0, 60))}…</span></td>
              <td><span class="chip chip-ink">${esc(c.branch)}</span></td>
              <td class="mono">${c.order}</td>
              <td class="small mono">📘${nL} ⌨${nP} ❓${nQ}</td>
              <td>${statusBadge(c.status)}</td>
              <td><div class="row-actions">
                <button class="btn btn-ghost btn-icon btn-sm" data-edit="${c.id}">${icon("edit", 15)}</button>
                <button class="btn btn-ghost btn-icon btn-sm" data-del="${c.id}" style="color:var(--danger)">${icon("trash", 15)}</button>
              </div></td>
            </tr>`;
          }).join("")}</tbody>
        </table></div>
        <div class="table-foot"><span>${items.length} chương · nội dung thuộc chương bị xóa sẽ hiển thị "chương đã xóa"</span></div>`;
    } else {
      wrap.innerHTML = `
        <div class="table-wrap"><table class="table">
          <thead><tr><th>Phần mềm</th><th>Nhóm</th><th>Phiên bản</th><th>Ký hiệu</th><th>Trạng thái</th><th>Cập nhật</th><th style="text-align:right">Thao tác</th></tr></thead>
          <tbody>${items.map((s) => `<tr>
            <td><div class="flex"><span class="soft-ico" style="background:${s.color};width:34px;height:34px;font-size:.95rem">${esc(s.letter)}</span><div><b>${esc(s.name)}</b><br><span class="small muted">${esc(s.short)}</span></div></div></td>
            <td class="small">${esc(s.category)}</td>
            <td class="small mono">${esc(s.version)}</td>
            <td class="mono">${esc(s.letter)}</td>
            <td>${statusBadge(s.status)}</td>
            <td class="small muted">${fmtDate(s.updatedAt)}</td>
            <td><div class="row-actions">
              <button class="btn btn-ghost btn-icon btn-sm" data-edit="${s.id}">${icon("edit", 15)}</button>
              <button class="btn btn-ghost btn-icon btn-sm" data-del="${s.id}" style="color:var(--danger)">${icon("trash", 15)}</button>
            </div></td>
          </tr>`).join("")}</tbody>
        </table></div>
        <div class="table-foot"><span>${items.length} phần mềm trong danh mục</span></div>`;
    }
    wrap.querySelectorAll("[data-edit]").forEach((b) => b.onclick = () => openForm(b.dataset.edit));
    wrap.querySelectorAll("[data-del]").forEach((b) => b.onclick = () => delItem(b.dataset.del));
  }

  async function delItem(id) {
    const db = API.snapshot();
    const it = db[tab].find((x) => x.id === id);
    const name = it.title || it.name;
    const refs = tab === "chapters"
      ? db.lessons.filter((l) => l.chapterId === id).length + db.practices.filter((p) => p.chapterId === id).length + db.quizzes.filter((q) => q.chapterId === id).length
      : db.practices.filter((p) => p.softwareId === id).length;
    const ok = await THP.confirm({
      title: "Xóa mục này?",
      message: `<b>${esc(name)}</b> sẽ bị xóa.${refs ? `<br><br>⚠️ <b>${refs}</b> nội dung đang thuộc mục này sẽ mồ côi (hiển thị "đã xóa"). Hãy chuyển chúng trước nếu cần.` : ""}`,
      okText: "Xóa", danger: true
    });
    if (!ok) return;
    await API.remove(tab, id);
    toast("Đã xóa.", "success");
    render();
  }

  function openForm(id) {
    const it = id ? API.snapshot()[tab].find((x) => x.id === id) : null;
    let color = it?.color || PALETTE[0];
    const isCh = tab === "chapters";
    const { el, close } = THP.openModal(`
      <div class="modal-head"><h3>${it ? "Sửa" : "Thêm"} ${isCh ? "chương học" : "phần mềm"}</h3><button class="btn btn-ghost btn-icon btn-sm" data-x>${icon("x", 16)}</button></div>
      <div class="modal-body">
        <form id="cf" novalidate>
          ${isCh ? `
          <div class="form-row">
            <div class="field"><label>Mã chương <span class="req">*</span></label><input class="input" name="code" value="${esc(it?.code || "")}" placeholder="C08"><div class="err-msg"></div></div>
            <div class="field"><label>Thứ tự hiển thị <span class="req">*</span></label><input class="input" name="order" type="number" value="${it?.order || API.snapshot().chapters.length + 1}"><div class="err-msg"></div></div>
          </div>
          <div class="field"><label>Tên chương <span class="req">*</span></label><input class="input" name="title" value="${esc(it?.title || "")}" placeholder="VD: Cơ sở dữ liệu căn bản"><div class="err-msg"></div></div>
          <div class="field"><label>Nhánh kiến thức</label><select class="select" name="branch">${BRANCHES.map((b) => `<option ${it?.branch === b ? "selected" : ""}>${b}</option>`).join("")}</select></div>
          <div class="field"><label>Mô tả <span class="req">*</span></label><textarea class="textarea" name="description">${esc(it?.description || "")}</textarea><div class="err-msg"></div></div>
          <div class="field"><label>Trạng thái</label><select class="select" name="status"><option value="published" ${it?.status !== "draft" ? "selected" : ""}>Đã xuất bản</option><option value="draft" ${it?.status === "draft" ? "selected" : ""}>Bản nháp (khóa với sinh viên)</option></select></div>
          ` : `
          <div class="field"><label>Tên đầy đủ <span class="req">*</span></label><input class="input" name="name" value="${esc(it?.name || "")}" placeholder="VD: Microsoft Access"><div class="err-msg"></div></div>
          <div class="form-row">
            <div class="field"><label>Tên ngắn <span class="req">*</span></label><input class="input" name="short" value="${esc(it?.short || "")}" placeholder="Access"><div class="err-msg"></div></div>
            <div class="field"><label>Ký hiệu (1 chữ cái) <span class="req">*</span></label><input class="input" name="letter" maxlength="1" value="${esc(it?.letter || "A")}"><div class="err-msg"></div></div>
          </div>
          <div class="form-row">
            <div class="field"><label>Nhóm</label><input class="input" name="category" value="${esc(it?.category || "")}" placeholder="Cơ sở dữ liệu"></div>
            <div class="field"><label>Phiên bản</label><input class="input" name="version" value="${esc(it?.version || "Microsoft 365")}"></div>
          </div>
          <div class="field"><label>Trạng thái</label><select class="select" name="status"><option value="active" ${it?.status !== "disabled" ? "selected" : ""}>Hoạt động</option><option value="disabled" ${it?.status === "disabled" ? "selected" : ""}>Ngừng dùng</option></select></div>
          `}
          <div class="field"><label>Màu nhận diện</label><div class="color-dots" id="cf-colors">${PALETTE.map((c) => `<button type="button" class="color-dot ${c === color ? "on" : ""}" data-c="${c}" style="background:${c}"></button>`).join("")}</div></div>
        </form>
      </div>
      <div class="modal-foot"><button class="btn btn-ghost" data-cancel>Hủy</button><button class="btn" style="background:var(--violet);border-color:var(--violet);color:#fff" id="cf-save">${it ? "Lưu thay đổi" : "Thêm mới"}</button></div>`);
    const form = el.querySelector("#cf");
    el.querySelectorAll("#cf-colors .color-dot").forEach((b) => b.onclick = () => {
      color = b.dataset.c;
      el.querySelectorAll("#cf-colors .color-dot").forEach((x) => x.classList.toggle("on", x === b));
    });
    el.querySelector("[data-x]").onclick = close;
    el.querySelector("[data-cancel]").onclick = close;
    el.querySelector("#cf-save").onclick = async () => {
      const rules = isCh ? {
        code: { required: true, min: 2, max: 6, custom: (v) => API.snapshot().chapters.some((c) => c.id !== id && c.code.toLowerCase() === v.toLowerCase()) ? "Mã chương đã tồn tại." : "" },
        title: { required: true, min: 6, max: 80 },
        order: { required: true, number: true, minVal: 1, maxVal: 99, numMsg: "Thứ tự từ 1 đến 99." },
        description: { required: true, min: 10, max: 250 }
      } : {
        name: { required: true, min: 4, max: 60 },
        short: { required: true, min: 2, max: 20 },
        letter: { required: true, custom: (v) => /^[A-Za-z]$/.test(v) ? "" : "Ký hiệu gồm đúng 1 chữ cái." }
      };
      const data = THP.validate(form, rules);
      if (!data) return;
      const payload = isCh
        ? { code: data.code.toUpperCase(), title: data.title, branch: form.elements.branch.value, order: Number(data.order), description: data.description, status: form.elements.status.value, color }
        : { name: data.name, short: data.short, letter: data.letter.toUpperCase(), category: form.elements.category.value || "Khác", version: form.elements.version.value || "—", status: form.elements.status.value, color };
      if (it) await API.update(tab, it.id, payload);
      else await API.create(tab, payload);
      close();
      toast(it ? "Đã lưu thay đổi." : "Đã thêm mục mới.", "success");
      render();
    };
  }

  document.querySelectorAll(".tab-btn[data-tab]").forEach((b) => b.onclick = () => {
    document.querySelectorAll(".tab-btn[data-tab]").forEach((x) => x.classList.remove("on"));
    b.classList.add("on"); tab = b.dataset.tab;
    document.getElementById("cc-search").value = "";
    render();
  });
  document.getElementById("cc-search").addEventListener("input", debounce(render));
  document.getElementById("cc-status").addEventListener("change", render);
  document.getElementById("cc-new").onclick = () => openForm(null);
  render();
})();