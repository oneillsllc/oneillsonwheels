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
  Net.create = (client) => rpc("onyx_create_room", { p_client: client || cid() });
  Net.join = (code, client) => rpc("onyx_join_room", { p_code: code, p_client: client || cid() });
  Net.get = (code, token) => rpc("onyx_get", { p_code: code, p_token: token });
  Net.save = (code, token, seq, state) => rpc("onyx_save", { p_code: code, p_token: token, p_seq: seq, p_state: state });
  Net.commit = (code, token, seq, state, events) => rpc("onyx_commit", { p_code: code, p_token: token, p_seq: seq, p_state: state, p_events: events || [] });
  Net.finish = (code, token, seq, state, events, winner) => rpc("onyx_finish", { p_code: code, p_token: token, p_seq: seq, p_state: state, p_events: events || [], p_winner: winner });
  Net.cancel = (code, token) => rpc("onyx_cancel", { p_code: code, p_token: token });

  Net.listen = function (code, onTick) {
    let stopped = false, pollT = null, ch = null, sb = null;
    const topic = "onyx-" + String(code || "").toUpperCase();
    async function poll() {
      if (stopped) return;
      try { await onTick({ kind: "poll" }); } catch (e) {}
      if (!stopped) pollT = setTimeout(poll, 2500);
    }
    pollT = setTimeout(poll, 2000);
    try {
      const lib = window.supabase;
      const CR = lib && (lib.createClient || (lib.default && lib.default.createClient));
      if (CR) {
        sb = CR(URL, KEY, { auth: { persistSession: false, autoRefreshToken: false } });
        ch = sb.channel(topic, { config: { private: false, broadcast: { ack: false } } });
        ch.on("broadcast", { event: "tick" }, (msg) => { if (!stopped) onTick((msg && msg.payload) || { kind: "tick" }); });
        ch.subscribe();
      }
    } catch (e) {}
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
      full: "That table already has two adventurers.",
      over: "That match is already over.",
      auth: "This device isn't signed in to that table. Use the same phone, or a new code.",
      stale: "The table moved on. Refreshing…",
      not_your_turn: "It's not your turn.",
      status: "This table isn't taking that action right now.",
      http: "Couldn't reach the table. Check your connection and try again.",
    })[k] || "Couldn't reach the table. Try again in a moment.";
  };
})();
