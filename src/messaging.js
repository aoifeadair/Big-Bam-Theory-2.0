(() => {
  const client = window.XOS?.client;
  const el = (id) => document.getElementById(id);
  const state = { me: null, matches: [], photoPaths: new Map(), activeId: null, lastView: "", busy: false };
  let pollTimer = null;

  function message(text, isError = false) {
    el("chatStatus").textContent = text;
    el("chatStatus").style.color = isError ? "#b02a70" : "#796889";
  }
  function element(tag, className = "", text = "") {
    const node = document.createElement(tag);
    node.className = className;
    node.textContent = text;
    return node;
  }
  function formatTime(iso) {
    return new Date(iso).toLocaleString([], { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  }

  function renderMatchList() {
    const list = el("chatList");
    const term = el("searchInput").value.trim().toLowerCase();
    list.replaceChildren();
    const matches = state.matches.filter((person) => (person.display_name || "").toLowerCase().includes(term));
    if (!matches.length) {
      list.appendChild(element("p", "xos-inline-status", state.matches.length ? "No matching names." : "You have no mutual matches yet."));
      return;
    }
    for (const person of matches) {
      const button = element("button", "chat-item xos-chat-button" + (state.activeId === person.match_id ? " selected" : ""));
      button.type = "button";
      const initial = (person.display_name || "S")[0].toUpperCase();
      const avatar = element("span", "avatar", initial);
      XOSPhotos.setAvatar(avatar, state.photoPaths.get(person.match_id), initial);
      const details = element("span", "chat-details");
      details.append(element("h4", "", person.display_name || "ATU Student"));
      details.append(element("p", "", person.course || "Your mutual match"));
      button.append(avatar, details);
      button.addEventListener("click", () => openChat(person.match_id));
      list.appendChild(button);
    }
  }

  function renderMessages(rows) {
    const list = el("messages");
    const serialized = JSON.stringify(rows.map((item) => [item.id, item.body]));
    if (serialized === state.lastView) return;
    const nearBottom = list.scrollHeight - list.scrollTop - list.clientHeight < 120;
    state.lastView = serialized;
    list.replaceChildren();
    if (!rows.length) {
      list.appendChild(element("p", "xos-start-message", "You've matched! Send the first message 💗"));
      return;
    }
    for (const item of rows) {
      const mine = item.sender_id === state.me.id;
      const container = element("div", "message " + (mine ? "sent" : "received"));
      container.appendChild(element("div", "message-bubble", item.body));
      container.appendChild(element("span", "message-time", formatTime(item.created_at)));
      list.appendChild(container);
    }
    if (nearBottom || rows.length < 10) list.scrollTop = list.scrollHeight;
  }

  async function fetchMessages() {
    if (!state.activeId || state.busy) return;
    const otherId = state.activeId;
    try {
      const { data, error } = await client.from("match_messages")
        .select("id,sender_id,recipient_id,body,created_at")
        .or(`and(sender_id.eq.${state.me.id},recipient_id.eq.${otherId}),and(sender_id.eq.${otherId},recipient_id.eq.${state.me.id})`)
        .order("created_at", { ascending: false }).limit(150);
      if (error) throw error;
      if (otherId === state.activeId) {
        renderMessages((data || []).reverse());
        if (el("chatStatus").dataset.error === "yes") {
          message("");
          delete el("chatStatus").dataset.error;
        }
      }
    } catch (error) {
      if (otherId === state.activeId) {
        el("chatStatus").dataset.error = "yes";
        message("Couldn't load messages: " + error.message + ". Check that match_chat_game_setup.sql was run.", true);
      }
    }
  }

  function openChat(id) {
    const person = state.matches.find((p) => p.match_id === id);
    if (!person) return;
    state.activeId = id;
    document.querySelector(".messaging-container").classList.add("chat-open");
    state.lastView = "";
    el("emptyChat").classList.add("hidden");
    el("activeChat").classList.remove("hidden");
    XOSPhotos.setAvatar(el("headerAvatar"), state.photoPaths.get(id),
      (person.display_name || "S")[0].toUpperCase());
    el("headerName").textContent = person.display_name || "ATU Student";
    el("playWithMatch").href = "tic-tac-toe.html?match=" + encodeURIComponent(id);
    message("");
    renderMatchList();
    const url = new URL(window.location.href);
    url.searchParams.set("match", id);
    window.history.replaceState(null, "", url);
    fetchMessages();
    el("messageInput").focus();
  }

  async function sendMessage(event) {
    event.preventDefault();
    const input = el("messageInput");
    const text = input.value.trim();
    if (!text || !state.activeId || state.busy) return;
    state.busy = true;
    el("sendButton").disabled = true;
    message("Sending...");
    try {
      const { error } = await client.from("match_messages").insert({
        sender_id: state.me.id,
        recipient_id: state.activeId,
        body: text
      });
      if (error) throw error;
      input.value = "";
      message("");
    } catch (error) {
      message("Couldn't send: " + error.message, true);
    } finally {
      state.busy = false;
      el("sendButton").disabled = false;
      await fetchMessages();
    }
  }

  async function init() {
    if (!client) {
      el("matchLoading").textContent = "Couldn't load Supabase. Check your internet connection.";
      return;
    }
    el("messageForm").addEventListener("submit", sendMessage);
    el("backToChats").addEventListener("click", () => {
      document.querySelector(".messaging-container").classList.remove("chat-open");
    });
    el("searchInput").addEventListener("input", renderMatchList);
    try {
      state.me = await XOS.requireUser({ profile: true });
      if (!state.me) return;
      const { data, error } = await client.rpc("get_my_matches");
      if (error) throw error;
      state.matches = data || [];
      try { state.photoPaths = await XOSPhotos.avatarPaths(state.matches.map(person => person.match_id)); }
      catch (photoError) { console.warn("Photo lookup:", photoError.message); }
      el("matchLoading").textContent = state.matches.length
        ? `${state.matches.length} mutual match${state.matches.length === 1 ? "" : "es"}`
        : "No matches yet. Visit Discover to meet students.";
      renderMatchList();
      const selected = new URLSearchParams(location.search).get("match");
      if (selected && state.matches.some((p) => p.match_id === selected)) openChat(selected);
      else if (state.matches.length === 1) openChat(state.matches[0].match_id);
      pollTimer = setInterval(() => { if (!document.hidden) fetchMessages(); }, 2500);
    } catch (error) {
      el("matchLoading").textContent = "Couldn't load matches: " + error.message;
    }
  }
  window.addEventListener("beforeunload", () => { if (pollTimer) clearInterval(pollTimer); });
  init();
})();
