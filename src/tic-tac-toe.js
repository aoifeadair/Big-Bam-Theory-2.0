(() => {
  const client = window.XOS?.client;
  const byId = (id) => document.getElementById(id);
  const state = { me: null, matches: [], otherId: null, game: null, pending: false, loading: false };
  let poller;

  function status(text, error = false) {
    const area = byId("gameStatus");
    area.textContent = text;
    area.classList.toggle("xos-error", error);
  }
  function partner() { return state.matches.find((p) => p.match_id === state.otherId); }
  function render() {
    const g = state.game;
    if (!g || !state.me) { byId("gamePanel").hidden = true; return; }
    byId("gamePanel").hidden = false;
    const myName = "You";
    const theirName = partner()?.display_name || "Your match";
    const iAmOne = state.me.id === g.player_one;
    byId("playerOneName").textContent = iAmOne ? myName : theirName;
    byId("playerTwoName").textContent = iAmOne ? theirName : myName;
    byId("myRole").textContent = iAmOne ? "You're Player 1 — X ✕" : "You're Player 2 — O ◯";
    byId("gameRound").textContent = `Round ${g.game_number}`;
    const finished = g.is_draw || Boolean(g.winner);
    byId("newGameButton").hidden = !finished;
    byId("turnStatus").textContent = g.is_draw ? "It's a draw! 💗" : g.winner
      ? (g.winner === state.me.id ? "You won! 🎉" : `${theirName} won! 💗`)
      : (g.next_turn === state.me.id ? "Your turn!" : `Waiting for ${theirName} to play...`);
    for (const cell of byId("gameBoard").querySelectorAll("button")) {
      const value = g.board[Number(cell.dataset.cell)];
      cell.textContent = value === "." ? "" : value;
      cell.classList.toggle("xos-cell-x", value === "X");
      cell.classList.toggle("xos-cell-o", value === "O");
      cell.disabled = state.pending || finished || g.next_turn !== state.me.id || value !== ".";
    }
  }
  async function loadGame(create = false) {
    if (!state.otherId || state.pending || state.loading) return;
    const requested = state.otherId;
    state.loading = true;
    try {
      const response = create
        ? await client.rpc("get_or_create_match_game", { p_other_id: requested })
        : await client.from("match_games")
          .select("player_one,player_two,board,next_turn,winner,is_draw,game_number,updated_at")
          .eq("player_one", state.me.id < requested ? state.me.id : requested)
          .eq("player_two", state.me.id < requested ? requested : state.me.id)
          .maybeSingle();
      if (response.error) throw response.error;
      if (requested === state.otherId) {
        state.game = create ? response.data?.[0] : response.data;
        if (!state.game && !create) status("Game setup is missing. Refresh the page to start again.", true);
        status("");
        render();
      }
    } catch (error) {
      if (requested === state.otherId) status("Couldn't load the game: " + error.message + ". Run match_chat_game_setup.sql first.", true);
    } finally { state.loading = false; }
  }
  async function selectMatch(id) {
    if (!state.matches.some((m) => m.match_id === id)) return;
    state.otherId = id;
    state.game = null;
    byId("gamePanel").hidden = true;
    byId("chatPartnerLink").href = "messaging.html?match=" + encodeURIComponent(id);
    status("Setting up your game...");
    const url = new URL(location.href);
    url.searchParams.set("match", id);
    history.replaceState(null, "", url);
    await loadGame(true);
  }
  async function play(cell) {
    if (!state.game || state.pending || !state.otherId) return;
    state.pending = true;
    render();
    try {
      const { error } = await client.rpc("play_match_tic_tac_toe", {
        p_other_id: state.otherId, p_cell: cell
      });
      if (error) throw error;
      status("");
    } catch (error) { status("Couldn't play that square: " + error.message, true); }
    finally { state.pending = false; await loadGame(); render(); }
  }
  async function restart() {
    if (!state.otherId || !state.game || state.pending) return;
    state.pending = true;
    render();
    try {
      const { error } = await client.rpc("reset_match_tic_tac_toe", { p_other_id: state.otherId });
      if (error) throw error;
      status("");
    } catch (error) { status("Couldn't start a new round: " + error.message, true); }
    finally { state.pending = false; await loadGame(); render(); }
  }
  async function init() {
    if (!client) { status("Supabase isn't available. Check your internet connection.", true); return; }
    try {
      state.me = await XOS.requireUser({ profile: true });
      if (!state.me) return;
      const { data, error } = await client.rpc("get_my_matches");
      if (error) throw error;
      state.matches = data || [];
      const dropdown = byId("matchSelect");
      dropdown.replaceChildren();
      if (!state.matches.length) {
        status("No mutual matches yet. Like each other in Discover to play together 💗");
        dropdown.add(new Option("No matches yet", ""));
        return;
      }
      for (const match of state.matches) dropdown.add(new Option(match.display_name || "ATU Student", match.match_id));
      dropdown.disabled = false;
      dropdown.addEventListener("change", () => selectMatch(dropdown.value));
      for (const button of byId("gameBoard").querySelectorAll("button"))
        button.addEventListener("click", () => play(Number(button.dataset.cell)));
      byId("newGameButton").addEventListener("click", restart);
      const requested = new URLSearchParams(location.search).get("match");
      const chosen = state.matches.find((m) => m.match_id === requested)?.match_id || state.matches[0].match_id;
      dropdown.value = chosen;
      await selectMatch(chosen);
      poller = setInterval(() => { if (!document.hidden) loadGame(); }, 1800);
    } catch (error) { status("Couldn't load your matches: " + error.message, true); }
  }
  window.addEventListener("beforeunload", () => { if (poller) clearInterval(poller); });
  init();
})();
