/* Quản trị: CRUD tài khoản + phân quyền + vô hiệu hóa */
(function () {
  if (!window.THP) return;
  const { esc, icon, toast, skelRows, emptyHtml, statusBadge, fmtDate, debounce, avatarHtml, qs } = THP;
  const PAGE_SIZE = 6;
  const COLORS = ["#2451d8", "#157a4a", "#e04e1b", "#c81e6e", "#0e8fa3", "#6a3bd8", "#e8a020", "#d3312e"];
  let page = 1;

  async function render() {
    const wrap = document.getElementById("au-table");
    wrap.innerHTML = skelRows(5);
    const sortMode = document.getElementById("au-sort").value;
    let { items, total } = await API.list("users", {
      search: document.getElementById("au-search").value,
      searchFields: ["name", "email"],
      filter: { role: document.getElementById("au-role").value, status: document.getElementById("au-status").value }
    });
    items.sort((a, b) => sortMode === "name" ? a.name.localeCompare(b.name, "vi")
      : sortMode === "role" ? a.role.localeCompare(b.role) || a.name.localeCompare(b.name, "vi")
      : new Date(b.createdAt) - new Date(a.createdAt));
    const pages = Math.max(1, Math.ceil(items.length / PAGE_SIZE));
    if (page > pages) page = pages;
    const shown = items.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
    if (!items.length) { wrap.innerHTML = emptyHtml("Không tìm thấy tài khoản", "Thử đổi bộ lọc hoặc cấp tài khoản mới.", "👤"); return; }
    const me = THP.user();
    wrap.innerHTML = `
      <div class="table-wrap"><table class="table">
        <thead><tr><th>Tài khoản</th><th>Vai trò</th><th>Trạng thái</th><th>Ngày tạo</th><th>Cập nhật</th><th style="text-align:right">Thao tác</th></tr></thead>
        <tbody>${shown.map((u) => `<tr>
          <td><div class="flex">${avatarHtml(u)}<div><b>${esc(u.name)}</b>${u.id === me.id ? ' <span class="chip chip-violet">bạn</span>' : ""}<br><span class="small muted">${esc(u.email)}</span></div></div></td>
          <td><span class="chip ${u.role === "admin" ? "chip-violet" : u.role === "teacher" ? "chip-ppt" : "chip-word"}">${THP.ROLE_VN[u.role]}</span></td>
          <td>${statusBadge(u.status)}</td>
          <td class="small">${fmtDate(u.createdAt)}</td>
          <td class="small muted">${fmtDate(u.updatedAt)}</td>
          <td><div class="row-actions">
            <button class="btn btn-ghost btn-sm" data-toggle="${u.id}" ${u.id === me.id ? "disabled" : ""}>${u.status === "active" ? "🔒 Khóa" : "🔓 Mở"}</button>
            <button class="btn btn-ghost btn-icon btn-sm" data-edit="${u.id}" title="Sửa">${icon("edit", 15)}</button>
            <button class="btn btn-ghost btn-icon btn-sm" data-del="${u.id}" title="Xóa" style="color:var(--danger)" ${u.id === me.id ? "disabled" : ""}>${icon("trash", 15)}</button>
          </div></td>
        </tr>`).join("")}</tbody>
      </table></div>
      <div class="table-foot">
        <span>${items.length} tài khoản · trang ${page}/${pages}</span>
        <div class="pager">
          <button data-pg="${page - 1}" ${page === 1 ? "disabled" : ""}>←</button>
          ${Array.from({ length: pages }, (_, i) => `<button data-pg="${i + 1}" class="${i + 1 === page ? "on" : ""}">${i + 1}</button>`).join("")}
          <button data-pg="${page + 1}" ${page === pages ? "disabled" : ""}>→</button>
        </div>
      </div>`;
    wrap.querySelectorAll("[data-pg]").forEach((b) => b.onclick = () => { page = Number(b.dataset.pg); render(); });
    wrap.querySelectorAll("[data-toggle]").forEach((b) => b.onclick = () => toggleUser(b.dataset.toggle));
    wrap.querySelectorAll("[data-edit]").forEach((b) => b.onclick = () => openForm(b.dataset.edit));
    wrap.querySelectorAll("[data-del]").forEach((b) => b.onclick = () => delUser(b.dataset.del));
  }

  async function toggleUser(id) {
    const u = API.snapshot().users.find((x) => x.id === id);
    const to = u.status === "active" ? "disabled" : "active";
    const ok = await THP.confirm({
      title: to === "disabled" ? "Vô hiệu hóa tài khoản?" : "Mở khóa tài khoản?",
      message: to === "disabled"
        ? `<b>${esc(u.name)}</b> sẽ không đăng nhập được cho tới khi được mở lại. Dữ liệu học tập vẫn giữ nguyên.`
        : `<b>${esc(u.name)}</b> sẽ đăng nhập và học lại bình thường.`,
      okText: to === "disabled" ? "Vô hiệu hóa" : "Mở khóa", danger: to === "disabled"
    });
    if (!ok) return;
    await API.update("users", id, { status: to });
    await THP.notify(id, to === "disabled" ? "Tài khoản của bạn đã bị vô hiệu hóa bởi quản trị viên." : "Tài khoản của bạn đã được mở khóa trở lại.", "warn");
    toast(to === "disabled" ? "Đã vô hiệu hóa tài khoản." : "Đã mở khóa tài khoản.", "success");
    render();
  }

  async function delUser(id) {
    const db = API.snapshot();
    const u = db.users.find((x) => x.id === id);
    const refs = db.submissions.filter((s) => s.studentId === id).length + db.quizAttempts.filter((a) => a.userId === id).length;
    const ok = await THP.confirm({
      title: "Xóa tài khoản vĩnh viễn?",
      message: `<b>${esc(u.name)}</b> (${esc(u.email)}) sẽ bị xóa.${refs ? `<br><br>⚠️ Có <b>${refs}</b> bài nộp / lượt quiz liên quan sẽ hiển thị "người dùng đã xóa". Cân nhắc dùng <b>Vô hiệu hóa</b> thay vì xóa.` : ""}`,
      okText: "Xóa vĩnh viễn", danger: true
    });
    if (!ok) return;
    await API.remove("users", id);
    toast("Đã xóa tài khoản.", "success");
    render();
  }

  function openForm(id) {
    const u = id ? API.snapshot().users.find((x) => x.id === id) : null;
    let color = u?.color || COLORS[0];
    const { el, close } = THP.openModal(`
      <div class="modal-head"><h3>${u ? "Sửa tài khoản" : "Cấp tài khoản mới"}</h3><button class="btn btn-ghost btn-icon btn-sm" data-x>${icon("x", 16)}</button></div>
      <div class="modal-body">
        <form id="uf" novalidate>
          <div class="field"><label>Họ và tên <span class="req">*</span></label><input class="input" name="name" value="${esc(u?.name || "")}"><div class="err-msg"></div></div>
          <div class="field"><label>Email <span class="req">*</span></label><input class="input" name="email" type="email" value="${esc(u?.email || "")}"><div class="err-msg"></div></div>
          <div class="form-row">
            <div class="field"><label>Vai trò</label><select class="select" name="role">
              <option value="student" ${u?.role === "student" ? "selected" : ""}>Sinh viên</option>
              <option value="teacher" ${u?.role === "teacher" ? "selected" : ""}>Giảng viên</option>
              <option value="admin" ${u?.role === "admin" ? "selected" : ""}>Quản trị viên</option>
            </select></div>
            <div class="field"><label>Trạng thái</label><select class="select" name="status">
              <option value="active" ${u?.status !== "disabled" ? "selected" : ""}>Hoạt động</option>
              <option value="disabled" ${u?.status === "disabled" ? "selected" : ""}>Vô hiệu hóa</option>
            </select></div>
          </div>
          ${u ? "" : `<div class="field"><label>Mật khẩu khởi tạo <span class="req">*</span></label><input class="input" name="password" type="password" placeholder="Tạo mật khẩu tạm, tối thiểu 8 ký tự"><div class="hint">Tạo mật khẩu riêng cho tài khoản được cấp.</div><div class="err-msg"></div></div>`}
          <div class="field"><label>Màu đại diện</label><div class="color-dots" id="uf-colors">${COLORS.map((c) => `<button type="button" class="color-dot ${c === color ? "on" : ""}" data-c="${c}" style="background:${c}"></button>`).join("")}</div></div>
        </form>
      </div>
      <div class="modal-foot"><button class="btn btn-ghost" data-cancel>Hủy</button><button class="btn" style="background:var(--violet);border-color:var(--violet);color:#fff" id="uf-save">${u ? "Lưu thay đổi" : "Tạo tài khoản"}</button></div>`);
    const form = el.querySelector("#uf");
    el.querySelectorAll("#uf-colors .color-dot").forEach((b) => b.onclick = () => {
      color = b.dataset.c;
      el.querySelectorAll("#uf-colors .color-dot").forEach((x) => x.classList.toggle("on", x === b));
    });
    el.querySelector("[data-x]").onclick = close;
    el.querySelector("[data-cancel]").onclick = close;
    el.querySelector("#uf-save").onclick = async () => {
      const rules = {
        name: { required: true, min: 3, max: 60 },
        email: {
          required: true, email: true,
          custom: (v) => API.snapshot().users.some((x) => x.id !== id && x.email.toLowerCase() === v.toLowerCase()) ? "Email đã tồn tại." : ""
        }
      };
      if (!u) rules.password = { required: true, min: 8, msg: "Mật khẩu khởi tạo tối thiểu 8 ký tự." };
      const data = THP.validate(form, rules);
      if (!data) return;
      const payload = { name: data.name, email: data.email.toLowerCase(), role: form.elements.role.value, status: form.elements.status.value, color };
      if (u) await API.update("users", u.id, payload);
      else {
        const nu = await API.create("users", { ...payload, password: data.password });
        await THP.notify(nu.id, "Tài khoản của bạn đã được quản trị viên tạo. Chào mừng đến TinHocPortal!", "info");
      }
      close();
      toast(u ? "Đã cập nhật tài khoản." : "Đã cấp tài khoản mới.", "success");
      render();
    };
  }

  document.getElementById("au-search").addEventListener("input", debounce(() => { page = 1; render(); }));
  ["au-role", "au-status"].forEach((id) => document.getElementById(id).addEventListener("change", () => { page = 1; render(); }));
  document.getElementById("au-sort").addEventListener("change", render);
  document.getElementById("au-new").onclick = () => openForm(null);
  render();
  if (qs("new")) openForm(null);
})();
