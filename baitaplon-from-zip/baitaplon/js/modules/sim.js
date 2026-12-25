/* SIM — bộ dựng mock-up Word / Excel / PowerPoint bằng HTML/CSS.
   Mỗi phần tử bấm được mang data-target; apply(target) gây hiệu ứng thật lên tài liệu. */
(function () {
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  const RIBBONS = {
    Word: {
      color: "#2451d8",
      file: "BaoCao_ThucHanh.docx — Microsoft Word",
      tabs: [["tab-file", "File"], ["tab-home", "Home"], ["tab-insert", "Insert"], ["tab-layout", "Layout"]],
      ribbons: {
        "tab-file": [{ g: "Backstage", b: [["btn-save", "💾", "Lưu"], ["btn-print", "🖨", "In"], ["btn-open", "📂", "Mở"]] }],
        "tab-home": [
          { g: "Clipboard", b: [["btn-save", "💾", "Lưu"], ["btn-undo", "↩", "Hoàn tác"], ["btn-redo", "↪", "Làm lại"]] },
          { g: "Font", b: [["btn-bold", "B", "In đậm"], ["btn-italic", "I", "Nghiêng"], ["btn-underline", "U", "Gạch chân"], ["btn-font-size", "13▾", "Cỡ chữ"]] },
          { g: "Paragraph", b: [["btn-align-left", "≡←", "Căn trái"], ["btn-align-center", "≡↔", "Căn giữa"], ["btn-align-right", "≡→", "Căn phải"], ["btn-justify", "≡≡", "Căn đều"], ["btn-bullets", "•≡", "Đánh dấu"]] },
          { g: "Editing", b: [["btn-find", "🔍", "Tìm kiếm"]] }
        ],
        "tab-insert": [
          { g: "Tables", b: [["btn-insert-table", "▦", "Table"]] },
          { g: "Illustrations", b: [["btn-insert-picture", "🖼", "Pictures"], ["btn-insert-shape", "◆", "Shapes"]] },
          { g: "Header & Footer", b: [["btn-page-number", "#", "Số trang"]] }
        ],
        "tab-layout": [
          { g: "Page Setup", b: [["btn-margins", "▯", "Margins"], ["btn-orientation", "⟳", "Orientation"], ["btn-columns", "‖", "Columns"]] }
        ]
      }
    },
    Excel: {
      color: "#157a4a",
      file: "BangDiem_CSE122.xlsx — Microsoft Excel",
      tabs: [["tab-file", "File"], ["tab-home", "Home"], ["tab-insert", "Insert"], ["tab-formulas", "Formulas"]],
      ribbons: {
        "tab-file": [{ g: "Backstage", b: [["btn-save", "💾", "Lưu"], ["btn-print", "🖨", "In"]] }],
        "tab-home": [
          { g: "Clipboard", b: [["btn-save", "💾", "Lưu"], ["btn-undo", "↩", "Hoàn tác"]] },
          { g: "Font", b: [["btn-bold", "B", "In đậm"], ["btn-italic", "I", "Nghiêng"]] },
          { g: "Number", b: [["btn-percent", "%", "Phần trăm"], ["btn-decimal", ".0", "Số lẻ"]] },
          { g: "Editing", b: [["btn-autosum", "Σ", "AutoSum"]] },
          { g: "Sort & Filter", b: [["btn-sort", "A↓Z", "Sort"], ["btn-filter", "⏷", "Filter"]] },
          { g: "Cells", b: [["btn-merge", "⧉", "Merge"]] }
        ],
        "tab-insert": [
          { g: "Charts", b: [["btn-chart", "📊", "Biểu đồ"]] },
          { g: "Tables", b: [["btn-insert-table", "▦", "Table"]] }
        ],
        "tab-formulas": [
          { g: "Function Library", b: [["btn-fx", "fx", "Chèn hàm"], ["btn-autosum", "Σ", "AutoSum"]] }
        ]
      }
    },
    PowerPoint: {
      color: "#e04e1b",
      file: "ThuyetTrinh_Nhom3.pptx — Microsoft PowerPoint",
      tabs: [["tab-file", "File"], ["tab-home", "Home"], ["tab-insert", "Insert"], ["tab-design", "Design"], ["tab-transitions", "Transitions"], ["tab-slideshow", "Slide Show"]],
      ribbons: {
        "tab-file": [{ g: "Backstage", b: [["btn-save", "💾", "Lưu"]] }],
        "tab-home": [
          { g: "Clipboard", b: [["btn-save", "💾", "Lưu"]] },
          { g: "Slides", b: [["btn-new-slide", "▣+", "New Slide"], ["btn-layout", "▤", "Layout"]] },
          { g: "Font", b: [["btn-bold", "B", "In đậm"]] }
        ],
        "tab-insert": [
          { g: "Text", b: [["btn-insert-textbox", "T▭", "Text Box"]] },
          { g: "Images", b: [["btn-insert-picture", "🖼", "Pictures"]] }
        ],
        "tab-design": [
          { g: "Themes", b: [["btn-theme", "🌅", "Bình minh"], ["btn-theme2", "🌊", "Đại dương"]] },
          { g: "Customize", b: [["btn-slide-size", "⭱", "Slide Size"]] }
        ],
        "tab-transitions": [
          { g: "Transition", b: [["btn-transition", "✨", "Fade"], ["btn-transition2", "🌀", "Push"]] }
        ],
        "tab-slideshow": [
          { g: "Start", b: [["btn-play", "▶", "From Beginning"], ["btn-play-current", "▷", "Current Slide"]] }
        ]
      }
    }
  };

  function ribbonHtml(cfg, activeTab) {
    const groups = cfg.ribbons[activeTab] || [];
    return groups.map((g) => `
      <div class="ribbon-group" title="Nhóm ${esc(g.g)}">
        ${g.b.map(([t, ico, label]) => `<button type="button" class="rbtn sim-target" data-target="${t}"><span class="rico">${ico}</span>${esc(label)}</button>`).join("")}
      </div>`).join("");
  }

  function wordBody() {
    return `<div class="doc-page" id="sim-doc">
      <h4 class="sim-target" data-target="doc-title" id="sim-doc-title" style="margin-bottom:14px">BÁO CÁO THỰC HÀNH</h4>
      <p style="margin:0 0 4px"><b>Môn:</b> Tin học đại cương — CSE122</p>
      <p style="margin:0 0 4px"><b>Sinh viên:</b> Phạm Minh Khoa · <b>Lớp:</b> CSE122.N3</p>
      <p style="margin:0 0 14px"><b>Ngày:</b> 21/12/2026</p>
      <p class="sim-target" data-target="doc-para" id="sim-doc-para">Nội dung báo cáo: thực hành các thao tác soạn thảo văn bản cơ bản gồm định dạng tiêu đề, chèn bảng và lưu tài liệu đúng quy chuẩn của học phần.</p>
      <div id="sim-doc-extra"></div>
    </div>`;
  }

  const SHEET_ROWS = [
    ["Võ Thu Hà", "CSE122", "9", "8", "7"],
    ["Đặng Quốc Bảo", "CSE122", "8", "9", "9"],
    ["Bùi Ngọc Lan", "CSE122", "7", "6", "8"]
  ];
  function sheetHtml(rows) {
    const heads = ["Sinh viên", "Lớp", "Chuyên cần", "Giữa kỳ", "Điểm"];
    const cols = ["A", "B", "C", "D", "E"];
    return `<div class="sheet"><table>
      <thead>
        <tr><th style="min-width:34px"></th>${cols.map((c) => `<th>${c}</th>`).join("")}</tr>
        <tr id="sim-sheet-head"><th>1</th>${heads.map((h, i) => `<td style="background:#eef1f6;font-weight:600" data-col="${i}">${esc(h)}<span class="f-arrow" style="display:none"> ▾</span></td>`).join("")}</tr>
      </thead>
      <tbody>
        ${rows.map((r, ri) => `<tr><th>${ri + 2}</th>${r.map((v, ci) => `<td ${ci === 4 ? `class="sim-target" data-target="cell-e${ri + 2}"` : ""}>${esc(v)}</td>`).join("")}</tr>`).join("")}
        <tr><th>5</th><td></td><td></td><td></td><td style="font-weight:600">Tổng</td><td class="sim-target" data-target="cell-e5" id="sim-cell-e5" style="background:#f4f8f4"></td></tr>
      </tbody>
    </table></div>
    <div id="sim-chart-zone"></div>`;
  }

  function pptBody() {
    return `<div style="display:flex;gap:14px;align-items:flex-start">
      <div id="sim-thumbs" style="display:flex;flex-direction:column;gap:8px;flex:none">
        <div class="thumb" style="width:74px;aspect-ratio:16/10;background:#fff;border:2px solid var(--ppt);border-radius:4px;display:grid;place-items:center;font-size:.6rem;color:#888">1</div>
      </div>
      <div class="slide-canvas sim-target" data-target="slide-body" id="sim-slide" style="flex:1">
        <span id="sim-layout-chip" style="position:absolute;top:16px;right:16px;font-size:.62rem;font-family:var(--mono);color:#999;border:1px dashed #ccc;padding:2px 8px;border-radius:6px">Blank</span>
        <h4 class="sim-target" data-target="slide-title" id="sim-slide-title" style="font-size:1.5rem;color:#bbb;text-align:center;margin:0">Bấm để nhập tiêu đề…</h4>
        <p id="sim-slide-sub" style="text-align:center;color:#ccc;margin:8px 0 0;font-size:.85rem">Bấm để nhập phụ đề</p>
        <div id="sim-slide-extra"></div>
      </div>
    </div>`;
  }

  function mount(container, swShort) {
    const cfg = RIBBONS[swShort] || RIBBONS.Word;
    let activeTab = "tab-home";
    const undoStack = [];
    const state = { rows: SHEET_ROWS.map((r) => [...r]), slides: 1, sumShown: false };

    if (container.__simHandler) { container.removeEventListener("click", container.__simHandler); container.__simHandler = null; }
    container.innerHTML = `
      <div class="app-window" style="--app-color:${cfg.color}">
        <div class="app-titlebar">
          <span class="dots"><i></i><i></i><i></i></span>
          <span class="sim-file" style="flex:1;text-align:center">${esc(cfg.file)}</span>
          <span class="mono" style="font-size:.68rem;opacity:.7">${esc(swShort)}</span>
        </div>
        <div class="ribbon-tabs">
          ${cfg.tabs.map(([t, label]) => `<button type="button" class="ribbon-tab sim-target ${t === activeTab ? "on" : ""}" data-target="${t}">${esc(label)}</button>`).join("")}
        </div>
        ${swShort === "Excel" ? `<div style="display:flex;align-items:center;gap:8px;padding:6px 12px;border-bottom:1.5px solid var(--line);background:var(--paper-2)">
          <span class="mono small" style="border:1px solid var(--line-2);border-radius:6px;padding:2px 10px;background:var(--paper-3)" id="sim-cellref">E5</span>
          <span class="mono small muted">fx</span>
          <div class="sim-target" data-target="formula-bar" id="sim-formula" style="flex:1;border:1px solid var(--line-2);border-radius:6px;padding:3px 10px;background:#fff;color:#222;font-family:var(--mono);font-size:.78rem;min-height:26px;cursor:pointer"></div>
        </div>` : ""}
        <div class="ribbon" id="sim-ribbon">${ribbonHtml(cfg, activeTab)}</div>
        <div class="app-body" id="sim-body">${swShort === "Word" ? wordBody() : swShort === "Excel" ? sheetHtml(state.rows) : pptBody()}</div>
      </div>`;

    const win = container.querySelector(".app-window");
    const bodyEl = container.querySelector("#sim-body");

    function setTab(t) {
      if (!cfg.ribbons[t]) return;
      activeTab = t;
      container.querySelectorAll(".ribbon-tab").forEach((b) => b.classList.toggle("on", b.dataset.target === t));
      container.querySelector("#sim-ribbon").innerHTML = ribbonHtml(cfg, t);
    }

    function flashSaved() {
      const f = container.querySelector(".sim-file");
      const old = f.textContent;
      f.textContent = "✓ Đã lưu — " + old;
      setTimeout(() => { f.textContent = old; }, 1600);
    }

    function rerenderSheet() {
      const zone = container.querySelector("#sim-body");
      const chart = container.querySelector("#sim-chart-zone")?.innerHTML || "";
      zone.innerHTML = sheetHtml(state.rows);
      container.querySelector("#sim-chart-zone").innerHTML = chart;
      if (state.sumShown) {
        const c = container.querySelector("#sim-cell-e5");
        if (c) { c.textContent = "24"; c.classList.add("hl-cell"); }
        const fb = container.querySelector("#sim-formula");
        if (fb) fb.textContent = "=SUM(E2:E4)";
      }
    }

    function apply(target) {
      const $ = (sel) => container.querySelector(sel);
      const title = $("#sim-doc-title");
      switch (target) {
        case "tab-file": case "tab-home": case "tab-insert": case "tab-layout":
        case "tab-formulas": case "tab-design": case "tab-transitions": case "tab-slideshow":
          setTab(target); break;
        case "btn-save": flashSaved(); break;
        case "btn-bold":
          if (swShort === "Word" && title) { title.style.fontWeight = title.style.fontWeight === "800" ? "700" : "800"; title.style.fontWeight = "800"; }
          else if (swShort === "Excel") { container.querySelectorAll("#sim-sheet-head td").forEach((td) => td.style.fontWeight = "800"); }
          else { const t = $("#sim-slide-title"); if (t) t.style.fontWeight = "800"; }
          break;
        case "btn-italic": if (title) title.style.fontStyle = "italic"; break;
        case "btn-underline": if (title) title.style.textDecoration = "underline"; break;
        case "btn-align-left": if (title) title.style.textAlign = "left"; break;
        case "btn-align-center": if (title) { title.style.textAlign = "center"; } break;
        case "btn-align-right": if (title) title.style.textAlign = "right"; break;
        case "btn-justify": { const p = $("#sim-doc-para"); if (p) p.style.textAlign = "justify"; break; }
        case "btn-bullets": { const p = $("#sim-doc-para"); if (p) p.innerHTML = "• " + p.innerHTML.replace(/^• /, ""); break; }
        case "btn-font-size": if (title) title.style.fontSize = "1.3rem"; break;
        case "doc-title": if (title) { title.style.outline = "2px solid #2451d8"; title.style.background = "#e3eaff"; } break;
        case "doc-para": { const p = $("#sim-doc-para"); if (p) { p.style.outline = "2px solid #2451d8"; p.style.background = "#e3eaff"; } break; }
        case "btn-insert-table": {
          const ex = $("#sim-doc-extra");
          if (ex) ex.innerHTML += `<table style="border-collapse:collapse;margin-top:12px;width:100%"><tbody>${[1, 2, 3].map((r) => `<tr>${[1, 2, 3].map((c) => `<td style="border:1px solid #999;padding:6px 10px;font-size:.78rem">${r === 1 ? ["Nội dung", "Thời gian", "Kết quả"][c - 1] : "…"}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
          break;
        }
        case "btn-insert-picture": {
          if (swShort === "PowerPoint") { const ex = $("#sim-slide-extra"); if (ex) ex.innerHTML = `<div style="margin:12px auto 0;width:60%;aspect-ratio:16/7;background:linear-gradient(120deg,#ffe6da,#fdf0d4);border-radius:8px;display:grid;place-items:center;font-size:1.4rem">🖼</div>`; }
          else { const ex = $("#sim-doc-extra"); if (ex) ex.innerHTML += `<div style="margin-top:12px;height:90px;background:linear-gradient(120deg,#e3eaff,#dcf2f5);border-radius:6px;display:grid;place-items:center;font-size:1.5rem">🖼</div>`; }
          break;
        }
        case "btn-insert-textbox": { const ex = $("#sim-slide-extra"); if (ex) ex.innerHTML += `<div style="margin-top:10px;border:1.5px dashed #e04e1b;border-radius:6px;padding:6px 12px;font-size:.8rem;color:#555;text-align:center">Khung chữ mới — nhập nội dung…</div>`; break; }
        case "btn-page-number": { const ex = $("#sim-doc-extra"); if (ex) ex.innerHTML += `<p style="text-align:center;color:#888;font-size:.75rem;margin-top:14px">— Trang 1 —</p>`; break; }
        case "btn-find": { const f = container.querySelector(".sim-file"); f.textContent = "🔍 Tìm: 'thực hành' — 2 kết quả"; setTimeout(() => f.textContent = cfg.file, 1800); break; }
        case "btn-print": case "btn-open": case "btn-margins": case "btn-orientation": case "btn-columns":
        case "btn-insert-shape": case "btn-percent": case "btn-decimal": case "btn-merge": case "btn-fx":
        case "btn-slide-size": case "btn-play-current": case "btn-redo": case "btn-theme2": case "btn-transition2": {
          const f = container.querySelector(".sim-file");
          const old = f.textContent;
          f.textContent = "✓ " + target.replace("btn-", "") + " đã áp dụng";
          setTimeout(() => f.textContent = old, 1400);
          if (target === "btn-theme2") { const s = $("#sim-slide"); if (s) s.style.background = "linear-gradient(135deg,#dcf2f5,#e3eaff)"; }
          if (target === "btn-transition2") { const s = $("#sim-slide"); if (s) s.style.boxShadow = "0 0 0 3px #6a3bd8"; }
          break;
        }
        case "btn-undo": {
          if (swShort === "Word" && title) { title.style.fontWeight = ""; title.style.fontStyle = ""; title.style.textDecoration = ""; title.style.textAlign = ""; title.style.outline = ""; title.style.background = ""; title.style.fontSize = ""; const ex = $("#sim-doc-extra"); if (ex) ex.innerHTML = ""; }
          break;
        }
        case "cell-e2": case "cell-e3": case "cell-e4": case "cell-e5": {
          container.querySelectorAll(".sheet td").forEach((td) => td.style.outline = "");
          const cell = container.querySelector(`[data-target="${target}"]`);
          if (cell) cell.style.outline = "2.5px solid #157a4a";
          const ref = $("#sim-cellref"); if (ref) ref.textContent = target.replace("cell-", "").toUpperCase();
          const fb = $("#sim-formula");
          if (fb && target !== "cell-e5") fb.textContent = cell ? cell.textContent : "";
          else if (fb && !state.sumShown) fb.textContent = "";
          break;
        }
        case "btn-autosum": {
          const fb = $("#sim-formula"); if (fb) fb.textContent = "=SUM(E2:E4)";
          const c = $("#sim-cell-e5"); if (c) { c.textContent = "=SUM(E2:E4)"; c.style.fontSize = ".68rem"; c.style.outline = "2.5px solid #157a4a"; }
          const ref = $("#sim-cellref"); if (ref) ref.textContent = "E5";
          break;
        }
        case "formula-bar": {
          state.sumShown = true;
          const c = $("#sim-cell-e5");
          if (c) { c.textContent = "24"; c.classList.add("hl-cell"); c.style.fontSize = ""; }
          break;
        }
        case "btn-sort": {
          state.rows.sort((a, b) => Number(b[4]) - Number(a[4]));
          rerenderSheet();
          break;
        }
        case "btn-filter": {
          container.querySelectorAll(".f-arrow").forEach((a) => a.style.display = "inline");
          break;
        }
        case "btn-chart": {
          const z = $("#sim-chart-zone");
          if (z) z.innerHTML = `<div style="background:#fff;border-radius:8px;margin-top:12px;padding:14px;box-shadow:0 2px 10px rgba(0,0,0,.12)"><p style="margin:0 0 8px;font-size:.72rem;font-weight:700;color:#555">ĐIỂM THEO SINH VIÊN</p><div style="display:flex;gap:10px;align-items:flex-end;height:80px">${state.rows.map((r, i) => `<div style="flex:1;text-align:center"><div style="height:${Number(r[4]) * 8}px;background:${["#157a4a", "#2451d8", "#e04e1b"][i % 3]};border-radius:4px 4px 0 0"></div><span style="font-size:.6rem;color:#666">${esc(r[0].split(" ").pop())} (${r[4]})</span></div>`).join("")}</div></div>`;
          break;
        }
        case "btn-new-slide": {
          state.slides++;
          const th = $("#sim-thumbs");
          if (th) th.innerHTML += `<div class="thumb" style="width:74px;aspect-ratio:16/10;background:#fff;border:2px solid #e04e1b;border-radius:4px;display:grid;place-items:center;font-size:.6rem;color:#888">${state.slides}</div>`;
          break;
        }
        case "btn-layout": {
          const chip = $("#sim-layout-chip"); if (chip) { chip.textContent = "Title Slide"; chip.style.color = "#e04e1b"; chip.style.borderColor = "#e04e1b"; }
          const t = $("#sim-slide-title"); if (t) t.style.textAlign = "center";
          break;
        }
        case "slide-title": {
          const t = $("#sim-slide-title");
          if (t) { t.textContent = "TIN HỌC ĐẠI CƯƠNG — NHÓM 3"; t.style.color = "#222"; }
          const s = $("#sim-slide-sub"); if (s) { s.textContent = "CSE122 · Phát triển ứng dụng Web cơ bản"; s.style.color = "#777"; }
          break;
        }
        case "slide-body": { const s = $("#sim-slide"); if (s) s.style.outline = "2.5px solid #e04e1b"; break; }
        case "btn-theme": {
          const s = $("#sim-slide");
          if (s) { s.style.background = "linear-gradient(135deg,#fff7ec,#ffe6da)"; s.style.setProperty("--themed", "1"); }
          break;
        }
        case "btn-transition": { const s = $("#sim-slide"); if (s) s.style.boxShadow = "0 0 0 3px #e8a020, 0 2px 14px rgba(0,0,0,.14)"; break; }
        case "btn-play": {
          const ov = document.createElement("div");
          ov.style.cssText = "position:absolute;inset:0;background:#111;display:grid;place-items:center;z-index:5;animation:fade .3s ease";
          ov.innerHTML = `<div style="width:82%;aspect-ratio:16/9;background:linear-gradient(135deg,#fff7ec,#ffe6da);border-radius:6px;display:flex;flex-direction:column;justify-content:center;align-items:center;padding:20px">
            <h4 style="color:#222;font-size:clamp(1rem,2.4vw,1.6rem);margin:0;text-align:center">${esc($("#sim-slide-title")?.textContent || "TIN HỌC ĐẠI CƯƠNG")}</h4>
            <p style="color:#777;font-size:.8rem;margin:8px 0 0">${esc($("#sim-slide-sub")?.textContent || "")}</p>
            <p style="color:#aaa;font-size:.68rem;margin-top:18px" class="mono">Đang trình chiếu · slide 1/${state.slides}</p>
          </div>
          <button type="button" class="btn btn-sm" style="position:absolute;top:10px;right:10px;background:#fff;color:#111;border-color:#fff" data-exit>Esc · Thoát ✕</button>`;
          bodyEl.appendChild(ov);
          ov.querySelector("[data-exit]").onclick = () => ov.remove();
          break;
        }
      }
      const el = container.querySelector(`[data-target="${target}"]`);
      if (el) { el.classList.add("sim-hit-flash"); setTimeout(() => el.classList.remove("sim-hit-flash"), 500); }
    }

    return {
      el: win,
      apply,
      setTab,
      targets: () => container.querySelectorAll(".sim-target"),
      onClick(cb) {
        if (container.__simHandler) container.removeEventListener("click", container.__simHandler);
        container.__simHandler = (e) => {
          const t = e.target.closest(".sim-target");
          if (t && container.contains(t)) cb(t.dataset.target, t);
        };
        container.addEventListener("click", container.__simHandler);
      },
      highlight(target) {
        container.querySelectorAll(".sim-target.pulse").forEach((x) => x.classList.remove("pulse"));
        if (!target) return;
        const cfgTab = Object.keys(cfg.ribbons).find((tab) => (cfg.ribbons[tab] || []).some((g) => g.b.some(([t]) => t === target)));
        if (cfgTab && cfgTab !== activeTab && !cfg.tabs.some(([t]) => t === target)) setTab(cfgTab);
        const el = container.querySelector(`[data-target="${target}"]`);
        if (el) { el.classList.add("pulse"); el.scrollIntoView({ block: "nearest", behavior: "smooth" }); }
      },
      markDone(target) {
        const el = container.querySelector(`[data-target="${target}"]`);
        if (el) { el.classList.remove("pulse"); el.classList.add("done-hit"); setTimeout(() => el.classList.remove("done-hit"), 1200); }
      },
      reset() { mount(container, swShort); }
    };
  }

  window.SIM = { mount, RIBBONS };
})();