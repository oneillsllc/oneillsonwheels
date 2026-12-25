/* OT² 6.1 — Manual Save & Load slots (localStorage "onyx-saves-v1", 4 manual slots).
 * Pure storage helpers shared by the game UI; no DOM access here. Emerald & antique gold only. */
(function (root) {
  "use strict";
  const KEY = "onyx-saves-v1";
  const SLOTS = [1, 2, 3, 4];
  const MODES = ["bayou", "story", "mission", "pass", "skirmish", "endless", "daily", "custom"];
  const ls = (store) => store || (typeof localStorage !== "undefined" ? localStorage : null);

  function readStore(store) {
    const s = ls(store);
    let raw = null;
    try { raw = s ? s.getItem(KEY) : null; } catch (e) { return { v: 1, slots: {}, corrupt: true }; }
    if (!raw) return { v: 1, slots: {} };
    try {
      const o = JSON.parse(raw);
      if (!o || typeof o !== "object" || !o.slots || typeof o.slots !== "object") return { v: 1, slots: {}, corrupt: true };
      return { v: 1, slots: o.slots };
    } catch (e) { return { v: 1, slots: {}, corrupt: true }; }
  }
  function validSlot(e, n) {
    return !!(e && typeof e === "object" && e.data && typeof e.data === "object" && e.data.v === 1 && Array.isArray(e.data.units) && e.data.P && typeof e.data.P === "object" && (n == null || +e.slot === +n || e.slot == null));
  }
  function writeStore(obj, store) {
    const s = ls(store);
    if (!s) return { ok: false, error: "nostore" };
    try { s.setItem(KEY, JSON.stringify(obj)); return { ok: true }; }
    catch (e) {
      const quota = !!e && (e.name === "QuotaExceededError" || e.name === "NS_ERROR_DOM_QUOTA_REACHED" || e.code === 22 || e.code === 1014);
      return { ok: false, error: quota ? "quota" : "write", message: String((e && e.message) || e) };
    }
  }
  // list(): array of 4 entries { slot, empty, bad, savedAt, mode, label, turn, rv }
  function list(store) {
    const st = readStore(store);
    return SLOTS.map((n) => {
      const e = st.slots[String(n)];
      if (e == null) return { slot: n, empty: true };
      if (!validSlot(e, n)) return { slot: n, empty: false, bad: true };
      return { slot: n, empty: false, bad: false, savedAt: +e.savedAt || 0, mode: MODES.includes(e.mode) ? e.mode : "skirmish", label: String(e.label || "Saved game"), turn: +e.turn || 1, rv: e.rv };
    });
  }
  function count(store) { return list(store).filter((x) => !x.empty && !x.bad).length; }
  // meta: { mode, label, turn, rv }; data: serialized snapshot object
  function put(n, meta, data, store) {
    n = +n;
    if (!SLOTS.includes(n)) return { ok: false, error: "slot" };
    if (!data || typeof data !== "object" || data.v !== 1 || !Array.isArray(data.units)) return { ok: false, error: "data" };
    const st = readStore(store);
    const had = st.slots[String(n)] != null;
    const slots = Object.assign({}, st.slots);
    slots[String(n)] = { slot: n, savedAt: Date.now(), mode: MODES.includes(meta && meta.mode) ? meta.mode : "skirmish", label: String((meta && meta.label) || "Saved game"), turn: +(meta && meta.turn) || 1, rv: meta ? meta.rv : undefined, data };
    const w = writeStore({ v: 1, slots }, store);
    return w.ok ? { ok: true, slot: n, overwrote: had } : w;
  }
  // get(): { ok, data } or { ok:false, error: "empty" | "corrupt" }
  function get(n, store) {
    n = +n;
    if (!SLOTS.includes(n)) return { ok: false, error: "slot" };
    const st = readStore(store);
    const e = st.slots[String(n)];
    if (e == null) return { ok: false, error: st.corrupt ? "corrupt" : "empty" };
    if (!validSlot(e, n)) return { ok: false, error: "corrupt" };
    try { return { ok: true, data: JSON.parse(JSON.stringify(e.data)), meta: e }; }
    catch (err) { return { ok: false, error: "corrupt" }; }
  }
  function clear(n, store) {
    n = +n;
    if (!SLOTS.includes(n)) return { ok: false, error: "slot" };
    const st = readStore(store);
    const slots = Object.assign({}, st.slots);
    delete slots[String(n)];
    return writeStore({ v: 1, slots }, store);
  }
  root.OnyxSlots = { KEY, SLOTS, MODES, readStore, list, count, put, get, clear, validSlot };
})(typeof window !== "undefined" ? window : globalThis);
