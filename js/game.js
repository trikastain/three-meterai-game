"use strict";

/* Jianghu Tiga Meterai — Sumur di Bawah Hujan
   Main loop, state rules, rendering, UI and save/load. */

(() => {
  const { W, H, CHARACTERS, ITEMS, LORE, SCENES, DIALOGUE, ENDINGS, START } = GM;

  const SPEAKER_CHAR = {
    "He Xiran": "he_xiran",
    "He Yun": "he_yun",
    "Luo Ning": "luo_ning",
    "Qiao Mingxia": "qiao_mingxia",
    "Shen Luhua": "shen_luhua",
    "Ofsijer": "officer",
    "Penjaga": "guard",
    "Rong Yun": "rong_yun"
  };

  const canvas = document.getElementById("world");
  const ctx = canvas.getContext("2d");

  const SAVE_KEY = "tm_three_meterai_save_v1";
  const SAVE_VERSION = 1;

  const Game = {
    sceneId: null,
    scene: null,
    player: {
      x: 520,
      y: 565,
      dir: "down",
      frame: 0,
      moving: false,
      target: null,
      walkTimer: 0
    },
    inventory: [],
    flags: {},
    lore: [],
    objective: "",
    progress: {
      crateClicks: 0,
      crateFreed: false,
      bambuStep: 0,
      bambuSolved: false
    },
    selectedItem: null,
    dialogue: null,
    dialogueTimer: null,
    musicKind: null,
    muted: false,
    gameStarted: false,
    ending: null,
    paused: false,
    hover: null,
    keys: Object.create(null),
    time: 0,
    lastTs: 0
  };

  const bgCache = new Map();
  const spriteCache = new Map();
  const audio = {
    field: new Audio("assets/audio/music_field.ogg"),
    battle: new Audio("assets/audio/music_battle.ogg")
  };
  audio.field.loop = true;
  audio.battle.loop = true;
  audio.field.volume = 0;
  audio.battle.volume = 0;

  /* ---------- small helpers ---------- */

  function $(id) { return document.getElementById(id); }

  function asArray(value) {
    if (value === undefined || value === null) return [];
    return Array.isArray(value) ? value : [value];
  }

  function clamp(v, min, max) { return Math.max(min, Math.min(max, v)); }

  function hasItem(id) { return Game.inventory.includes(id); }

  function hasFlag(id) { return !!Game.flags[id]; }

  function hasLore(id) { return Game.lore.includes(id); }

  function stateForDialogue() {
    return {
      hasItem,
      hasFlag,
      hasLore,
      inventory: Game.inventory,
      flags: Game.flags,
      objective: Game.objective
    };
  }

  function satisfies(req) {
    if (!req) return true;
    if (req.item && !asArray(req.item).every(hasItem)) return false;
    if (req.flag && !asArray(req.flag).every(hasFlag)) return false;
    if (req.notItem && asArray(req.notItem).some(hasItem)) return false;
    if (req.notFlag && asArray(req.notFlag).some(hasFlag)) return false;
    return true;
  }

  function showToast(text, ms = 2600) {
    const toast = $("toast");
    toast.textContent = text;
    toast.classList.remove("hidden");
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => toast.classList.add("hidden"), ms);
  }

  function setContinueEnabled(enabled) {
    const btn = $("btn-continue");
    if (btn) btn.disabled = !enabled;
  }

  /* ---------- persistence ---------- */

  function saveGame() {
    try {
      const data = {
        version: SAVE_VERSION,
        sceneId: Game.sceneId,
        player: { x: Game.player.x, y: Game.player.y },
        inventory: Game.inventory.slice(),
        flags: { ...Game.flags },
        lore: Game.lore.slice(),
        objective: Game.objective,
        progress: { ...Game.progress },
        timestamp: Date.now()
      };
      localStorage.setItem(SAVE_KEY, JSON.stringify(data));
      setContinueEnabled(true);
    } catch (err) {
      console.warn("Gagal menyimpan:", err);
    }
  }

  function readSave() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return null;
      const data = JSON.parse(raw);
      if (!data || !SCENES[data.sceneId]) return null;
      return data;
    } catch (err) {
      console.warn("Gagal membaca save:", err);
      return null;
    }
  }

  function clearSave() {
    try { localStorage.removeItem(SAVE_KEY); } catch (err) { /* ignore */ }
  }

  function applySave(data) {
    Game.inventory = Array.isArray(data.inventory) ? data.inventory.filter((id) => ITEMS[id]) : [];
    Game.flags = data.flags && typeof data.flags === "object" ? data.flags : {};
    Game.lore = Array.isArray(data.lore) ? data.lore.filter((id) => LORE[id]) : [];
    Game.objective = data.objective || "";
    Game.progress = Object.assign({
      crateClicks: 0,
      crateFreed: false,
      bambuStep: 0,
      bambuSolved: false
    }, data.progress || {});
    Game.selectedItem = null;
    Game.dialogue = null;
    Game.ending = null;
    Game.gameStarted = true;
    Game.paused = false;
  }

  function continueGame() {
    const data = readSave();
    if (!data) {
      showToast("Belum ada kemajuan yang disimpan.");
      return;
    }
    applySave(data);
    hideTitle();
    startScene(data.sceneId, { playerX: data.player && data.player.x, playerY: data.player && data.player.y });
    showToast("Kemajuan dimuat kembali.");
  }

  /* ---------- scene flow ---------- */

  function startNewGame() {
    Game.inventory = [];
    Game.flags = {};
    Game.lore = [];
    Game.progress = { crateClicks: 0, crateFreed: false, bambuStep: 0, bambuSolved: false };
    Game.selectedItem = null;
    Game.dialogue = null;
    Game.ending = null;
    Game.gameStarted = true;
    Game.paused = false;
    Game.objective = "Bicaralah dengan Luo Ning di sumur dan baca catatan ayahmu.";
    clearSave();
    hideTitle();
    startScene(START.scene || "sumur", { opening: START.opening || "start_sumur" });
    saveGame();
  }

  function startScene(id, opts = {}) {
    const scene = SCENES[id];
    if (!scene) {
      console.error("Scene tidak ditemukan:", id);
      return;
    }
    Game.sceneId = id;
    Game.scene = scene;
    Game.player.x = opts.playerX !== undefined ? opts.playerX : scene.playerX;
    Game.player.y = opts.playerY !== undefined ? opts.playerY : scene.playerY;
    Game.player.target = null;
    Game.player.dir = "down";
    Game.player.frame = 0;
    if (Game.dialogue && Game.dialogue.timer) clearInterval(Game.dialogue.timer);
    Game.dialogue = null;
    $("dialogue").classList.add("hidden");
    Game.selectedItem = null;
    Game.hover = null;
    closePanels();
    hideEnding();
    Game.paused = false;
    updateHUD();

    if (id === "bamboo" && !Game.progress.bambuSolved) {
      Game.objective = "Ikuti getaran: batang kedua, lalu pertama, lalu ketiga.";
    }
    if (id === "sumur" && !hasItem("catatan_ayah") && !hasItem("daftar_desa") && !Game.objective) {
      Game.objective = "Bicaralah dengan Luo Ning di sumur dan baca catatan ayahmu.";
    }

    setMusic(id === "terowongan" ? "battle" : "field");
    if (opts.opening) {
      setTimeout(() => {
        if (Game.sceneId === id) startDialogue(opts.opening);
      }, 420);
    }
    saveGame();
  }

  function goScene(id, x, y, opening) {
    const scene = SCENES[id];
    if (!scene) return;
    const fade = $("fade");
    fade.classList.add("on");
    setTimeout(() => {
      startScene(id, {
        playerX: x !== undefined ? x : scene.playerX,
        playerY: y !== undefined ? y : scene.playerY,
        opening: opening || null
      });
      fade.classList.remove("on");
    }, 230);
  }

  function updateHUD() {
    if (!Game.scene) return;
    $("scene-name").textContent = Game.scene.name;
    $("objective").textContent = Game.objective || "—";
    if (!$("inventory").classList.contains("hidden")) renderInventory();
    if (!$("journal").classList.contains("hidden")) renderJournal();
    const sound = $("btn-sound");
    if (sound) sound.textContent = Game.muted ? "Suara: Mute" : "Suara: Nyala";
  }

  /* ---------- dialogue ---------- */

  function resolveNode(nodeId) {
    const node = DIALOGUE[nodeId];
    if (!node) return null;
    const text = typeof node.text === "function" ? node.text(stateForDialogue()) : node.text;
    const rawChoices = typeof node.choices === "function" ? node.choices(stateForDialogue()) : node.choices;
    const choices = asArray(rawChoices).filter((c) => satisfies(c.requires));
    return { node, text: String(text || ""), choices };
  }

  function startDialogue(nodeId) {
    if (!nodeId) return;
    const resolved = resolveNode(nodeId);
    if (!resolved) {
      console.error("Node dialog tidak ditemukan:", nodeId);
      return;
    }
    const { node, text, choices } = resolved;
    if (Game.dialogue && Game.dialogue.timer) clearInterval(Game.dialogue.timer);
    Game.dialogue = {
      nodeId,
      node,
      text,
      choices,
      revealed: 0,
      typing: false,
      timer: null
    };
    $("dialogue").classList.remove("hidden");
    $("d-speaker").textContent = node.speaker || "Narator";
    renderPortrait(node.speaker);
    $("d-text").textContent = "";
    $("d-choices").innerHTML = "";
    renderChoices(choices);
    typeText(text);
    updateDialogueHint();
    saveGame();
  }

  function renderPortrait(speaker) {
    const box = $("d-portrait");
    box.classList.remove("none");
    box.innerHTML = "";
    const key = SPEAKER_CHAR[speaker] || (CHARACTERS[speaker] ? speaker : null);
    const char = key ? CHARACTERS[key] : null;
    if (speaker === "Narator" || !char) {
      box.classList.add("none");
      return;
    }
    const img = new Image();
    img.src = char.portrait;
    box.appendChild(img);
  }

  function typeText(text) {
    const dlg = Game.dialogue;
    if (!dlg) return;
    dlg.revealed = 0;
    dlg.typing = true;
    if (dlg.timer) clearInterval(dlg.timer);
    const el = $("d-text");
    const hint = $("d-hint");
    const perTick = dlg.text.length > 140 ? 4 : 1;
    const tick = () => {
      if (!Game.dialogue) return;
      dlg.revealed = Math.min(dlg.text.length, dlg.revealed + perTick);
      el.textContent = dlg.text.slice(0, dlg.revealed);
      if (dlg.revealed >= dlg.text.length) {
        clearInterval(dlg.timer);
        dlg.typing = false;
        el.textContent = dlg.text;
        updateDialogueHint();
      }
    };
    tick();
    dlg.timer = setInterval(tick, 10);
    if (hint) hint.textContent = "Klik untuk menampilkan seluruh teks";
  }

  function updateDialogueHint() {
    const dlg = Game.dialogue;
    const hint = $("d-hint");
    if (!dlg || !hint) return;
    if (dlg.typing) hint.textContent = "Klik untuk menampilkan seluruh teks";
    else if (dlg.choices.length) hint.textContent = "Pilih jawaban";
    else hint.textContent = "Klik untuk menutup";
  }

  function renderChoices(choices) {
    const box = $("d-choices");
    box.innerHTML = "";
    if (!choices || !choices.length) {
      box.style.display = "none";
      return;
    }
    box.style.display = "flex";
    choices.forEach((choice, index) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = choice.text;
      btn.addEventListener("click", (event) => {
        event.stopPropagation();
        chooseChoice(index);
      });
      box.appendChild(btn);
    });
  }

  function chooseChoice(index) {
    const dlg = Game.dialogue;
    if (!dlg || index < 0 || index >= dlg.choices.length) return;
    const choice = dlg.choices[index];
    const action = choice.action || {};
    const scene = action.scene;
    const nextDialogue = action.dialogue;
    const ending = action.end;

    if (action.give) giveItems(action.give);
    if (action.flag) setFlags(action.flag);
    if (action.lore) addLore(action.lore);
    if (action.objective) Game.objective = action.objective;
    if (action.toast) showToast(action.toast);
    updateHUD();

    if (scene) {
      closeDialogue();
      goScene(scene, action.playerX, action.playerY, action.opening);
      return;
    }
    if (nextDialogue) {
      closeDialogue();
      startDialogue(nextDialogue);
      return;
    }
    if (ending) {
      closeDialogue();
      showEnding(ending);
      return;
    }
    if (choice.next) {
      startDialogue(choice.next);
      return;
    }
    if (dlg.node.afterAction === "rerender") {
      startDialogue(dlg.nodeId);
      return;
    }
    closeDialogue();
  }

  function closeDialogue() {
    if (Game.dialogue && Game.dialogue.timer) clearInterval(Game.dialogue.timer);
    Game.dialogue = null;
    $("dialogue").classList.add("hidden");
  }

  function advanceDialogue() {
    const dlg = Game.dialogue;
    if (!dlg) return;
    if (dlg.typing) {
      if (dlg.timer) clearInterval(dlg.timer);
      dlg.revealed = dlg.text.length;
      dlg.typing = false;
      $("d-text").textContent = dlg.text;
      updateDialogueHint();
      return;
    }
    if (dlg.choices.length > 0) return;
    closeDialogue();
  }

  function hideEnding() {
    $("ending").classList.add("hidden");
    $("ending").classList.remove("active");
    Game.ending = null;
  }

  function showEnding(endingId) {
    const ending = ENDINGS[endingId];
    if (!ending) return;
    Game.ending = endingId;
    Game.paused = true;
    closeDialogue();
    $("ending-title").textContent = ending.title;
    $("ending-text").textContent = ending.text;
    const summary = [];
    if (hasItem("buku_ukur")) summary.push("Buku Ukur");
    if (hasItem("surat_kabupaten")) summary.push("Surat Penahanan");
    if (hasFlag("pembuktian_sumur")) summary.push("catatan pembandingan");
    const hasEvidence = summary.length > 0;
    $("ending-flags").textContent = hasEvidence
      ? "Bukti: " + summary.join(", ") + "."
      : "Kau mengembalikan diri sendiri ke desa.";
    $("ending").classList.remove("hidden");
    $("ending").classList.add("active");
    $("title-screen").classList.remove("active");
    $("credits-screen").classList.add("hidden");
    $("credits-screen").classList.remove("active");
    $("hud").classList.remove("hidden");
    setMusic("field");
    saveGame();
  }

  /* ---------- items / flags / lore ---------- */

  function giveItems(items) {
    const added = [];
    asArray(items).forEach((id) => {
      if (ITEMS[id] && !Game.inventory.includes(id)) {
        Game.inventory.push(id);
        added.push(ITEMS[id].name);
      }
    });
    if (added.length) {
      playSfx("sfx_item");
      showToast("Materium: " + added.join(", "));
    }
    updateHUD();
    saveGame();
  }

  function setFlags(flags) {
    asArray(flags).forEach((id) => { Game.flags[id] = true; });
    updateHUD();
    saveGame();
  }

  function addLore(lore) {
    const added = asArray(lore).filter((id) => LORE[id] && !Game.lore.includes(id));
    if (added.length) Game.lore.push(...added);
    updateHUD();
    saveGame();
  }

  function useItemOnHotspot(itemId, hotspot) {
    const item = ITEMS[itemId];
    if (!item) return;
    if (itemId === "tali_luoning" && hotspot.puzzle) {
      handlePuzzle(hotspot);
      return;
    }
    if ((itemId === "catatan_ayah" || itemId === "daftar_desa") && hotspot.id === "well") {
      if (hasItem("catatan_ayah") && hasItem("daftar_desa") && !hasFlag("pembuktian_sumur")) {
        setFlags("pembuktian_sumur");
        addLore(["lore_sumur", "lore_catatan"]);
        Game.objective = "Cari jalan ke bawah tanah. Luo Ning punya tali penginderaan.";
        showToast("Kau membandingkan catatan dan daftar. Ada yang diubah.");
        startDialogue("sumur_well_2");
      } else {
        startDialogue("sumur_well_2");
      }
      return;
    }
    if ((itemId === "buku_ukur" || itemId === "surat_kabupaten") && hotspot.id === "meja" && Game.sceneId === "court") {
      startDialogue("court_officer_1");
      return;
    }
    showToast(`Kau memegang ${item.name}. Tidak ada gunanya di sini.`);
  }

  /* ---------- hotspots / interaction ---------- */

  function hotspotList() {
    const list = [];
    Game.scene.hotspots.forEach((h) => list.push(Object.assign({}, h, { type: h.type || "scene" })));
    Game.scene.npcs.forEach((n) => {
      list.push({
        id: "npc_" + n.id,
        x: n.x - 58,
        y: n.y - 178,
        w: 116,
        h: 200,
        node: n.node,
        label: n.label,
        type: "npc"
      });
    });
    return list;
  }

  function findHotspotAt(x, y) {
    const list = hotspotList();
    for (let i = list.length - 1; i >= 0; i--) {
      const h = list[i];
      if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) return h;
    }
    return null;
  }

  function nearestHotspot() {
    let best = null;
    let bestDist = Infinity;
    hotspotList().forEach((h) => {
      const cx = h.x + h.w / 2;
      const cy = h.y + h.h / 2;
      const d = Math.hypot(cx - Game.player.x, cy - Game.player.y);
      if (d < bestDist) { bestDist = d; best = h; }
    });
    return best;
  }

  function interactNearest() {
    if (!Game.scene) return;
    const h = nearestHotspot();
    if (!h) { showToast("Tidak ada yang bisa dibicarakan di sini."); return; }
    if (h.requires && !satisfies(h.requires)) {
      if (h.blockedNode) startDialogue(h.blockedNode);
      else showToast("Di sini masih terhalang.");
      return;
    }
    if (h.type === "npc" || h.node) {
      startDialogue(h.node);
      return;
    }
    if (h.puzzle) { handlePuzzle(h); return; }
    if (h.minclicks) { handleMinClicks(h); return; }
    if (h.action && h.action.scene) { goScene(h.action.scene, h.action.playerX, h.action.playerY, h.action.opening); return; }
    if (h.node) { startDialogue(h.node); return; }
    showToast("Tidak ada yang terjadi.");
  }

  function interact(h) {
    if (!h) return;
    if (h.requires && !satisfies(h.requires)) {
      if (h.blockedNode) startDialogue(h.blockedNode);
      else showToast("Di sini masih terhalang.");
      return;
    }
    if (h.type === "npc" || h.node) {
      startDialogue(h.node);
      return;
    }
    if (h.puzzle) { handlePuzzle(h); return; }
    if (h.minclicks) { handleMinClicks(h); return; }
    if (h.action && h.action.scene) { goScene(h.action.scene, h.action.playerX, h.action.playerY, h.action.opening); return; }
    if (h.action) showToast("Tidak ada yang terjadi.");
    else if (h.node) startDialogue(h.node);
    else showToast("Tidak ada yang terjadi.");
  }

  /* ---------- puzzles ---------- */

  function handlePuzzle(hotspot) {
    if (Game.progress.bambuSolved) {
      showToast("Getaran itu sudah selesai. Pintu batu terbuka.");
      return;
    }
    const seq = [1, 0, 2];
    const step = Game.progress.bambuStep;
    if (hotspot.index === seq[step]) {
      Game.progress.bambuStep++;
      playSfx("sfx_catch");
      if (Game.progress.bambuStep >= seq.length) {
        Game.progress.bambuSolved = true;
        setFlags("puzzle_bambu");
        Game.objective = "Masuk ke saluran bawah tanah. Amati alat dan ambil Buku Ukur.";
        showToast("Getaran berhenti. Pintu batu terbuka.");
        addLore("lore_tunnel");
      } else {
        showToast(`Getaran menerus... (${Game.progress.bambuStep}/${seq.length})`);
      }
    } else {
      Game.progress.bambuStep = 0;
      playSfx("sfx_hit");
      showToast("Getaran memburuk. Mulai dari urutan yang tepat.");
    }
    saveGame();
  }

  function handleMinClicks(hotspot) {
    if (Game.progress.crateFreed) {
      showToast("Kardusnya sudah lepas. Perahu Qiao siap.");
      return;
    }
    Game.progress.crateClicks++;
    playSfx("sfx_catch");
    if (Game.progress.crateClicks >= (hotspot.minclicks || 3)) {
      Game.progress.crateFreed = true;
      setFlags("perahu_bebai");
      Game.objective = "Naik perahu ke hutan bambu. Selesaikan teka-teki getaran.";
      giveItems("kardus");
      addLore("lore_boat");
      showToast("Kardus lepas. Perahu Qiao siap berlayar.");
    } else {
      showToast(`Kardus perlahan lepas. (${Game.progress.crateClicks}/${hotspot.minclicks || 3})`);
    }
    saveGame();
  }

  /* ---------- input ---------- */

  function canvasPoint(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * (canvas.width / rect.width),
      y: (event.clientY - rect.top) * (canvas.height / rect.height)
    };
  }

  function onCanvasClick(event) {
    if (!Game.scene || Game.ending) return;
    if ($("ending") && !$("ending").classList.contains("hidden")) return;
    if (!$("hud").classList.contains("hidden") && Game.dialogue) return;
    const p = canvasPoint(event);
    const h = findHotspotAt(p.x, p.y);
    if (h) {
      if (Game.selectedItem) useItemOnHotspot(Game.selectedItem, h);
      else interact(h);
    } else {
      Game.player.target = { x: clamp(p.x, 40, W - 40), y: clamp(p.y, 470, H - 58) };
    }
    closePanels();
  }

  function onDialogueClick(event) {
    if (event.target.closest && event.target.closest("#d-choices button")) return;
    advanceDialogue();
  }

  function bindInput() {
    canvas.addEventListener("click", onCanvasClick);
    canvas.addEventListener("mousemove", (event) => {
      if (!Game.scene || Game.dialogue || Game.ending) return;
      const p = canvasPoint(event);
      const h = findHotspotAt(p.x, p.y);
      Game.hover = h ? { id: h.id } : null;
      canvas.style.cursor = h ? "pointer" : "default";
    });
    canvas.addEventListener("mouseleave", () => { Game.hover = null; });
    $("dialogue").addEventListener("click", onDialogueClick);

    window.addEventListener("keydown", (event) => {
      const key = event.key.toLowerCase();
      if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(key)) event.preventDefault();

      if (key === "escape") {
        closeDialogue();
        closePanels();
        return;
      }
      if (key === "i") { togglePanel("inventory"); return; }
      if (key === "j") { togglePanel("journal"); return; }
      if (key === "m") { toggleMute(); return; }
      if (key === "s") { saveGame(); showToast("Simpan berhasil."); return; }
      if (key === "e") { interactNearest(); return; }
      if (Game.dialogue) {
        if (key === "enter" || key === " ") advanceDialogue();
        return;
      }
      if (key === "arrowup" || key === "w") { Game.keys.up = true; Game.player.dir = "up"; }
      if (key === "arrowdown" || key === "s") { Game.keys.down = true; Game.player.dir = "down"; }
      if (key === "arrowleft" || key === "a") { Game.keys.left = true; Game.player.dir = "left"; }
      if (key === "arrowright" || key === "d") { Game.keys.right = true; Game.player.dir = "right"; }
    });

    window.addEventListener("keyup", (event) => {
      const key = event.key.toLowerCase();
      if (key === "arrowup" || key === "w") Game.keys.up = false;
      if (key === "arrowdown" || key === "s") Game.keys.down = false;
      if (key === "arrowleft" || key === "a") Game.keys.left = false;
      if (key === "arrowright" || key === "d") Game.keys.right = false;
    });

    // UI
    $("btn-new").addEventListener("click", startNewGame);
    $("btn-continue").addEventListener("click", continueGame);
    $("btn-credits").addEventListener("click", showCredits);
    $("btn-credits-close").addEventListener("click", hideCredits);
    $("d-skip").addEventListener("click", closeDialogue);
    $("btn-again").addEventListener("click", startNewGame);
    $("btn-ending-title").addEventListener("click", () => {
      $("ending").classList.add("hidden");
      Game.ending = null;
      Game.paused = false;
      showTitle();
    });
    document.querySelectorAll("[data-ui]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const ui = btn.dataset.ui;
        if (ui === "inventory") togglePanel("inventory");
        else if (ui === "journal") togglePanel("journal");
        else if (ui === "sound") toggleMute();
        else if (ui === "save") { saveGame(); showToast("Simpan berhasil."); }
      });
    });
    document.querySelectorAll("[data-close]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const name = btn.dataset.close;
        if (name) $(name).classList.add("hidden");
      });
    });
    window.addEventListener("blur", () => {
      Game.keys.up = Game.keys.down = Game.keys.left = Game.keys.right = false;
    });
  }

  /* ---------- panels ---------- */

  function togglePanel(name) {
    const panel = $(name);
    if (!panel) return;
    const isOpen = !panel.classList.contains("hidden");
    closePanels();
    if (!isOpen) {
      panel.classList.remove("hidden");
      if (name === "inventory") renderInventory();
      if (name === "journal") renderJournal();
    }
  }

  function closePanels() {
    ["inventory", "journal"].forEach((name) => {
      const panel = $(name);
      if (panel) panel.classList.add("hidden");
    });
  }

  function renderInventory() {
    const box = $("inv-list");
    box.innerHTML = "";
    if (!Game.inventory.length) {
      const p = document.createElement("p");
      p.className = "inv-empty";
      p.textContent = "Ransel kosong. Petunjuk, surat, dan barang nanti akan muncul di sini.";
      box.appendChild(p);
      return;
    }
    Game.inventory.forEach((id) => {
      const item = ITEMS[id];
      if (!item) return;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "inv-item" + (Game.selectedItem === id ? " selected" : "");
      const icon = document.createElement("span");
      icon.className = "inv-icon";
      icon.textContent = item.icon;
      const body = document.createElement("span");
      const name = document.createElement("span");
      name.className = "inv-name";
      name.textContent = item.name;
      const desc = document.createElement("span");
      desc.className = "inv-desc";
      desc.textContent = item.desc;
      body.append(name, document.createElement("br"), desc);
      btn.append(icon, body);
      btn.addEventListener("click", () => {
        Game.selectedItem = Game.selectedItem === id ? null : id;
        renderInventory();
      });
      box.appendChild(btn);
    });
  }

  function renderJournal() {
    $("journal-objective").textContent = Game.objective || "—";
    const list = $("journal-lore");
    list.innerHTML = "";
    if (!Game.lore.length) {
      const p = document.createElement("p");
      p.className = "lore-empty";
      p.textContent = "Belum ada lore. Bicaralah dengan penduduk, baca papan, dan telusuri sumur.";
      list.appendChild(p);
      return;
    }
    Game.lore.forEach((id) => {
      const entry = LORE[id];
      if (!entry) return;
      const item = document.createElement("div");
      item.className = "lore-item";
      const strong = document.createElement("strong");
      strong.textContent = entry.title;
      const p = document.createElement("p");
      p.textContent = entry.text;
      item.append(strong, p);
      list.appendChild(item);
    });
  }

  /* ---------- audio ---------- */

  function setMusic(kind) {
    if (Game.musicKind === kind) return;
    Game.musicKind = kind;
    const target = kind === "battle" ? audio.battle : audio.field;
    const other = kind === "battle" ? audio.field : audio.battle;
    try {
      if (Game.muted) { target.pause(); other.pause(); return; }
      const p = target.play();
      if (p && p.catch) p.catch(() => {});
    } catch (err) { /* autoplay may block until a click */ }
    const start = performance.now();
    const fromOther = other.volume;
    const step = (now) => {
      const t = clamp((now - start) / 1300, 0, 1);
      target.volume = 0.3 * t;
      other.volume = fromOther * (1 - t);
      if (t < 1) requestAnimationFrame(step);
      else { target.volume = 0.3; other.volume = 0; }
    };
    requestAnimationFrame(step);
  }

  function toggleMute() {
    Game.muted = !Game.muted;
    if (Game.muted) {
      audio.field.pause();
      audio.battle.pause();
    } else {
      setMusic(Game.musicKind || "field");
    }
    updateHUD();
  }

  function playSfx(name) {
    if (Game.muted) return;
    try {
      const a = new Audio(`assets/audio/${name}.ogg`);
      a.volume = 0.42;
      const p = a.play();
      if (p && p.catch) p.catch(() => {});
    } catch (err) { /* ignore */ }
  }

  /* ---------- title / credits ---------- */

  function showTitle() {
    Game.gameStarted = false;
    Game.paused = false;
    closeDialogue();
    closePanels();
    $("title-screen").classList.add("active");
    $("credits-screen").classList.add("hidden");
    $("credits-screen").classList.remove("active");
    $("hud").classList.add("hidden");
    $("ending").classList.add("hidden");
    setContinueEnabled(!!readSave());
  }

  function hideTitle() {
    $("title-screen").classList.remove("active");
    $("hud").classList.remove("hidden");
  }

  function showCredits() {
    $("title-screen").classList.remove("active");
    $("credits-screen").classList.remove("hidden");
    $("credits-screen").classList.add("active");
  }

  function hideCredits() {
    $("credits-screen").classList.add("hidden");
    $("credits-screen").classList.remove("active");
    $("title-screen").classList.add("active");
  }

  /* ---------- rendering ---------- */

  function getBackground(path) {
    if (!bgCache.has(path)) {
      const img = new Image();
      img.src = path;
      bgCache.set(path, img);
    }
    return bgCache.get(path);
  }

  function getSprite(name) {
    if (!spriteCache.has(name)) {
      const img = new Image();
      // Prefer the painted figure; fall back to the old sprite sheet frame.
      img.onerror = () => {
        if (!img.src.endsWith("/" + name + "_0.png")) img.src = `assets/sprites/chars/${name}_0.png`;
      };
      img.src = `assets/sprites/chars/${name}.png`;
      spriteCache.set(name, img);
    }
    return spriteCache.get(name);
  }

  function drawBackground(scene) {
    const img = getBackground(scene.bg);
    if (img.complete && img.naturalWidth) {
      const scale = Math.max(W / img.width, H / img.height);
      const dw = img.width * scale;
      const dh = img.height * scale;
      ctx.drawImage(img, (W - dw) / 2, (H - dh) / 2, dw, dh);
    } else {
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, "#101a22");
      g.addColorStop(1, "#05080b");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
    }
    if (scene.tint) {
      ctx.fillStyle = scene.tint;
      ctx.fillRect(0, 0, W, H);
    }
    const bottom = ctx.createLinearGradient(0, H * 0.62, 0, H);
    bottom.addColorStop(0, "rgba(0,0,0,0)");
    bottom.addColorStop(1, "rgba(0,0,0,0.34)");
    ctx.fillStyle = bottom;
    ctx.fillRect(0, 0, W, H);
  }

  function rr(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function rect(x, y, w, h, fill, stroke, lineWidth) {
    ctx.save();
    if (fill) { ctx.fillStyle = fill; ctx.fillRect(x, y, w, h); }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = lineWidth === undefined ? 2 : lineWidth;
      ctx.strokeRect(x, y, w, h);
    }
    ctx.restore();
  }

  function poly(pts, fill, stroke, lineWidth) {
    ctx.save();
    ctx.beginPath();
    pts.forEach((p, i) => { if (i === 0) ctx.moveTo(p[0], p[1]); else ctx.lineTo(p[0], p[1]); });
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = lineWidth === undefined ? 2 : lineWidth;
      ctx.stroke();
    }
    ctx.restore();
  }

  function line(x1, y1, x2, y2, stroke, width) {
    ctx.save();
    ctx.strokeStyle = stroke;
    ctx.lineWidth = width === undefined ? 2 : width;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.restore();
  }

  function circle(x, y, r, fill, stroke) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 2; ctx.stroke(); }
    ctx.restore();
  }

  function shadow(x, y, rx, ry) {
    ctx.save();
    ctx.fillStyle = "rgba(0,0,0,0.34)";
    ctx.beginPath();
    ctx.ellipse(x, y, rx || 34, ry || 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function softGlow(x, y, r, rgb, alpha) {
    if (alpha <= 0.002 || r <= 0) return;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(${rgb}, ${alpha})`);
    g.addColorStop(0.42, `rgba(${rgb}, ${alpha * 0.40})`);
    g.addColorStop(1, `rgba(${rgb}, 0)`);
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
    ctx.restore();
  }

  /* Painted plates already carry the props, so the playfield only gets
     living light: lantern bloom, drifting mist, and charges for the
     magical machinery. */
  function drawAmbient(id, t) {
    const flicker = 0.9 + 0.06 * Math.sin(t * 6.1) + 0.04 * Math.sin(t * 11.3);

    if (id === "sumur") {
      softGlow(112, 232, 135, "255, 158, 74", 0.40 * flicker);
      softGlow(728, 330, 120, "255, 178, 96", 0.32 * flicker);
      softGlow(430 + Math.sin(t * 0.15) * 70, 470, 320, "150, 190, 205", 0.045);
    }

    if (id === "rumah") {
      softGlow(298, 480, 165, "255, 172, 92", 0.38 * flicker);
      softGlow(702, 322, 130, "255, 168, 84", 0.26 * flicker);
    }

    if (id === "teahouse") {
      softGlow(128, 228, 155, "255, 146, 62", 0.42 * flicker);
      softGlow(376, 238, 140, "255, 138, 56", 0.36 * flicker);
      softGlow(862, 320, 200, "130, 180, 200", 0.10);
    }

    if (id === "bamboo") {
      const sun = ctx.createLinearGradient(420, 0, 560, 420);
      sun.addColorStop(0, "rgba(226, 240, 214, 0.16)");
      sun.addColorStop(1, "rgba(226, 240, 214, 0)");
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.fillStyle = sun;
      ctx.fillRect(300, 0, 420, 460);
      ctx.restore();
      if (Game.progress.bambuSolved) {
        const pulse = 0.55 + 0.45 * Math.sin(t * 2.2);
        softGlow(872, 355, 120 + pulse * 16, "130, 226, 240", 0.20 + pulse * 0.12);
      }
    }

    if (id === "terowongan") {
      const pulse = 0.5 + 0.5 * Math.sin(t * 1.7);
      softGlow(408, 330, 150 + pulse * 20, "110, 224, 240", 0.26 + pulse * 0.16);
      softGlow(300, 470, 220, "80, 170, 200", 0.07);
      softGlow(790, 400, 110, "255, 178, 96", 0.20 * flicker);
      // thin mist crawling over the water
      const drift = Math.sin(t * 0.3) * 50;
      softGlow(480 + drift, 545, 280, "170, 200, 215", 0.05);
    }

    if (id === "court") {
      softGlow(640, 372, 150, "255, 176, 100", 0.26 * flicker);
      const beam = ctx.createLinearGradient(880, 250, 520, 600);
      beam.addColorStop(0, "rgba(210, 226, 236, 0.13)");
      beam.addColorStop(1, "rgba(210, 226, 236, 0)");
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.fillStyle = beam;
      ctx.fillRect(500, 240, 400, 380);
      ctx.restore();
    }
  }

  function drawCharacterSprite(img, x, y, frame, bob) {
    if (img && img.complete && img.naturalWidth) {
      const height = 142;
      const width = height * (img.width / img.height);
      const walking = frame > 0;
      const lift = walking ? (frame % 2 === 1 ? 3 : 0) : 0;
      const sway = walking ? (frame === 1 ? 1.4 : frame === 3 ? -1.4 : 0) : 0;
      ctx.drawImage(img, x - width / 2 + sway, y - height + (bob || 0) - lift, width, height);
    } else {
      // simple fallback so a missing sprite never leaves a blank hole
      ctx.save();
      ctx.fillStyle = "#2b3440";
      ctx.fillRect(x - 30, y - 100, 60, 100);
      ctx.beginPath();
      ctx.arc(x, y - 110, 28, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawNPCs() {
    Game.scene.npcs.forEach((npc, i) => {
      const char = CHARACTERS[npc.char];
      if (!char) return;
      const img = getSprite(char.sprite);
      const bob = Math.sin(Game.time * 2 + i * 1.7) * 1.5;
      shadow(npc.x, npc.y, 36, 10);
      drawCharacterSprite(img, npc.x, npc.y, 0, bob);
    });
  }

  function drawPlayer() {
    const char = CHARACTERS.he_xiran;
    const img = getSprite(char.sprite);
    shadow(Game.player.x, Game.player.y, 38, 11);
    drawCharacterSprite(img, Game.player.x, Game.player.y, Game.player.frame, 0);
  }

  function drawLabel(h) {
    const text = h.label;
    if (!text) return;
    ctx.save();
    ctx.font = "600 15px Georgia, 'Times New Roman', serif";
    const w = ctx.measureText(text).width + 24;
    const x = clamp(h.x + h.w / 2 - w / 2, 8, W - w - 8);
    const y = clamp(h.y - 36, 8, H - 44);
    rr(x, y, w, 28, 4);
    ctx.fillStyle = "rgba(6, 10, 15, 0.88)";
    ctx.fill();
    ctx.strokeStyle = "rgba(232, 200, 138, 0.72)";
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = "#f8efdc";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, x + w / 2, y + 15);
    ctx.restore();
  }

  function drawHotspotMarkers(t) {
    if (!Game.scene || Game.dialogue || Game.ending) return;
    const list = hotspotList();
    const hoveredId = Game.hover ? Game.hover.id : null;

    list.forEach((h) => {
      const cx = h.x + h.w / 2;
      const cy = h.y + h.h / 2;
      const isExit = !!(h.action && h.action.scene);
      const isHovered = hoveredId === h.id;
      const near = Math.hypot(cx - Game.player.x, cy - Game.player.y) < 240;

      if (isExit) {
        const pulse = 0.5 + 0.5 * Math.sin(t * 2.4 + h.x * 0.05);
        const my = Math.min(h.y + h.h - 26, H - 46);
        ctx.save();
        ctx.globalAlpha = isHovered ? 1 : 0.5 + pulse * 0.3;
        ctx.strokeStyle = "rgba(240, 208, 148, 1)";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(cx, my, 10 + pulse * 2, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = "rgba(240, 208, 148, 0.9)";
        ctx.beginPath();
        ctx.arc(cx, my, 2.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else if (near || isHovered) {
        const alpha = isHovered ? 0.55 : 0.14 + 0.05 * Math.sin(t * 2.6 + h.y * 0.03);
        ctx.save();
        ctx.strokeStyle = `rgba(234, 204, 142, ${alpha})`;
        ctx.lineWidth = isHovered ? 1.6 : 1;
        ctx.setLineDash([7, 7]);
        rr(h.x + 5, h.y + 5, h.w - 10, h.h - 10, 12);
        ctx.stroke();
        ctx.restore();
      }
    });

    if (hoveredId) {
      const h = list.find((x) => x.id === hoveredId);
      if (h) drawLabel(h);
    }
  }

  function drawRain(time) {
    if (!Game.scene || !Game.scene.rain) return;
    ctx.save();
    ctx.strokeStyle = "rgba(190, 220, 245, 0.20)";
    ctx.lineWidth = 1;
    for (let i = 0; i < 90; i++) {
      const x = ((i * 73.3) + time * 24) % (W + 80) - 40;
      const y = ((i * 137.7) + time * 90) % (H + 80) - 40;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - 5, y + 14);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawVignette() {
    const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.30, W / 2, H / 2, H * 0.86);
    g.addColorStop(0, "rgba(0,0,0,0)");
    g.addColorStop(1, "rgba(0,0,0,0.55)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  }

  function draw(time) {
    ctx.clearRect(0, 0, W, H);
    if (!Game.scene) {
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, "#0b1118");
      g.addColorStop(1, "#020406");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
      return;
    }
    drawBackground(Game.scene);
    drawAmbient(Game.sceneId, time / 1000);
    drawNPCs();
    drawPlayer();
    drawRain(time);
    drawVignette();
    drawHotspotMarkers(time / 1000);
  }

  /* ---------- loop ---------- */

  function update(dt) {
    Game.time += dt / 1000;
    if (!Game.gameStarted || Game.paused || Game.dialogue) return;

    const speed = 2.35 * (dt / 16.666);
    let dx = 0;
    let dy = 0;
    if (Game.keys.left) dx -= 1;
    if (Game.keys.right) dx += 1;
    if (Game.keys.up) dy -= 1;
    if (Game.keys.down) dy += 1;

    if (dx || dy) {
      const len = Math.hypot(dx, dy) || 1;
      Game.player.x += (dx / len) * speed;
      Game.player.y += (dy / len) * speed;
      Game.player.dir = dy < 0 ? "up" : dy > 0 ? "down" : dx < 0 ? "left" : "right";
      Game.player.moving = true;
      Game.player.target = null;
    } else if (Game.player.target) {
      const tx = Game.player.target.x;
      const ty = Game.player.target.y;
      const d = Math.hypot(tx - Game.player.x, ty - Game.player.y);
      if (d < 5) {
        Game.player.target = null;
        Game.player.moving = false;
      } else {
        Game.player.x += ((tx - Game.player.x) / d) * speed;
        Game.player.y += ((ty - Game.player.y) / d) * speed;
        Game.player.dir = ty < Game.player.y ? "up" : ty > Game.player.y ? "down" : tx < Game.player.x ? "left" : "right";
        Game.player.moving = true;
      }
    } else {
      Game.player.moving = false;
    }

    Game.player.x = clamp(Game.player.x, 34, W - 34);
    Game.player.y = clamp(Game.player.y, 470, H - 58);
    Game.player.frame = Game.player.moving ? 1 + Math.floor(Game.time * 6) % 3 : 0;
  }

  let lastTs = 0;
  function loop(ts) {
    if (!lastTs) lastTs = ts;
    const dt = Math.min(100, ts - lastTs);
    lastTs = ts;
    update(dt);
    draw(ts);
    requestAnimationFrame(loop);
  }

  /* ---------- boot ---------- */

  function init() {
    // preload every background used by the game
    Object.values(SCENES).forEach((scene) => getBackground(scene.bg));
    bindInput();
    setContinueEnabled(!!readSave());
    setMusic("field");
    showTitle();
    requestAnimationFrame((ts) => {
      lastTs = ts;
      requestAnimationFrame(loop);
    });
  }

  // Stable test/debug handle (read-only state + a few controls).
  window.__game = {
    get state() {
      return {
        scene: Game.sceneId,
        player: { x: Game.player.x, y: Game.player.y },
        inventory: Game.inventory.slice(),
        flags: { ...Game.flags },
        lore: Game.lore.slice(),
        objective: Game.objective,
        progress: { ...Game.progress },
        dialogue: Game.dialogue
          ? {
              nodeId: Game.dialogue.nodeId,
              text: Game.dialogue.text,
              choices: Game.dialogue.choices.map((c) => c.text)
            }
          : null,
        gameStarted: Game.gameStarted,
        ending: Game.ending
      };
    },
    start: startNewGame,
    continue: continueGame,
    startDialogue: (id) => startDialogue(id),
    choose: (i) => chooseChoice(i),
    clickHotspot: (id) => {
      const h = Game.scene.hotspots.find((x) => x.id === id);
      if (h) interact(h);
      else showToast("Hotspot tidak ditemukan: " + id);
    },
    interactNearest,
    goScene: (id, x, y, opening) => goScene(id, x, y, opening),
    key: (k) => {
      window.dispatchEvent(new KeyboardEvent("keydown", { key: k, cancelable: true }));
      window.dispatchEvent(new KeyboardEvent("keyup", { key: k, cancelable: true }));
    },
    solvePuzzle: () => {
      if (!Game.scene || Game.sceneId !== "bamboo") return false;
      [1, 0, 2].forEach((idx) => {
        const h = Game.scene.hotspots.find((x) => x.puzzle && x.index === idx);
        if (h) handlePuzzle(h);
      });
      return Game.progress.bambuSolved;
    },
    freeCrate: () => {
      const h = Game.scene.hotspots.find((x) => x.id === "kardus");
      if (h) handleMinClicks(h);
      return Game.progress.crateFreed;
    },
    hasItem,
    hasFlag,
    getScene: (id) => SCENES[id] || null,
    getNode: (id) => resolveNode(id)
  };

  init();
})();