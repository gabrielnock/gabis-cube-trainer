/* 2x2 OLL trainer. Cases live in #oll2-source. Edits live in oll2-data-v1. */
(function () {
  const KEY = "oll2-data-v1";
  const PREFS_KEY = "gabis-trainer-prefs";
  const root = document.getElementById("oll2-root");
  const sourceEl = document.getElementById("oll2-source");
  if (!root || !sourceEl) return;

  let source;
  try {
    source = JSON.parse(sourceEl.textContent);
  } catch (err) {
    console.error(err);
    root.innerHTML = '<p class="f2l-error">2x2 OLL cases could not be loaded.</p>';
    return;
  }

  const byId = {};
  source.cases.forEach((c) => { byId[c.id] = c; });
  const groupLabel = (source.groups && source.groups[0] && source.groups[0].label) || "2x2 OLL";

  let ollById = null;
  function ollCase(id) {
    if (!ollById) {
      ollById = {};
      try {
        const data = JSON.parse(document.getElementById("oll-source")?.textContent || "{}");
        (data.cases || []).forEach((c) => { ollById[String(c.id || c.num)] = c; });
      } catch (_) { /* analogue thumbs stay empty */ }
    }
    return ollById[String(id)] || null;
  }

  let edits = {};
  let statusFilter = "";
  let practiceOn = false;
  let practiceIndex = 0;
  let practiceQueue = [];
  let practiceShuffle = true;
  let modalId = null;
  let modalSlot = null;
  let hiddenId = null;

  function readPrefs() {
    try {
      const parsed = JSON.parse(localStorage.getItem(PREFS_KEY) || "{}");
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch {
      return {};
    }
  }
  function writePrefs(patch) {
    localStorage.setItem(PREFS_KEY, JSON.stringify({ ...readPrefs(), ...patch }));
  }
  {
    const prefs = readPrefs();
    if (typeof prefs.oll2PracticeShuffle === "boolean") practiceShuffle = prefs.oll2PracticeShuffle;
  }

  function esc(s) {
    return String(s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function blankEdit(c) {
    return {
      status: "red",
      favorite: "primary",
      hidden: [],
      discarded: [],
      primary: { alg: c.alg, tip: "", order: null },
      secondary: { alg: c.alt || "", tip: "", order: null },
      custom: [],
    };
  }

  function normalizeStatus(status) {
    return status === "orange" || status === "green" || status === "red" ? status : "red";
  }

  function normalizeEntry(item) {
    if (!item || typeof item !== "object") return null;
    const alg = String(item.alg || "").trim();
    if (!alg) return null;
    const out = { alg };
    if (typeof item.tip === "string") out.tip = item.tip;
    if (item.order != null && Number.isFinite(Number(item.order))) out.order = Number(item.order);
    return out;
  }

  function slotFields(raw) {
    if (!raw || typeof raw !== "object") return null;
    const out = {};
    if (typeof raw.alg === "string" && raw.alg.trim()) out.alg = raw.alg.trim();
    if (typeof raw.tip === "string") out.tip = raw.tip;
    if (raw.order != null && Number.isFinite(Number(raw.order))) out.order = Number(raw.order);
    return Object.keys(out).length ? out : null;
  }

  function normalizeOll2(data) {
    if (!data || typeof data !== "object" || Array.isArray(data)) throw new Error("Invalid 2x2 OLL data");
    const out = {};
    Object.keys(data).forEach((id) => {
      if (!byId[id]) return;
      const raw = data[id];
      if (!raw || typeof raw !== "object" || Array.isArray(raw)) return;
      const slim = {};
      if (raw.status === "orange" || raw.status === "green") slim.status = raw.status;
      if (typeof raw.favorite === "string" && raw.favorite) slim.favorite = raw.favorite;
      if (Array.isArray(raw.hidden)) slim.hidden = raw.hidden.map(String).filter(Boolean);
      if (Array.isArray(raw.discarded)) slim.discarded = raw.discarded.map(String).filter(Boolean);
      const primary = slotFields(raw.primary);
      if (primary) slim.primary = primary;
      const secondary = slotFields(raw.secondary);
      if (secondary) slim.secondary = secondary;
      if (Array.isArray(raw.custom)) {
        slim.custom = raw.custom.map(normalizeEntry).filter(Boolean);
        if (!slim.custom.length) delete slim.custom;
      }
      if (Object.keys(slim).length) out[id] = slim;
    });
    return out;
  }

  function applySaved(saved) {
    edits = {};
    source.cases.forEach((c) => {
      const o = saved[c.id] || {};
      const edit = blankEdit(c);
      if (o.status === "orange" || o.status === "green") edit.status = o.status;
      if (o.favorite) edit.favorite = o.favorite;
      if (Array.isArray(o.hidden)) edit.hidden = o.hidden.map(String);
      if (Array.isArray(o.discarded)) edit.discarded = o.discarded.map(String);
      if (o.primary && typeof o.primary.alg === "string" && o.primary.alg.trim()) edit.primary.alg = o.primary.alg.trim();
      if (o.primary && typeof o.primary.tip === "string") edit.primary.tip = o.primary.tip;
      if (o.primary && o.primary.order != null && Number.isFinite(Number(o.primary.order))) edit.primary.order = Number(o.primary.order);
      if (o.secondary && typeof o.secondary.alg === "string" && o.secondary.alg.trim()) edit.secondary.alg = o.secondary.alg.trim();
      if (o.secondary && typeof o.secondary.tip === "string") edit.secondary.tip = o.secondary.tip;
      if (o.secondary && o.secondary.order != null && Number.isFinite(Number(o.secondary.order))) edit.secondary.order = Number(o.secondary.order);
      if (Array.isArray(o.custom)) edit.custom = o.custom.map(normalizeEntry).filter(Boolean);
      edits[c.id] = edit;
    });
  }

  function load() {
    try {
      applySaved(normalizeOll2(JSON.parse(localStorage.getItem(KEY) || "{}")));
    } catch {
      applySaved({});
    }
  }

  function compact() {
    const out = {};
    source.cases.forEach((c) => {
      const e = edits[c.id];
      const slim = {};
      if (e.status === "orange" || e.status === "green") slim.status = e.status;
      if (e.favorite && e.favorite !== "primary") slim.favorite = e.favorite;
      if (e.hidden.length) slim.hidden = e.hidden.slice();
      if (e.discarded.length) slim.discarded = e.discarded.slice();
      const primary = {};
      if (e.primary.alg !== c.alg) primary.alg = e.primary.alg;
      if (e.primary.tip) primary.tip = e.primary.tip;
      if (e.primary.order != null) primary.order = e.primary.order;
      if (Object.keys(primary).length) slim.primary = primary;
      const secondary = {};
      if (e.secondary.alg !== (c.alt || "")) secondary.alg = e.secondary.alg;
      if (e.secondary.tip) secondary.tip = e.secondary.tip;
      if (e.secondary.order != null) secondary.order = e.secondary.order;
      if (Object.keys(secondary).length) slim.secondary = secondary;
      if (e.custom.length) slim.custom = e.custom.map((item) => ({ ...item }));
      if (Object.keys(slim).length) out[c.id] = slim;
    });
    return out;
  }

  function save() {
    localStorage.setItem(KEY, JSON.stringify(compact()));
    const stamp = document.getElementById("save-stamp");
    if (stamp) stamp.textContent = "Saved · " + new Date().toLocaleTimeString();
  }

  function slotsOf(e) {
    const slots = [];
    if (!e.discarded.includes("primary")) slots.push("primary");
    if (e.secondary && e.secondary.alg && !e.discarded.includes("secondary")) slots.push("secondary");
    e.custom.forEach((_, i) => slots.push("custom-" + i));
    return slots;
  }
  function entryOf(e, slot) {
    if (slot === "primary") return e.primary;
    if (slot === "secondary") return e.secondary;
    const m = /^custom-(\d+)$/.exec(slot);
    return m ? e.custom[Number(m[1])] : null;
  }
  function absent(e) {
    return new Set([...(e.hidden || []), ...(e.discarded || [])]);
  }
  function orderOf(entry) {
    if (entry && entry.order != null && Number.isFinite(Number(entry.order))) return Number(entry.order);
    return window.gabisCube && window.gabisCube.computeAlgOrder
      ? window.gabisCube.computeAlgOrder(entry ? entry.alg : "")
      : null;
  }
  function computedOrder(alg) {
    return window.gabisCube && window.gabisCube.computeAlgOrder
      ? window.gabisCube.computeAlgOrder(alg)
      : null;
  }

  function normDeg(deg) {
    return ((Number(deg) || 0) % 360 + 360) % 360;
  }
  function parseLeadingY(alg) {
    const trimmed = String(alg || "").trim();
    const m = trimmed.match(/^(y2'|y2|y'|y)(?:\s+|$)(.*)$/i);
    if (!m) return { auf: null, rest: trimmed, deg: 0 };
    const token = m[1].toLowerCase();
    let deg = 180;
    if (token === "y") deg = 90;
    else if (token === "y'") deg = -90;
    return { auf: m[1], rest: (m[2] || "").trim(), deg };
  }
  function applyDiagramRotation(row, deg) {
    const figure = row.querySelector(".diagram");
    const svg = figure && figure.querySelector(":scope > .cube-svg");
    if (!svg) return;
    const rot = "rotate(" + normDeg(deg) + "deg)";
    svg.style.transform = rot;
    document
      .querySelectorAll('#trainer-oll2 .ref-row[data-case="' + row.dataset.case + '"] .thumb .cube-svg')
      .forEach((thumb) => {
        thumb.style.transform = rot;
      });
  }
  function formatAlgHtml(alg, fadeY) {
    const sourceAlg = String(alg || "");
    if (!fadeY) return esc(sourceAlg);
    const { auf, rest } = parseLeadingY(sourceAlg);
    if (!auf) return esc(sourceAlg);
    return (
      '<span class="alg-auf">' + esc(auf) + "</span>" +
      (rest ? ' <span class="alg-rest">' + esc(rest) + "</span>" : "")
    );
  }

  function algRowHtml(slot, entry, fav) {
    const order = orderOf(entry);
    const tip = typeof entry.tip === "string" ? entry.tip.trim() : "";
    return (
      '<div class="alg-row" data-slot="' + esc(slot) + '">' +
      '<div class="alg-body">' +
      '<div class="alg-tools screen-only">' +
      '<button type="button" class="btn-alg-tool" data-oll2-edit="' + esc(slot) + '" data-tooltip="Edit" aria-label="Edit algorithm"><i class="fa-solid fa-pen" aria-hidden="true"></i></button>' +
      '<label class="fav" data-tooltip="Favorite" aria-label="Favorite"><input type="checkbox" data-oll2-fav="' + esc(slot) + '"' +
      (fav ? " checked" : "") +
      ' /><span>★</span></label>' +
      '<span class="alg-order" data-tooltip="Order of permutation — times to repeat this alg to return to start" aria-label="Order of permutation"><span class="alg-order-n">' +
      (order != null ? esc(order) : "?") +
      "</span></span></div>" +
      '<p class="alg' + (fav ? " primary" : "") + '" data-alg-text>' + formatAlgHtml(entry.alg, fav) + "</p>" +
      (tip
        ? '<div class="inline-box tip-box alg-meta"><span class="inline-label" title="Tip"><i class="fa-solid fa-lightbulb" aria-hidden="true"></i><span class="sr-only">Tip</span></span><span class="inline-value">' +
          esc(tip) +
          "</span></div>"
        : "") +
      "</div></div>"
    );
  }

  function analogueHtml(c) {
    const oll = ollCase(c.analogue);
    if (!oll || !oll.svg) return "";
    const name = oll.name ? " · " + oll.name : "";
    const label = "3×3 analogue: OLL " + c.analogue + name;
    const svg = String(oll.svg)
      .replace(/\bclass=['"]cube-svg['"]/, "class='cube-svg oll2-analogue-svg'")
      .replace(/\swidth=['"]200['"]/, "")
      .replace(/\sheight=['"]200['"]/, "");
    return '<span class="oll2-analogue" title="' + esc(label) + '" aria-label="' + esc(label) + '">' + svg + "</span>";
  }

  function paintRow(row) {
    const id = row.dataset.case;
    const e = edits[id];
    if (!e) return;
    const gone = absent(e);
    const slots = slotsOf(e);
    const visible = slots.filter((s) => !gone.has(s));
    if (!visible.includes(e.favorite)) e.favorite = visible[0] || slots[0] || "primary";
    const ordered = [];
    if (e.favorite && slots.includes(e.favorite)) ordered.push(e.favorite);
    slots.forEach((s) => { if (s !== e.favorite) ordered.push(s); });
    const list = row.querySelector("[data-alg-list]");
    if (list) {
      list.innerHTML = ordered.map((slot) => {
        const entry = entryOf(e, slot);
        if (!entry || !entry.alg) return "";
        return algRowHtml(slot, entry, slot === e.favorite && !gone.has(slot));
      }).join("");
      list.querySelectorAll(".alg-row").forEach((algRow) => {
        const hidden = gone.has(algRow.dataset.slot);
        algRow.hidden = hidden;
        algRow.classList.toggle("is-favorite", algRow.dataset.slot === e.favorite && !hidden);
      });
    }
    const showBtn = row.querySelector("[data-oll2-show-hidden]");
    if (showBtn) {
      showBtn.hidden = e.hidden.length === 0;
      const n = showBtn.querySelector("[data-hidden-count]");
      if (n) n.textContent = String(e.hidden.length);
    }
    e.status = normalizeStatus(e.status);
    row.dataset.status = e.status;
    row.querySelectorAll("[data-oll2-status]").forEach((input) => {
      input.checked = input.dataset.oll2Status === e.status;
    });
    const ref = document.querySelector('#trainer-oll2 .ref-row[data-case="' + id + '"]');
    const fav = entryOf(e, e.favorite);
    const starred = fav && fav.alg && !gone.has(e.favorite) ? fav : null;
    applyDiagramRotation(row, starred ? parseLeadingY(starred.alg).deg : 0);
    if (ref) {
      ref.dataset.status = e.status;
      const refAlg = ref.querySelector("[data-ref-alg]");
      if (refAlg) refAlg.innerHTML = starred ? formatAlgHtml(starred.alg, true) : "";
    }
  }

  function render() {
    const group = source.groups[0];
    const refs = source.cases.map((c) => {
      const e = edits[c.id];
      return (
        '<div class="ref-row" data-case="' + esc(c.id) + '" data-status="' + esc(e.status) + '">' +
        '<a class="ref-link" href="#oll2-' + esc(c.id) + '"><span class="thumb">' + c.svg + "</span><span>" +
        esc(c.name) +
        "</span></a>" +
        '<span class="ref-alg" data-ref-alg>' + esc(e.primary.alg) + "</span></div>"
      );
    }).join("");
    const cards = source.cases.map((c) => {
      const e = edits[c.id];
      return (
        '<div class="case-row" data-case="' + esc(c.id) + '" data-group="' + esc(group.id) + '" data-status="' + esc(e.status) + '" id="oll2-' + esc(c.id) + '">' +
        '<article class="card">' +
        '<header class="card-header"><span class="group">' + esc(groupLabel) + "</span></header>" +
        '<div class="title-row"><h1 class="title">' + esc(c.name) + '</h1>' +
        '<span class="case-prob" title="Probability among the 27 last-layer orientations">' + esc(c.probability) + "</span>" +
        '<button type="button" class="status-toggle screen-only" data-oll2-status-toggle aria-expanded="false" aria-label="Learning status" title="Status"><span class="status-pip" aria-hidden="true"></span></button></div>' +
        '<div class="inline-box setup-box"><span class="inline-label" title="Setup"><i class="fa-solid fa-shuffle" aria-hidden="true"></i><span class="sr-only">Setup</span></span><span class="inline-value alg">' +
        esc(c.setup) +
        "</span></div>" +
        '<figure class="diagram">' + c.svg + analogueHtml(c) + "</figure>" +
        '<div class="alg-list" data-alg-list></div>' +
        '<div class="card-actions screen-only">' +
        '<button type="button" class="btn-card-quiet btn-show-hidden" data-oll2-show-hidden hidden title="Show hidden algorithms" aria-label="Show hidden algorithms"><i class="fa-solid fa-eye" aria-hidden="true"></i><span class="n" data-hidden-count>0</span></button>' +
        '<button type="button" class="btn-card-quiet btn-add-alg" data-oll2-add-alg title="Add algorithm" aria-label="Add algorithm">+</button>' +
        "</div></article>" +
        '<aside class="status-panel screen-only" aria-label="Learning status">' +
        '<label class="status-opt red" title="Not learned"><input type="checkbox" data-oll2-status="red" /><span class="dot"></span><span class="status-text">Not learned</span></label>' +
        '<label class="status-opt orange" title="Learning"><input type="checkbox" data-oll2-status="orange" /><span class="dot"></span><span class="status-text">Learning</span></label>' +
        '<label class="status-opt green" title="Learned"><input type="checkbox" data-oll2-status="green" /><span class="dot"></span><span class="status-text">Learned</span></label>' +
        "</aside></div>"
      );
    }).join("");
    root.innerHTML =
      '<section class="group-section" id="oll2" data-group="oll2">' +
      '<h2 class="group-heading">' + esc(groupLabel) + "</h2>" +
      '<div class="ref-list">' + refs + "</div>" +
      '<div class="cards">' + cards + "</div></section>";
    root.querySelectorAll(".case-row").forEach(paintRow);
    applyFilter();
    updateCounts();
  }

  function rowById(id) {
    return document.querySelector('#trainer-oll2 .case-row[data-case="' + id + '"]');
  }

  function updateCounts() {
    const counts = { red: 0, orange: 0, green: 0 };
    source.cases.forEach((c) => {
      const st = normalizeStatus(edits[c.id].status);
      counts[st]++;
    });
    Object.entries(counts).forEach(([k, v]) => {
      const el = document.querySelector('[data-oll2-count="' + k + '"]');
      if (el) el.textContent = String(v);
    });
    document.querySelectorAll("[data-oll2-group]").forEach((chip) => {
      const total = counts.red + counts.orange + counts.green;
      ["red", "orange", "green"].forEach((key) => {
        const seg = chip.querySelector('[data-seg="' + key + '"]');
        if (!seg) return;
        const n = counts[key];
        seg.style.flex = n > 0 ? n + " 1 0%" : "0 0 0%";
        seg.style.display = n > 0 ? "block" : "none";
      });
      const countEl = chip.querySelector("[data-nav-count]");
      if (countEl) countEl.textContent = String(total);
    });
  }

  function applyFilter() {
    const section = document.getElementById("oll2");
    document.querySelectorAll("#trainer-oll2 .case-row, #trainer-oll2 .ref-row").forEach((el) => {
      const st = normalizeStatus(edits[el.dataset.case].status);
      el.dataset.status = st;
      const show = !statusFilter || st === statusFilter;
      el.hidden = !show;
      el.classList.toggle("is-filtered-out", !show);
    });
    if (section) {
      const any = [...section.querySelectorAll(".case-row")].some((r) => !r.hidden);
      section.hidden = !any && !practiceOn;
    }
    if (practiceOn) {
      document.querySelectorAll("#trainer-oll2 .case-row, #trainer-oll2 .ref-row").forEach((el) => {
        el.hidden = false;
        el.classList.remove("is-filtered-out");
      });
      if (section) section.hidden = false;
      rebuildPractice(true);
      refreshPractice();
    }
  }

  function selectedStatuses() {
    return new Set(
      [...document.querySelectorAll("[data-oll2-practice-status]:checked")].map((el) => el.dataset.oll2PracticeStatus)
    );
  }
  function selectedGroups() {
    return new Set(
      [...document.querySelectorAll("[data-oll2-practice-group]:checked")].map((el) => el.dataset.oll2PracticeGroup)
    );
  }
  function eligibleIds() {
    const statuses = selectedStatuses();
    const groups = selectedGroups();
    if (!statuses.size && !groups.size) return [];
    return source.cases.filter((c) => {
      const st = normalizeStatus(edits[c.id].status);
      return (statuses.size && statuses.has(st)) || (groups.size && groups.has(c.group));
    }).map((c) => c.id);
  }
  function shuffle(ids) {
    const a = ids.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = a[i];
      a[i] = a[j];
      a[j] = tmp;
    }
    return a;
  }
  function updatePool() {
    const n = eligibleIds().length;
    const el = document.getElementById("oll2-practice-pool-count");
    if (el) {
      el.textContent = String(n);
      el.title = n + (n === 1 ? " case" : " cases") + " in practice pool";
    }
  }
  function syncOrderSwitch() {
    const sw = document.getElementById("oll2-practice-order-switch");
    if (!sw) return;
    sw.dataset.mode = practiceShuffle ? "shuffle" : "fixed";
    sw.querySelectorAll("[data-oll2-practice-order]").forEach((btn) => {
      const on = btn.dataset.oll2PracticeOrder === (practiceShuffle ? "shuffle" : "fixed");
      btn.setAttribute("aria-pressed", on ? "true" : "false");
    });
  }
  function savePracticePrefs() {
    writePrefs({
      oll2PracticeShuffle: practiceShuffle,
      oll2PracticeStatuses: [...selectedStatuses()],
      oll2PracticeGroups: [...selectedGroups()],
    });
  }
  function restorePracticePrefs() {
    const prefs = readPrefs();
    if (Array.isArray(prefs.oll2PracticeStatuses)) {
      const on = new Set(prefs.oll2PracticeStatuses);
      document.querySelectorAll("[data-oll2-practice-status]").forEach((el) => {
        el.checked = on.has(el.dataset.oll2PracticeStatus);
      });
    }
    if (Array.isArray(prefs.oll2PracticeGroups)) {
      const on = new Set(prefs.oll2PracticeGroups);
      document.querySelectorAll("[data-oll2-practice-group]").forEach((el) => {
        el.checked = on.has(el.dataset.oll2PracticeGroup);
      });
    }
    syncOrderSwitch();
    updatePool();
  }
  function rebuildPractice(keepCurrent) {
    const ids = eligibleIds();
    const currentId = keepCurrent ? practiceQueue[practiceIndex] : null;
    practiceQueue = practiceShuffle ? shuffle(ids) : ids.slice();
    if (currentId) {
      const idx = practiceQueue.indexOf(currentId);
      practiceIndex = idx >= 0 ? idx : 0;
    } else {
      practiceIndex = 0;
    }
    updatePool();
  }
  function setPracticeUi(on) {
    practiceOn = on;
    document.body.classList.toggle("practice-mode", on);
    const btn = document.getElementById("btn-oll2-practice");
    if (btn) {
      btn.setAttribute("aria-pressed", on ? "true" : "false");
      btn.textContent = on ? "Exit practice" : "Practice";
    }
    const picker = document.getElementById("oll2-practice-picker");
    if (picker) picker.hidden = !on;
    if (on && window.gabisSetSideNav) {
      window.gabisSetSideNav(true);
      requestAnimationFrame(() => window.gabisSyncNavChipSizes?.("oll2-practice-picker"));
    }
    if (!on) {
      practiceQueue = [];
      practiceIndex = 0;
      document.querySelectorAll("#trainer-oll2 .case-row.is-practice-current").forEach((r) => {
        r.classList.remove("is-practice-current");
      });
    }
  }
  function refreshPractice() {
    if (!practiceOn) return;
    updatePool();
    const meta = document.getElementById("practice-meta");
    document.querySelectorAll("#trainer-oll2 .case-row").forEach((r) => r.classList.remove("is-practice-current"));
    if (!practiceQueue.length) {
      if (meta) {
        meta.textContent = "0 / 0";
        meta.title = "No cases match the practice filters";
      }
      return;
    }
    if (practiceIndex >= practiceQueue.length) practiceIndex = practiceQueue.length - 1;
    if (practiceIndex < 0) practiceIndex = 0;
    const current = rowById(practiceQueue[practiceIndex]);
    if (!current) return;
    current.classList.add("is-practice-current");
    current.hidden = false;
    if (meta) {
      meta.textContent = (practiceIndex + 1) + " / " + practiceQueue.length;
      const name = current.querySelector(".title")?.textContent?.trim() || practiceQueue[practiceIndex];
      meta.title = name + (practiceShuffle ? " · shuffled" : " · fixed order");
    }
    current.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }
  function practiceStep(delta) {
    if (!practiceOn) return;
    if (!practiceQueue.length) {
      rebuildPractice(false);
      refreshPractice();
      return;
    }
    practiceIndex = (practiceIndex + delta + practiceQueue.length) % practiceQueue.length;
    refreshPractice();
  }
  function enterPractice() {
    setPracticeUi(true);
    rebuildPractice(false);
    refreshPractice();
  }
  function exitPractice() {
    if (!practiceOn) return;
    const current = document.querySelector("#trainer-oll2 .case-row.is-practice-current");
    const id = current?.id;
    setPracticeUi(false);
    applyFilter();
    if (id) requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ block: "start" }));
  }

  function closeStatus(except) {
    document.querySelectorAll("#trainer-oll2 .case-row.status-open").forEach((row) => {
      if (except && row === except) return;
      row.classList.remove("status-open");
      const t = row.querySelector("[data-oll2-status-toggle]");
      if (t) t.setAttribute("aria-expanded", "false");
    });
  }

  function ensureModals() {
    if (document.getElementById("oll2-modal")) return;
    const wrap = document.createElement("div");
    wrap.innerHTML =
      '<div class="modal" id="oll2-modal" aria-hidden="true" role="dialog" aria-modal="true" aria-labelledby="oll2-modal-title">' +
      '<div class="modal-backdrop" id="oll2-modal-backdrop"></div><div class="modal-panel">' +
      '<h3 id="oll2-modal-title">Add alg</h3>' +
      '<label>Algorithm<input type="text" id="oll2-modal-input" autocomplete="off" /></label>' +
      '<label>Tip<input type="text" id="oll2-modal-tip" placeholder="Optional tip for this alg" autocomplete="off" /></label>' +
      '<label>Order of permutation<input type="number" id="oll2-modal-order" min="1" max="1260" inputmode="numeric" autocomplete="off" /></label>' +
      '<div class="modal-actions"><button type="button" class="btn btn-ghost btn-icon" id="oll2-modal-hide" hidden title="Hide" aria-label="Hide algorithm"><i class="fa-solid fa-eye-slash" aria-hidden="true"></i></button>' +
      '<span class="modal-actions-spacer"></span>' +
      '<button type="button" class="btn btn-ghost btn-icon" id="oll2-modal-cancel" title="Cancel" aria-label="Cancel"><i class="fa-solid fa-xmark" aria-hidden="true"></i></button>' +
      '<button type="button" class="btn btn-primary btn-icon" id="oll2-modal-save" title="Add" aria-label="Add"><i class="fa-solid fa-plus" aria-hidden="true"></i></button>' +
      "</div></div></div>" +
      '<div class="modal" id="oll2-hidden-modal" aria-hidden="true" role="dialog" aria-modal="true" aria-labelledby="oll2-hidden-title">' +
      '<div class="modal-backdrop" id="oll2-hidden-backdrop"></div><div class="modal-panel modal-panel-wide">' +
      '<h3 id="oll2-hidden-title">Hidden algs</h3><div id="oll2-hidden-list" class="hidden-modal-list"></div>' +
      '<div class="modal-actions"><button type="button" class="btn btn-primary btn-icon" id="oll2-hidden-close" title="Close" aria-label="Close"><i class="fa-solid fa-xmark" aria-hidden="true"></i></button></div>' +
      "</div></div>";
    document.body.appendChild(wrap);
  }

  function syncModalOrder(force) {
    const input = document.getElementById("oll2-modal-input");
    const orderInput = document.getElementById("oll2-modal-order");
    if (!input || !orderInput) return;
    if (!force && orderInput.dataset.manual === "1") return;
    const computed = computedOrder((input.value || "").trim());
    orderInput.value = computed != null ? String(computed) : "";
    orderInput.dataset.manual = "0";
  }

  function openModal(id, slot) {
    modalId = id;
    modalSlot = slot;
    const c = byId[id];
    const e = edits[id];
    const editing = !!slot;
    const title = document.getElementById("oll2-modal-title");
    const input = document.getElementById("oll2-modal-input");
    const tipInput = document.getElementById("oll2-modal-tip");
    const orderInput = document.getElementById("oll2-modal-order");
    const saveBtn = document.getElementById("oll2-modal-save");
    const hideBtn = document.getElementById("oll2-modal-hide");
    if (title) title.textContent = (editing ? "Edit alg" : "Add alg") + " · " + (c ? c.name : id);
    if (saveBtn) {
      const label = editing ? "Save" : "Add";
      saveBtn.title = label;
      saveBtn.setAttribute("aria-label", label);
      saveBtn.innerHTML = '<i class="fa-solid ' + (editing ? "fa-check" : "fa-plus") + '" aria-hidden="true"></i>';
    }
    if (hideBtn) hideBtn.hidden = !editing;
    const entry = editing ? entryOf(e, slot) : null;
    if (input) input.value = entry ? entry.alg : "";
    if (tipInput) tipInput.value = entry && entry.tip ? entry.tip : "";
    if (orderInput) {
      const shown = entry && entry.order != null ? entry.order : computedOrder(entry ? entry.alg : "");
      orderInput.value = shown != null ? String(shown) : "";
      orderInput.dataset.manual = entry && entry.order != null ? "1" : "0";
    }
    const modal = document.getElementById("oll2-modal");
    modal?.classList.add("is-open");
    modal?.setAttribute("aria-hidden", "false");
    setTimeout(() => input?.focus(), 30);
  }
  function closeModal() {
    modalId = null;
    modalSlot = null;
    const modal = document.getElementById("oll2-modal");
    modal?.classList.remove("is-open");
    modal?.setAttribute("aria-hidden", "true");
  }
  function writeEntry(entry, alg, tip, order) {
    entry.alg = alg;
    entry.tip = tip;
    entry.order = order;
  }
  function submitModal() {
    if (!modalId || !edits[modalId]) return;
    const alg = (document.getElementById("oll2-modal-input")?.value || "").trim();
    if (!alg) return;
    const tip = (document.getElementById("oll2-modal-tip")?.value || "").trim();
    const orderVal = Number(document.getElementById("oll2-modal-order")?.value);
    const computed = computedOrder(alg);
    let order = null;
    if (Number.isFinite(orderVal) && orderVal >= 1) {
      order = Math.round(orderVal);
      if (computed != null && order === computed) order = null;
    }
    const e = edits[modalId];
    if (modalSlot) {
      const entry = entryOf(e, modalSlot);
      if (entry) writeEntry(entry, alg, tip, order);
    } else {
      e.custom.push({ alg, ...(tip ? { tip } : {}), ...(order != null ? { order } : {}) });
      e.favorite = "custom-" + (e.custom.length - 1);
    }
    save();
    const row = rowById(modalId);
    if (row) paintRow(row);
    closeModal();
  }

  function hideSlot(id, slot) {
    const e = edits[id];
    const gone = absent(e);
    if (gone.has(slot)) return false;
    const visible = slotsOf(e).filter((s) => !gone.has(s) && s !== slot);
    if (!visible.length) return false;
    e.hidden.push(slot);
    if (e.favorite === slot) e.favorite = visible[0];
    save();
    const row = rowById(id);
    if (row) paintRow(row);
    return true;
  }
  function remap(slot, removed) {
    const m = /^custom-(\d+)$/.exec(String(slot));
    if (!m) return slot;
    const i = Number(m[1]);
    if (i === removed) return null;
    if (i > removed) return "custom-" + (i - 1);
    return slot;
  }
  function closeHidden() {
    hiddenId = null;
    const modal = document.getElementById("oll2-hidden-modal");
    modal?.classList.remove("is-open");
    modal?.setAttribute("aria-hidden", "true");
  }
  function refreshHidden() {
    const list = document.getElementById("oll2-hidden-list");
    const e = edits[hiddenId];
    if (!list || !e) return;
    if (!e.hidden.length) {
      closeHidden();
      return;
    }
    list.innerHTML = "";
    const title = document.getElementById("oll2-hidden-title");
    const c = byId[hiddenId];
    if (title) title.textContent = "Hidden algs · " + (c ? c.name : hiddenId);
    e.hidden.forEach((slot) => {
      const entry = entryOf(e, slot);
      const item = document.createElement("div");
      item.className = "hidden-modal-item";
      const text = document.createElement("p");
      text.className = "alg";
      text.textContent = entry ? entry.alg : slot;
      const actions = document.createElement("div");
      actions.className = "hidden-modal-actions";
      const showBtn = document.createElement("button");
      showBtn.type = "button";
      showBtn.className = "btn btn-ghost btn-icon";
      showBtn.title = "Show";
      showBtn.setAttribute("aria-label", "Show algorithm");
      showBtn.innerHTML = '<i class="fa-solid fa-eye" aria-hidden="true"></i>';
      showBtn.addEventListener("click", () => {
        e.hidden = e.hidden.filter((s) => s !== slot);
        save();
        const row = rowById(hiddenId);
        if (row) paintRow(row);
        refreshHidden();
      });
      const removeBtn = document.createElement("button");
      removeBtn.type = "button";
      removeBtn.className = "btn btn-danger btn-icon";
      removeBtn.title = "Remove";
      removeBtn.setAttribute("aria-label", "Remove algorithm");
      removeBtn.innerHTML = '<i class="fa-solid fa-trash" aria-hidden="true"></i>';
      removeBtn.addEventListener("click", () => {
        if (!confirm("Remove this algorithm permanently?")) return;
        const m = /^custom-(\d+)$/.exec(slot);
        if (m) {
          const idx = Number(m[1]);
          e.custom.splice(idx, 1);
          if (String(e.favorite).startsWith("custom-")) e.favorite = remap(e.favorite, idx) || "primary";
          e.hidden = e.hidden.map((s) => remap(s, idx)).filter(Boolean);
          e.discarded = e.discarded.map((s) => remap(s, idx)).filter(Boolean);
        } else if ((slot === "primary" || slot === "secondary") && !e.discarded.includes(slot)) {
          e.discarded.push(slot);
          e.hidden = e.hidden.filter((s) => s !== slot);
          if (e.favorite === slot) {
            e.favorite = slotsOf(e).find((s) => !absent(e).has(s)) || "primary";
          }
        }
        save();
        const row = rowById(hiddenId);
        if (row) paintRow(row);
        refreshHidden();
      });
      actions.append(showBtn, removeBtn);
      item.append(text, actions);
      list.appendChild(item);
    });
  }
  function openHidden(id) {
    hiddenId = id;
    refreshHidden();
    const modal = document.getElementById("oll2-hidden-modal");
    modal?.classList.add("is-open");
    modal?.setAttribute("aria-hidden", "false");
  }

  root.addEventListener("change", (event) => {
    const row = event.target.closest(".case-row");
    if (!row) return;
    const e = edits[row.dataset.case];
    if (!e) return;
    if (event.target.matches("[data-oll2-status]")) {
      e.status = event.target.checked ? event.target.dataset.oll2Status : "red";
      e.status = normalizeStatus(e.status);
      save();
      paintRow(row);
      applyFilter();
      updateCounts();
      closeStatus();
    }
    if (event.target.matches("[data-oll2-fav]")) {
      e.favorite = event.target.checked ? event.target.dataset.oll2Fav : "primary";
      save();
      paintRow(row);
    }
  });
  root.addEventListener("click", (event) => {
    const row = event.target.closest(".case-row");
    const toggle = event.target.closest("[data-oll2-status-toggle]");
    if (toggle && row) {
      const open = !row.classList.contains("status-open");
      closeStatus(open ? row : null);
      row.classList.toggle("status-open", open);
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
      return;
    }
    const add = event.target.closest("[data-oll2-add-alg]");
    if (add && row) {
      openModal(row.dataset.case, null);
      return;
    }
    const edit = event.target.closest("[data-oll2-edit]");
    if (edit && row) {
      openModal(row.dataset.case, edit.dataset.oll2Edit);
      return;
    }
    const show = event.target.closest("[data-oll2-show-hidden]");
    if (show && row) openHidden(row.dataset.case);
  });

  document.querySelectorAll("[data-oll2-filter]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const wasOn = btn.classList.contains("is-on");
      document.querySelectorAll("[data-oll2-filter]").forEach((b) => b.classList.remove("is-on"));
      statusFilter = "";
      if (!wasOn) {
        btn.classList.add("is-on");
        statusFilter = btn.dataset.oll2Filter;
      }
      applyFilter();
    });
  });
  document.getElementById("btn-oll2-practice")?.addEventListener("click", () => {
    if (practiceOn) exitPractice();
    else enterPractice();
  });
  document.getElementById("oll2-practice-picker")?.addEventListener("change", () => {
    savePracticePrefs();
    updatePool();
    if (practiceOn) {
      rebuildPractice(true);
      refreshPractice();
    }
  });
  document.getElementById("oll2-practice-order-switch")?.addEventListener("click", (event) => {
    const opt = event.target.closest("[data-oll2-practice-order]");
    if (!opt) return;
    const next = opt.dataset.oll2PracticeOrder === "shuffle";
    if (next === practiceShuffle) return;
    practiceShuffle = next;
    savePracticePrefs();
    syncOrderSwitch();
    if (practiceOn) {
      rebuildPractice(true);
      refreshPractice();
    }
  });

  document.addEventListener("click", (event) => {
    const modalBtn = event.target.closest("#oll2-modal button, #oll2-hidden-modal button, #oll2-modal-backdrop, #oll2-hidden-backdrop");
    if (modalBtn) {
      if (modalBtn.id === "oll2-modal-save") submitModal();
      else if (modalBtn.id === "oll2-modal-hide") {
        if (modalId && modalSlot) {
          const ok = hideSlot(modalId, modalSlot);
          if (!ok) alert("Keep at least one algorithm visible.");
          else closeModal();
        }
      } else if (modalBtn.id === "oll2-hidden-close" || modalBtn.id === "oll2-hidden-backdrop") closeHidden();
      else closeModal();
      return;
    }
    if (event.target.closest("#oll2-modal") || event.target.closest("#oll2-hidden-modal")) return;
    if (!event.target.closest("#trainer-oll2 .case-row") && !event.target.closest("#trainer-oll2 .status-panel")) closeStatus();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      closeModal();
      closeHidden();
      closeStatus();
    }
    if (event.target && event.target.id === "oll2-modal-input" && event.key === "Enter") {
      event.preventDefault();
      submitModal();
    }
  });
  document.addEventListener("input", (event) => {
    if (event.target && event.target.id === "oll2-modal-input") syncModalOrder(false);
    if (event.target && event.target.id === "oll2-modal-order") event.target.dataset.manual = "1";
  });

  let trainerTouch = null;
  document.getElementById("trainer-oll2")?.addEventListener("touchstart", (event) => {
    if (!practiceOn || event.touches.length !== 1) return;
    trainerTouch = event.touches[0].clientX;
  }, { passive: true });
  document.getElementById("trainer-oll2")?.addEventListener("touchend", (event) => {
    if (!practiceOn || trainerTouch == null) return;
    const dx = event.changedTouches[0].clientX - trainerTouch;
    trainerTouch = null;
    if (Math.abs(dx) < 48) return;
    practiceStep(dx < 0 ? 1 : -1);
  }, { passive: true });

  load();
  restorePracticePrefs();
  ensureModals();
  render();

  window.gabisTrainers = Object.assign(window.gabisTrainers || {}, {
    exportOll2: compact,
    normalizeOll2,
    importOll2(data) {
      const clean = normalizeOll2(data);
      localStorage.setItem(KEY, JSON.stringify(clean));
      applySaved(clean);
      render();
    },
    exportOll2Settings() {
      return {
        oll2PracticeShuffle: practiceShuffle,
        oll2PracticeStatuses: [...selectedStatuses()],
        oll2PracticeGroups: [...selectedGroups()],
      };
    },
    applyOll2Settings(settings) {
      if (!settings || typeof settings !== "object") return;
      if (typeof settings.oll2PracticeShuffle === "boolean") practiceShuffle = settings.oll2PracticeShuffle;
      if (Array.isArray(settings.oll2PracticeStatuses)) {
        const on = new Set(settings.oll2PracticeStatuses.filter((s) => s === "red" || s === "orange" || s === "green"));
        document.querySelectorAll("[data-oll2-practice-status]").forEach((el) => {
          el.checked = on.has(el.dataset.oll2PracticeStatus);
        });
      }
      if (Array.isArray(settings.oll2PracticeGroups)) {
        const on = new Set(settings.oll2PracticeGroups);
        document.querySelectorAll("[data-oll2-practice-group]").forEach((el) => {
          el.checked = on.has(el.dataset.oll2PracticeGroup);
        });
      }
      savePracticePrefs();
      syncOrderSwitch();
      updatePool();
      if (practiceOn) {
        rebuildPractice(true);
        refreshPractice();
      }
    },
    oll2PracticeOn: () => practiceOn,
    oll2PracticeStep: practiceStep,
    oll2ExitPractice: exitPractice,
    clearOll2Filters() {
      statusFilter = "";
      document.querySelectorAll("[data-oll2-filter].is-on").forEach((btn) => btn.classList.remove("is-on"));
      applyFilter();
    },
  });
})();
