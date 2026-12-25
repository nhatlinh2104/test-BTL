/* Hồ sơ / Cài đặt / Thông báo */
(function () {
  if (!window.THP) return;
  const { esc, icon, toast, validate, PAGE, fmtDate, timeAgo, avatarHtml, skelRows, emptyHtml } = THP;
  const COLORS = ["#2451d8", "#157a4a", "#e04e1b", "#c81e6e", "#0e8fa3", "#6a3bd8", "#e8a020", "#d3312e"];

  if (PAGE === "profile") {
    let me = THP.user();
    let pickedColor = me.color;
    const side = document.getElementById("profile-side");
    const form = document.getElementById("profile-form");
    const dots = document.getElementById("color-dots");

    function renderSide() {
      const db = API.snapshot();
      const mySubs = (db.submissions || []).filter((s) => s.studentId === me.id);
      const myAtt = (db.quizAttempts || []).filter((a) => a.userId === me.id);
      side.innerHTML = `
        <div class="avatar-lg" style="background:${pickedColor};margin:6px auto 12px">${esc(THP.initials(me.name))}</div>
        <h3 class="mb-0">${esc(me.name)}</h3>
        <p class="small muted">${esc(me.email)}</p>
        <span class="chip ${me.role === "admin" ? "chip-violet" : me.role === "teacher" ? "chip-ppt" : "chip-word"}">${THP.ROLE_VN[me.role]}</span>
        <hr class="rule" style="margin:18px 0">
        <ul class="list-plain small muted" style="text-align:left">
          <li class="flex-between" style="padding:4px 0"><span>Tham gia</span><b>${fmtDate(me.createdAt)}</b></li>
          ${me.role === "student" ? `
          <li class="flex-between" style="padding:4px 0"><span>Bài đã nộp</span><b>${mySubs.length}</b></li>
          <li class="flex-between" style="padding:4px 0"><span>Lượt trắc nghiệm</span><b>${myAtt.length}</b></li>` : ""}
          <li class="flex-between" style="padding:4px 0"><span>Trạng thái</span>${THP.statusBadge(me.status)}</li>
        </ul>`;
    }
    function renderDots() {
      dots.innerHTML = COLORS.map((c) => `<button type="button" class="color-dot ${c === pickedColor ? "on" : ""}" data-color="${c}" style="background:${c}" aria-label="Màu ${c}"></button>`).join("");
      dots.querySelectorAll("[data-color]").forEach((b) => b.onclick = () => { pickedColor = b.dataset.color; renderDots(); renderSide(); });
    }
    form.elements.name.value = me.name;
    form.elements.email.value = me.email;
    renderSide(); renderDots();

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const data = validate(form, {
        name: { required: true, min: 3, max: 60 },
        email: {
          required: true, email: true,
          custom: (v) => (API.snapshot().users || []).some((u) => u.id !== me.id && u.email.toLowerCase() === v.toLowerCase()) ? "Email đã thuộc về tài khoản khác." : ""
        }
      });
      if (!data) return;
      await API.update("users", me.id, { name: data.name, email: data.email.toLowerCase(), color: pickedColor });
      me = THP.user();
      renderSide();
      toast("Đã lưu hồ sơ cá nhân.", "success");
      setTimeout(() => location.reload(), 700);
    });

    document.getElementById("pw-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const f = e.target;
      const data = validate(f, {
        oldpw: { required: true, custom: (v) => v !== me.password ? "Mật khẩu hiện tại không đúng." : "" },
        newpw: { required: true, min: 6 }
      });
      if (!data) return;
      await API.update("users", me.id, { password: data.newpw });
      me = THP.user();
      f.reset();
      toast("Đổi mật khẩu thành công.", "success");
    });
  }

  if (PAGE === "settings") {
    const p = THP.prefs();
    const theme = document.getElementById("set-theme");
    const density = document.getElementById("set-density");
    const motion = document.getElementById("set-motion");
    const soft = document.getElementById("set-software");
    theme.checked = p.theme === "dark";
    density.checked = p.density === "compact";
    motion.checked = p.motion === "off";
    soft.value = p.defaultSoftware || "sw1";
    theme.onchange = () => { THP.setPrefs({ theme: theme.checked ? "dark" : "light" }); toast("Giao diện " + (theme.checked ? "tối" : "sáng"), "success"); };
    density.onchange = () => { THP.setPrefs({ density: density.checked ? "compact" : "cozy" }); toast("Đã đổi mật độ hiển thị.", "success"); };
    motion.onchange = () => { THP.setPrefs({ motion: motion.checked ? "off" : "on" }); toast("Đã " + (motion.checked ? "tắt" : "bật") + " chuyển động.", "success"); };
    soft.onchange = () => { THP.setPrefs({ defaultSoftware: soft.value }); toast("Phần mềm mặc định: " + soft.options[soft.selectedIndex].text, "success"); };

    document.getElementById("export-db").onclick = () => {
      const blob = new Blob([JSON.stringify(API.snapshot(), null, 2)], { type: "application/json" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "db.json";
      a.click();
      URL.revokeObjectURL(a.href);
      toast("Đã xuất db.json hiện tại.", "success");
    };
    document.getElementById("reset-db").onclick = async () => {
      const ok = await THP.confirm({
        title: "Khôi phục dữ liệu mẫu?",
        message: "Toàn bộ thay đổi (tài khoản mới, bài nộp, điểm số…) sẽ bị xóa và thay bằng dữ liệu gốc từ <b>db.json</b>. Thao tác này không hoàn tác được.",
        okText: "Khôi phục", danger: true
      });
      if (!ok) return;
      API.reset();
      toast("Đã khôi phục dữ liệu mẫu. Đang tải lại…", "success");
      setTimeout(() => location.reload(), 800);
    };
  }

  if (PAGE === "notifications") {
    const list = document.getElementById("notif-list");
    let filter = "all";
    const TYPE_META = { grade: ["🏆", "var(--excel-soft)"], info: ["📘", "var(--word-soft)"], warn: ["⚠️", "var(--amber-soft)"] };

    async function render() {
      list.innerHTML = `<div style="padding:16px">${skelRows(4)}</div>`;
      const me = THP.user();
      const { items } = await API.list("notifications", { filter: { userId: me.id }, sort: { key: "createdAt", dir: "desc" } });
      const unread = items.filter((n) => !n.read).length;
      document.getElementById("unread-chip").textContent = unread;
      const shown = filter === "unread" ? items.filter((n) => !n.read) : items;
      if (!shown.length) {
        list.innerHTML = emptyHtml(filter === "unread" ? "Không còn thông báo chưa đọc" : "Chưa có thông báo nào", "Khi có bài được chấm hoặc nội dung mới, thông báo sẽ xuất hiện ở đây.", "🔔");
        return;
      }
      list.innerHTML = shown.map((n) => {
        const [ic, bg] = TYPE_META[n.type] || TYPE_META.info;
        return `<div class="notif-item ${n.read ? "" : "unread"}" data-id="${n.id}">
          <span class="n-ico" style="background:${bg}">${ic}</span>
          <div style="flex:1">
            <p class="mb-0" style="font-size:.9rem;${n.read ? "" : "font-weight:600"}">${esc(n.text)}</p>
            <span class="small muted">${timeAgo(n.createdAt)}</span>
          </div>
          ${n.read ? "" : `<button class="btn btn-ghost btn-sm" data-read="${n.id}">Đã đọc</button>`}
        </div>`;
      }).join("");
      list.querySelectorAll("[data-read]").forEach((b) => b.onclick = async () => {
        await API.update("notifications", b.dataset.read, { read: true });
        render();
      });
    }
    document.querySelectorAll(".tab-btn[data-filter]").forEach((b) => b.onclick = () => {
      document.querySelectorAll(".tab-btn[data-filter]").forEach((x) => x.classList.remove("on"));
      b.classList.add("on"); filter = b.dataset.filter; render();
    });
    document.getElementById("mark-all").onclick = async () => {
      const me = THP.user();
      const db = API.snapshot();
      const mine = (db.notifications || []).filter((n) => n.userId === me.id && !n.read);
      if (!mine.length) { toast("Tất cả đã đọc rồi!", "info"); return; }
      for (const n of mine) await API.update("notifications", n.id, { read: true });
      toast(`Đã đánh dấu ${mine.length} thông báo đã đọc.`, "success");
      render();
    };
    render();
  }
})();