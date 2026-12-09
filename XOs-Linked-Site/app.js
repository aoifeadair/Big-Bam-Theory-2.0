const XOS = (() => {
  const url = "https://zkescnnhcszurjakichz.supabase.co";
  const key = "sb_publishable_-JEBCj3Tl9wcog3N9Pd-zQ__ZZR6j1W";
  const client = window.supabase ? window.supabase.createClient(url, key) : null;

  function studentEmail(email) {
    return /^g[0-9]{8}@atu\.ie$/i.test((email || "").trim());
  }

  async function requireUser(options = {}) {
    if (!client) throw new Error("Couldn't load Supabase. Check your internet connection.");
    const { data, error } = await client.auth.getUser();
    if (error || !data?.user) {
      window.location.replace("xs&os.html");
      return null;
    }
    const user = data.user;
    if (!studentEmail(user.email)) {
      throw new Error("Only ATU student accounts can use this part of X's & O's.");
    }
    if (options.profile) {
      const { data: profile, error: profileError } = await client
        .from("student_profiles")
        .select("id")
        .eq("id", user.id)
        .maybeSingle();
      if (profileError) throw profileError;
      if (!profile) {
        window.location.replace("create-profile.html");
        return null;
      }
    }
    return user;
  }

  function shareUrl() {
    return new URL("index.html", window.location.href).href;
  }

  async function copyShareLink(targetId) {
    const output = document.getElementById(targetId);
    if (["localhost", "127.0.0.1", ""].includes(window.location.hostname) || window.location.protocol === "file:") {
      if (output) output.textContent = "This is your local test site. Publish the app before sharing the link with students.";
      return;
    }
    const link = shareUrl();
    try {
      await navigator.clipboard.writeText(link);
      if (output) output.textContent = "App link copied! ♡";
    } catch (error) {
      if (output) output.textContent = "Copy this link: " + link;
    }
  }

  function initNavigation() {
    const logout = document.getElementById("navLogout");
    const login = document.getElementById("navLogin");
    const signup = document.getElementById("navSignup");
    if (!logout || !login || !signup) return;

    logout.hidden = true;
    if (!client) return;

    client.auth.getUser().then(({ data, error }) => {
      const loggedIn = !error && Boolean(data?.user);
      logout.hidden = !loggedIn;
      login.hidden = loggedIn;
      signup.hidden = loggedIn;
    }).catch(() => {});

    logout.addEventListener("click", async () => {
      logout.disabled = true;
      const { error } = await client.auth.signOut();
      if (error) {
        alert("Couldn't log out: " + error.message);
        logout.disabled = false;
        return;
      }
      window.location.replace("xs&os.html");
    });
  }

  document.addEventListener("DOMContentLoaded", initNavigation);
  return { client, studentEmail, requireUser, shareUrl, copyShareLink };
})();

window.XOS = XOS;
