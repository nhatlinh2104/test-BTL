(function () {
  if (!window.THP) return;
  const { esc, icon, toast, skelRows, emptyHtml, statusBadge, fmtDate, avatarHtml } = THP;

  function render() {
    const db = API.snapshot();
    const users = db.users;
    const active = users.filter((u) => u.status === "active").length;
    document.getElementById("ad-stats").innerHTML = [
      ["Tài khoản", users.length, `${active} đang hoạt động`, "var(--violet-soft)", "var(--violet)", "users"],
      ["Bài nộp toàn hệ thống", db.submissions.length, `${db.submissions.filter((s) => s.status === "pending").length} chờ chấm`, "var(--word-soft)", "var(--word)", "filecheck"],
      ["Nội dung học tập", db.lessons.length + db.practices.length + db.quizzes.length, "giảng + thực hành + quiz", "var(--excel-soft)", "var(--excel)", "book"],
      ["Lượt trắc nghiệm", db.quizAttempts.length, "đã ghi nhận điểm", "var(--magenta-soft)", "var(--magenta)", "quiz"]
    ].map(([k, v, sub, bg, fg, ic]) => `
      <div class="card card-pad-sm stat">
        <span class="stat-label"><span class="stat-ico" style="background:${bg};color:${fg}">${icon(ic, 16)}</span>${k}</span>
        <span class="stat-value" style="color:${fg}">${v}</span><span class="stat-sub">${sub}</span>
      </div>`).join("");

    const ENT_LABEL = {
      users: "Tài khoản người dùng", chapters: "Chương học", lessons: "Bài giảng", practices: "Bài thực hành",
      submissions: "Bài nộp", quizzes: "Bộ trắc nghiệm", softwaretitles: "Danh mục phần mềm",
      quizAttempts: "Lượt làm quiz", feedbacks: "Góp ý chủ đề", notifications: "Thông báo", progress: "Tiến độ học"
    };
    const max = Math.max(...Object.keys(ENT_LABEL).map((k) => (db[k] || []).length), 1);
    document.getElementById("ad-entities").innerHTML = Object.entries(ENT_LABEL).map(([k, label], i) => {
      const n = (db[k] || []).length;
      const colors = ["#2451d8", "#157a4a", "#e04e1b", "#c81e6e", "#0e8fa3", "#6a3bd8", "#e8a020", "#d3312e"];
      return `<div class="flex small" style="padding:7px 0;border-bottom:1px dashed var(--line)">
        <span class="mono" style="width:120px;flex:none;color:${colors[i % colors.length]};font-weight:600">${k}</span>
        <span style="width:170px;flex:none" class="muted">${label}</span>
        <div class="progress" style="flex:1;height:8px"><span style="width:${(n / max) * 100}%;background:${colors[i % colors.length]}"></span></div>
        <b class="mono" style="width:34px;text-align:right">${n}</b>
      </div>`;
    }).join("");

    const latest = [...users].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 5);
    document.getElementById("ad-users").innerHTML = latest.map((u) => `
      <div class="flex-between" style="padding:9px 0;border-bottom:1px dashed var(--line)">
        <div class="flex">${avatarHtml(u)}<div><b class="small">${esc(u.name)}</b><br><span class="small muted">${esc(u.email)}</span></div></div>
        <div class="flex"><span class="chip ${u.role === "admin" ? "chip-violet" : u.role === "teacher" ? "chip-ppt" : "chip-word"}">${THP.ROLE_VN[u.role]}</span>${statusBadge(u.status)}</div>
      </div>`).join("");

    const roles = [["student", "Sinh viên", "#2451d8"], ["teacher", "Giảng viên", "#e04e1b"], ["admin", "Quản trị", "#6a3bd8"]];
    const total = users.length;
    document.getElementById("ad-total-users").textContent = total;
    let acc = 0;
    const segs = roles.map(([r, , c]) => {
      const n = users.filter((u) => u.role === r).length;
      const from = acc; acc += total ? (n / total) * 360 : 0;
      return { seg: `${c} ${from}deg ${acc}deg`, n, r, c };
    });
    document.getElementById("ad-donut").style.background = `conic-gradient(${segs.map((s) => s.seg).join(",")})`;
    document.getElementById("ad-legend").innerHTML = segs.map((s) =>
      `<div class="lg"><i style="background:${s.c}"></i>${THP.ROLE_VN[s.r]}<span>${s.n}</span></div>`).join("");
  }

  document.getElementById("ad-export").onclick = () => {
    const blob = new Blob([JSON.stringify(API.snapshot(), null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = "db.json"; a.click();
    URL.revokeObjectURL(a.href);
    toast("Đã xuất db.json.", "success");
  };
  document.getElementById("ad-reset").onclick = async () => {
    const ok = await THP.confirm({
      title: "Khôi phục toàn bộ dữ liệu gốc?",
      message: "Mọi tài khoản mới, bài nộp, điểm số, nội dung đã soạn sẽ bị xóa và thay bằng dữ liệu mẫu trong <b>db.json</b>. Không thể hoàn tác.",
      okText: "Khôi phục tất cả", danger: true
    });
    if (!ok) return;
    API.reset();
    toast("Đã khôi phục dữ liệu gốc.", "success");
    setTimeout(() => location.reload(), 700);
  };
  render();
})();