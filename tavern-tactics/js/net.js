/* O'Neills Onyx — online match API. Talks only to public RPCs. */
(function () {
  const URL = "https://eazkbwgycjeuutkbxsnh.supabase.co";
  const KEY = "sb_publishable_DHfswfiykMEKWG2-zJzCGw_5APJG4Ni";
  const RPC = URL + "/rest/v1/rpc/";
  const Net = (window.OnyxNet = {});
  const CID_KEY = "onyx-client";
  const SES_KEY = "onyx-online";

  function cid() {
    try {
      let id = localStorage.getItem(CID_KEY);
      if (!id || !/^[A-Za-z0-9._-]{8,80}$/.test(id)) {
        id = "c" + Math.random().toString(36).slice(2) + Date.now().toString(36);
        localStorage.setItem(CID_KEY, id);
      }
      return id;
    } catch (e) { return "c" + Date.now().toString(36) + "x"; }
  }
  Net.clientId = cid;

  function session(s) {
    if (s === undefined) {
      try { return JSON.parse(localStorage.getItem(SES_KEY) || "null"); } catch (e) { return null; }
    }
    try {
      if (!s) localStorage.removeItem(SES_KEY);
      else localStorage.setItem(SES_KEY, JSON.stringify(s));
    } catch (e) {}
  }
  Net.session = session;

  async function rpc(name, body) {
    const res = await fetch(RPC + name, {
      method: "POST",
      headers: { apikey: KEY, Authorization: "Bearer " + KEY, "Content-Type": "application/json", Prefer: "return=representation" },
      body: JSON.stringify(body || {}),
    });
    const text = await res.text();
    let data = null;
    try { data = text ? JSON.parse(text) : null; } catch (e) { data = { ok: false, error: "parse" }; }
    if (!res.ok && (!data || data.ok == null)) return { ok: false, error: "http", status: res.status };
    return data;
  }
  Net.rpc = rpc;
  const is4 = () => { const s = session(); return !!(s && s.kind === "4"); };
  const nm = (b) => (is4() ? "onyx4_" : "onyx_") + b;
  Net.is4 = is4;
  Net.create = (client) => rpc("onyx_create_room", { p_client: client || cid() });
  Net.create4 = (client) => rpc("onyx4_create", { p_client: client || cid() });
  Net.join4 = (code, client) => rpc("onyx4_join", { p_code: code, p_client: client || cid() });
  Net.team4 = (code, token, team) => rpc("onyx4_team", { p_code: code, p_token: token, p_team: team });
  Net.leave4 = (code, token) => rpc("onyx4_leave", { p_code: code, p_token: token });
  Net.start4 = (code, token) => rpc("onyx4_start", { p_code: code, p_token: token });
  Net.bot4 = (code, token, team, add) => rpc("onyx4_bot", { p_code: code, p_token: token, p_team: team, p_add: !!add });
  Net.diff4 = (code, token, diff) => rpc("onyx4_diff", { p_code: code, p_token: token, p_diff: diff });
  Net.join = (code, client) => rpc("onyx_join_room", { p_code: code, p_client: client || cid() });
  Net.get = (code, token) => rpc(nm("get"), { p_code: code, p_token: token });
  Net.save = (code, token, seq, state) => rpc(nm("save"), { p_code: code, p_token: token, p_seq: seq, p_state: state });
  Net.commit = (code, token, seq, state, events, next) => {
    const b = { p_code: code, p_token: token, p_seq: seq, p_state: state, p_events: events || [] };
    if (is4()) b.p_next = next;
    return rpc(nm("commit"), b);
  };
  Net.finish = (code, token, seq, state, events, winner) => rpc(nm("finish"), { p_code: code, p_token: token, p_seq: seq, p_state: state, p_events: events || [], p_winner: winner });
  Net.cancel = (code, token) => rpc(is4() ? "onyx4_cancel" : "onyx_cancel", { p_code: code, p_token: token });

  // 5.4.1: load Supabase realtime SDK only when entering an online room (never blocks solo/Last Call startup)
  let sbLoadP = null;
  function loadSupabaseSdk() {
    if (window.supabase && window.supabase.createClient) return Promise.resolve(window.supabase);
    if (sbLoadP) return sbLoadP;
    sbLoadP = new Promise((res) => {
      const s = document.createElement("script");
      s.src = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.86.2/dist/umd/supabase.js";
      s.async = true;
      s.onload = () => res(window.supabase || null);
      s.onerror = () => res(null);
      document.head.appendChild(s);
    });
    return sbLoadP;
  }

  Net.listen = function (code, onTick) {
    let stopped = false, pollT = null, ch = null, sb = null;
    const topic = "onyx-" + String(code || "").toUpperCase();
    async function poll() {
      if (stopped) return;
      try { await onTick({ kind: "poll" }); } catch (e) {}
      if (!stopped) pollT = setTimeout(poll, 2500);
    }
    pollT = setTimeout(poll, 2000);
    loadSupabaseSdk().then((lib) => {
      if (stopped || !lib) return;
      try {
        const CR = lib.createClient || (lib.default && lib.default.createClient);
        if (CR) {
          sb = CR(URL, KEY, { auth: { persistSession: false, autoRefreshToken: false } });
          ch = sb.channel(topic, { config: { private: false, broadcast: { ack: false } } });
          ch.on("broadcast", { event: "tick" }, (msg) => { if (!stopped) onTick((msg && msg.payload) || { kind: "tick" }); });
          ch.subscribe();
        }
      } catch (e) {}
    });
    return function stop() {
      stopped = true;
      if (pollT) clearTimeout(pollT);
      try { if (ch && sb) sb.removeChannel(ch); } catch (e) {}
    };
  };

  Net.errText = function (e) {
    const k = (e && e.error) || e;
    return ({
      bad_client: "Something went wrong starting the match. Refresh and try again.",
      rate_client: "Too many matches from this phone. Wait a few minutes and try again.",
      rate_global: "The tavern's match table is busy. Wait a minute and try again.",
      too_many_waiting: "You already have open tables waiting. Rejoin one, or wait for them to expire.",
      bad_code: "That code doesn't look right. It's five letters or numbers.",
      not_found: "No table with that code. It may have expired.",
      full: "That table already has a guest. If that was you, open the invite link in the same browser you first joined from. Otherwise ask your host for a fresh code.",
      over: "That match is already over.",
      auth: "This device isn't signed in to that table. Use the same phone, or a new code.",
      stale: "The table moved on. Refreshing…",
      not_your_turn: "It's not your turn.",
      status: "This table isn't taking that action right now.",
      started: "That match has already started.",
      team_full: "That team already has two players.",
      need_four: "All four seats must be filled before you start.",
      no_bot: "There is no computer on that team to remove.",
      bad_diff: "Pick Apprentice, Adventurer or Legend.",
      teams: "Each team needs exactly two players.",
      not_host: "Only the host can start the match.",
      bad_next: "Something went out of order. Refreshing…",
      http: "Couldn't reach the table. Check your connection and try again.",
    })[k] || "Couldn't reach the table. Try again in a moment.";
  };
})();
