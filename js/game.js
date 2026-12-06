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
      Game.player.target = { x: clamp(p.x, 40, W - 40), y: clamp(p.y, 470, H - 40) };
    }
    closePanels();
  }

  function onDialogueClick(event) {
    if (event.target.closest && event.target.closest("#d-choices button")) return;
    advanceDialogue();
  }

  function bindInput() {
    canvas.addEventListener("click", onCanvasClick);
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

  function getSprite(name, frame) {
    const key = name + "_" + frame;
    if (!spriteCache.has(key)) {
      const img = new Image();
      img.src = `assets/sprites/chars/${key}.png`;
      spriteCache.set(key, img);
    }
    return spriteCache.get(key);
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
    const bottom = ctx.createLinearGradient(0, H * 0.55, 0, H);
    bottom.addColorStop(0, "rgba(0,0,0,0)");
    bottom.addColorStop(1, "rgba(0,0,0,0.55)");
    ctx.fillStyle = bottom;
    ctx.fillRect(0, 0, W, H);
  }

  function drawGround() {
    ctx.fillStyle = "rgba(6, 10, 14, 0.34)";
    ctx.fillRect(0, 520, W, H - 520);
    ctx.strokeStyle = "rgba(216, 180, 106, 0.14)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, 520);
    ctx.lineTo(W, 520);
    ctx.stroke();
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

  function drawProps(id) {
    if (id === "sumur") {
      // well
      shadow(260, 565, 120, 20);
      rect(212, 470, 96, 92, "#1b1712", "#d8b46a", 2);
      circle(260, 482, 72, "#241c15", "#d8b46a");
      circle(260, 484, 55, "#10242d", "#7fb3d5");
      rect(216, 398, 14, 82, "#5b3a24", "#d8b46a");
      rect(300, 398, 14, 82, "#5b3a24", "#d8b46a");
      rect(208, 392, 116, 16, "#6b452c", "#d8b46a");
      poly([[190, 396], [330, 396], [260, 348]], "#5b3a24", "#d8b46a");
      poly([[200, 394], [320, 394], [260, 356]], "#7b5232", null);
      // bucket
      poly([[250, 452], [270, 452], [266, 470], [254, 470]], "#8a5a32", "#d8b46a");
      // notice board
      rect(718, 520, 14, 84, "#4a2f1d", "#d8b46a");
      rect(842, 520, 14, 84, "#4a2f1d", "#d8b46a");
      rect(696, 448, 196, 112, "#6b4a2e", "#d8b46a");
      rect(712, 464, 164, 84, "#f2e8d5", "#b9a77f");
      line(724, 482, 852, 482, "#8a7b61", 2);
      line(724, 500, 830, 500, "#8a7b61", 2);
      line(724, 518, 800, 518, "#8a7b61", 2);
      circle(726, 470, 6, "#b64b3a", null);
      // fence
      line(420, 548, 470, 500, "#6b4a2e", 5);
      line(520, 548, 470, 500, "#6b4a2e", 5);
      line(420, 548, 520, 548, "#6b4a2e", 5);
      // stones
      circle(560, 560, 16, "#2b3036", "#d8b46a");
      circle(610, 570, 22, "#252a30", "#d8b46a");
    }

    if (id === "rumah") {
      // house wall
      rect(610, 282, 350, 358, "rgba(58, 38, 24, 0.96)", "#d8b46a");
      poly([[590, 288], [980, 288], [900, 220], [690, 220]], "#4a2f1d", "#d8b46a");
      poly([[610, 286], [960, 286], [890, 235], [700, 235]], "#6b452c", null);
      // windows
      rect(670, 340, 120, 112, "#1a242c", "#d8b46a");
      rect(682, 352, 96, 88, "#f2c46a");
      rect(842, 340, 100, 112, "#1a242c", "#d8b46a");
      rect(854, 352, 76, 88, "#d99a4a");
      line(730, 340, 730, 452, "#d8b46a", 3);
      line(670, 396, 790, 396, "#d8b46a", 3);
      line(892, 340, 892, 452, "#d8b46a", 3);
      line(842, 396, 942, 396, "#d8b46a", 3);
      // door
      rect(770, 455, 92, 150, "#3a2418", "#d8b46a");
      circle(846, 532, 5, "#d8b46a", null);
      // shelves
      rect(710, 300, 200, 190, "#3a2418", "#d8b46a");
      for (let i = 0; i < 3; i++) {
        const y = 318 + i * 54;
        line(722, y, 888, y, "#d8b46a", 2);
        for (let j = 0; j < 4; j++) {
          rect(728 + j * 36, y - 26, 26, 26, i % 2 ? "#3d5a4a" : "#5a3d4a", "#d8b46a");
        }
      }
      // desk
      rect(380, 500, 280, 30, "#5b3a24", "#d8b46a");
      rect(400, 530, 18, 55, "#4a2f1d", "#d8b46a");
      rect(622, 530, 18, 55, "#4a2f1d", "#d8b46a");
      rect(404, 492, 86, 20, "#f2e8d5", "#b9a77f");
      rect(506, 492, 60, 20, "#d9c7a8", "#b9a77f");
      // photo
      rect(170, 470, 150, 112, "#2a1d14", "#d8b46a");
      rect(182, 482, 126, 88, "#d9c7a8", null);
      circle(245, 512, 13, "#9bd16b", null);
      line(210, 552, 245, 522, "#9bd16b", 4);
      line(280, 552, 245, 522, "#9bd16b", 4);
    }

    if (id === "teahouse") {
      // teahouse facade
      rect(0, 300, 350, 340, "rgba(64, 42, 26, 0.96)", "#d8b46a");
      poly([[-20, 304], [370, 304], [300, 236], [20, 236]], "#4a2f1d", "#d8b46a");
      poly([[0, 302], [350, 302], [300, 252], [50, 252]], "#6b452c", null);
      // counter
      rect(300, 520, 240, 42, "#5b3a24", "#d8b46a");
      rect(318, 562, 18, 55, "#4a2f1d", "#d8b46a");
      rect(502, 562, 18, 55, "#4a2f1d", "#d8b46a");
      circle(360, 500, 9, "#f2e8d5", "#b9a77f");
      circle(400, 500, 9, "#f2e8d5", "#b9a77f");
      circle(440, 500, 9, "#f2e8d5", "#b9a77f");
      // lantern
      circle(210, 344, 18, "#f0c46a", "#d8b46a");
      line(210, 326, 210, 312, "#d8b46a", 3);
      // boat
      poly([[700, 538], [920, 538], [884, 606], [736, 606]], "#3b2418", "#d8b46a");
      poly([[710, 544], [910, 544], [878, 586], [742, 586]], "#5b3a24", null);
      line(810, 544, 810, 430, "#d8b46a", 4);
      poly([[810, 432], [890, 478], [810, 478]], "#6b452c", "#d8b46a");
      // crates
      rect(742, 500, 120, 74, "#6b452c", "#d8b46a");
      line(742, 500, 862, 574, "#d8b46a", 3);
      line(862, 500, 742, 574, "#d8b46a", 3);
      rect(760, 470, 86, 44, "#7b5232", "#d8b46a");
      line(760, 492, 846, 492, "#d8b46a", 2);
      // dock planks
      for (let i = 0; i < 6; i++) line(620 + i * 36, 610, 620 + i * 36 + 80, 610, "#d8b46a", 3);
    }

    if (id === "bamboo") {
      // distant stalks
      const distant = [70, 150, 250, 330, 430, 520, 640, 760, 880, 930];
      distant.forEach((x, i) => {
        const w = 16 + (i % 3) * 5;
        rect(x - w / 2, 0, w, 520, "#244a2c", "#172e1e");
        for (let yy = 30; yy < 510; yy += 46) {
          line(x - w / 2, yy, x + w / 2, yy, "#3d6b3e", 2);
        }
        poly([[x - 24, 74], [x + 24, 74], [x, 42]], "#356033", null);
      });
      // main clusters
      const clusters = [
        { x: 250, y: 520, h: 240 },
        { x: 470, y: 525, h: 270 },
        { x: 690, y: 520, h: 250 }
      ];
      clusters.forEach((c, i) => {
        for (let j = -1; j <= 1; j++) {
          const x = c.x + j * 34;
          rect(x - 12, c.y - c.h, 24, c.h, i === 1 ? "#3f6f3a" : "#356033", "#1d3a24");
          for (let yy = c.y - c.h + 24; yy < c.y; yy += 44) {
            line(x - 12, yy, x + 12, yy, "#5d8a4e", 2);
          }
          poly([[x - 30, c.y - c.h + 30 + (j + 1) * 20], [x + 30, c.y - c.h + 20 + (j + 1) * 20], [x, c.y - c.h + 10]], "#4c7a45", null);
        }
        shadow(c.x, c.y + 10, 100, 18);
      });
      // tunnel entrance
      const open = Game.progress.bambuSolved;
      poly([[760, 525], [760, 450], [820, 392], [880, 450], [880, 525]], open ? "rgba(20, 35, 28, 0.96)" : "rgba(8, 12, 10, 0.97)", "#d8b46a");
      if (open) {
        poly([[774, 520], [774, 458], [820, 414], [866, 458], [866, 520]], "rgba(120, 220, 255, 0.18)", null);
        circle(820, 505, 28, "rgba(140, 230, 255, 0.10)", null);
      } else {
        poly([[774, 520], [774, 458], [820, 414], [866, 458], [866, 520]], "rgba(5, 8, 6, 0.98)", null);
      }
      line(760, 486, 880, 486, "rgba(216, 180, 106, 0.18)", 2);
      line(760, 526, 880, 526, "rgba(216, 180, 106, 0.14)", 2);
      line(820, 392, 820, 565, "rgba(216, 180, 106, 0.14)", 2);
      // river band
      ctx.fillStyle = "rgba(35, 70, 90, 0.30)";
      ctx.fillRect(0, 600, W, 40);
      for (let i = 0; i < 8; i++) line(80 + i * 110, 616 + (i % 2) * 8, 150 + i * 110, 616 + (i % 2) * 8, "rgba(160, 210, 230, 0.22)", 2);
    }

    if (id === "terowongan") {
      // stone arches
      rect(0, 0, W, H, "rgba(12, 18, 24, 0.98)", null);
      for (let row = 0; row < 3; row++) {
        for (let col = 0; col < 6; col++) {
          const x = 40 + col * 160 + (row % 2) * 70;
          const y = 40 + row * 150;
          rect(x, y, 140, 120, "#2a333d", "#d8b46a");
          rect(x + 12, y + 12, 116, 96, "rgba(40, 48, 58, 0.8)", null);
        }
      }
      // large arch
      poly([[120, 570], [120, 360], [300, 240], [480, 360], [480, 570]], null, null);
      // device
      shadow(530, 560, 150, 24);
      rect(438, 470, 184, 112, "#2b3340", "#d8b46a");
      rect(456, 492, 148, 64, "#1a2028", "#d8b46a");
      circle(530, 524, 28, "rgba(120, 220, 255, 0.85)", "#e8fbff");
      circle(530, 524, 12, "#f2fbff", null);
      line(450, 500, 380, 470, "#d8b46a", 6);
      line(610, 500, 680, 470, "#d8b46a", 6);
      rect(360, 455, 60, 26, "#2b3340", "#d8b46a");
      rect(690, 455, 60, 26, "#2b3340", "#d8b46a");
      // table and books
      rect(700, 545, 230, 26, "#5b3a24", "#d8b46a");
      rect(720, 520, 18, 30, "#4a2f1d", "#d8b46a");
      rect(890, 520, 18, 30, "#4a2f1d", "#d8b46a");
      rect(716, 500, 34, 22, "#d9c7a8", "#8a7b61");
      rect(756, 504, 30, 18, "#9bd16b", "#4a2f1d");
      rect(792, 498, 36, 24, "#7fb3d5", "#2a1d14");
      // exit arch
      poly([[850, 565], [850, 470], [900, 420], [950, 470], [950, 565]], null, null);
    }

    if (id === "court") {
      // interior wall: keep the scene reading as an office, not a mountain backdrop
      rect(0, 0, W, H, "rgba(16, 21, 27, 0.94)", null);
      // facade
      rect(0, 250, W, 390, "rgba(48, 54, 64, 0.96)", "#d8b46a");
      poly([[0, 250], [960, 250], [860, 180], [100, 180]], "#3a4048", "#d8b46a");
      poly([[40, 250], [920, 250], [840, 200], [120, 200]], "#59616c", null);
      // columns
      [110, 300, 490, 680].forEach((x) => {
        rect(x, 320, 70, 270, "#c9c2b2", "#3a4048");
        rect(x + 10, 330, 50, 250, "#ded7c7", null);
        rect(x - 10, 310, 90, 22, "#8b8578", "#3a4048");
        rect(x - 10, 570, 90, 22, "#8b8578", "#3a4048");
      });
      // desk
      rect(620, 520, 290, 34, "#5b3a24", "#d8b46a");
      rect(650, 554, 20, 55, "#4a2f1d", "#d8b46a");
      rect(870, 554, 20, 55, "#4a2f1d", "#d8b46a");
      rect(640, 505, 140, 22, "#f2e8d5", "#b9a77f");
      rect(790, 505, 90, 22, "#d9c7a8", "#b9a77f");
      circle(860, 516, 7, "#b64b3a", null);
      // cabinet
      rect(160, 470, 220, 150, "#3a2418", "#d8b46a");
      for (let i = 0; i < 3; i++) line(175, 505 + i * 42, 355, 505 + i * 42, "#d8b46a", 2);
      // window
      rect(420, 350, 180, 150, "#1a242c", "#d8b46a");
      rect(435, 365, 150, 120, "#f2c46a");
      line(510, 365, 510, 485, "#d8b46a", 4);
      line(435, 425, 585, 425, "#d8b46a", 4);
      // ground
      ctx.fillStyle = "rgba(10, 12, 16, 0.35)";
      ctx.fillRect(0, 585, W, 55);
    }
  }

  function drawCharacterSprite(img, x, y, frame, bob) {
    if (img && img.complete && img.naturalWidth) {
      ctx.drawImage(img, x - 64, y - 128 + (bob || 0), 128, 128);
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
      const img = getSprite(char.sprite, 0);
      const bob = Math.sin(Game.time * 2 + i * 1.7) * 1.5;
      shadow(npc.x, npc.y, 36, 10);
      drawCharacterSprite(img, npc.x, npc.y, 0, bob);
    });
  }

  function drawPlayer() {
    const char = CHARACTERS.he_xiran;
    const img = getSprite(char.sprite, Game.player.frame);
    shadow(Game.player.x, Game.player.y, 38, 11);
    drawCharacterSprite(img, Game.player.x, Game.player.y, Game.player.frame, 0);
  }

  function drawHints() {
    if (!Game.scene || Game.dialogue || Game.ending) return;
    const h = nearestHotspot();
    if (!h) return;
    const cx = h.x + h.w / 2;
    const cy = h.y + h.h / 2;
    const d = Math.hypot(cx - Game.player.x, cy - Game.player.y);
    if (d > 300) return;
    ctx.save();
    ctx.strokeStyle = `rgba(216, 180, 106, ${0.20 + 0.12 * Math.sin(Game.time * 4)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy - 190, 8 + Math.sin(Game.time * 4) * 2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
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
    drawGround();
    drawProps(Game.sceneId);
    drawNPCs();
    drawPlayer();
    drawHints();
    drawRain(time);
    drawVignette();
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
    Game.player.y = clamp(Game.player.y, 470, H - 34);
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