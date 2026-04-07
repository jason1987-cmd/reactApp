document.addEventListener("DOMContentLoaded", () => {
  const SUPABASE_URL = "https://mdkqdlswjnlsnclqwgss.supabase.co";
  const SUPABASE_ANON_KEY = "sb_publishable_1EgKd7T-YHOu827UP9OiFQ_8kCjLyR2";

  if (
    SUPABASE_URL === "YOUR_SUPABASE_URL" ||
    SUPABASE_ANON_KEY === "YOUR_SUPABASE_ANON_KEY"
  ) {
    alert("Please set your Supabase URL and Publishable key in public/app.js first.");
  }

  const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

  const authPanel = document.getElementById("authPanel");
  const inboxPanel = document.getElementById("inboxPanel");
  const readerPanel = document.getElementById("readerPanel");
  const composePanel = document.getElementById("composePanel");

  const guestActions = document.getElementById("guestActions");
  const userActions = document.getElementById("userActions");
  const userBadge = document.getElementById("userBadge");

  const loginForm = document.getElementById("loginForm");
  const signupForm = document.getElementById("signupForm");
  const composeForm = document.getElementById("composeForm");

  const loginTabBtn = document.getElementById("loginTabBtn");
  const signupTabBtn = document.getElementById("signupTabBtn");
  const openLoginBtn = document.getElementById("openLoginBtn");
  const openSignupBtn = document.getElementById("openSignupBtn");

  const inboxList = document.getElementById("inboxList");
  const reader = document.getElementById("reader");

  document.getElementById("refreshInboxBtn").addEventListener("click", loadInbox);
  document.getElementById("toggleComposeBtn").addEventListener("click", () => {
    composePanel.classList.toggle("hidden");
  });
  document.getElementById("logoutBtn").addEventListener("click", logout);

  loginTabBtn.addEventListener("click", () => showTab("login"));
  signupTabBtn.addEventListener("click", () => showTab("signup"));
  openLoginBtn.addEventListener("click", () => showTab("login"));
  openSignupBtn.addEventListener("click", () => showTab("signup"));

  loginForm.addEventListener("submit", handleLogin);
  signupForm.addEventListener("submit", handleSignup);
  composeForm.addEventListener("submit", sendEmail);

  showTab("login");
  restoreSession();

  async function restoreSession() {
    const { data, error } = await supabaseClient.auth.getSession();
    if (error) {
      console.error("SESSION ERROR:", error.message);
      return;
    }

    const session = data?.session;
    if (session?.user) {
      applyLoggedInUI(session.user);
      await loadProfile(session.user.id, session.user.email);
      await loadInbox();
    } else {
      applyLoggedOutUI();
    }

    supabaseClient.auth.onAuthStateChange(async (_event, newSession) => {
      if (newSession?.user) {
        applyLoggedInUI(newSession.user);
        await loadProfile(newSession.user.id, newSession.user.email);
        await loadInbox();
      } else {
        applyLoggedOutUI();
      }
    });
  }

  function showTab(tab) {
    loginTabBtn.classList.toggle("active", tab === "login");
    signupTabBtn.classList.toggle("active", tab === "signup");
    loginForm.classList.toggle("hidden", tab !== "login");
    signupForm.classList.toggle("hidden", tab !== "signup");

    setStatus("loginStatus", "", "");
    setStatus("signupStatus", "", "");
  }

  function applyLoggedInUI(user) {
    guestActions.classList.add("hidden");
    userActions.classList.remove("hidden");
    authPanel.classList.add("hidden");
    inboxPanel.classList.remove("hidden");
    readerPanel.classList.remove("hidden");
    composePanel.classList.remove("hidden");
    userBadge.textContent = user.email || "";
  }

  function applyLoggedOutUI() {
    guestActions.classList.remove("hidden");
    userActions.classList.add("hidden");
    authPanel.classList.remove("hidden");
    inboxPanel.classList.add("hidden");
    readerPanel.classList.add("hidden");
    composePanel.classList.add("hidden");
    userBadge.textContent = "";
    inboxList.innerHTML = '<p class="muted">Login first to load emails.</p>';
    reader.innerHTML = '<p class="muted">Select an email to read.</p>';
    showTab("login");
  }

  async function handleSignup(event) {
    event.preventDefault();

    const fullName = document.getElementById("signupName").value.trim();
    const email = document.getElementById("signupEmail").value.trim();
    const password = document.getElementById("signupPassword").value;

    if (!fullName || !email || !password) {
      setStatus("signupStatus", "Please complete all fields.", "error");
      return;
    }

    if (password.length < 6) {
      setStatus("signupStatus", "Password must be at least 6 characters.", "error");
      return;
    }

    setStatus("signupStatus", "Creating account...", "");

    const { data, error } = await supabaseClient.auth.signUp({
  email,
  password,
  options: {
    data: {
      full_name: fullName
    }
  }
});

    if (error) {
      setStatus("signupStatus", error.message, "error");
      return;
    }

    const user = data?.user;

    if (!user) {
      setStatus(
        "signupStatus",
        "Signup completed, but no user object was returned. Check your Supabase auth settings.",
        "error"
      );
      return;
    }

    signupForm.reset();
    setStatus(
      "signupStatus",
      "Signup successful. If email confirmation is enabled, confirm your email first before logging in.",
      "success"
    );
    showTab("login");
  }

  async function handleLogin(event) {
    event.preventDefault();

    const email = document.getElementById("loginEmail").value.trim();
    const password = document.getElementById("loginPassword").value;

    if (!email || !password) {
      setStatus("loginStatus", "Please enter both email and password.", "error");
      return;
    }

    setStatus("loginStatus", "Logging in...", "");

    const { data, error } = await supabaseClient.auth.signInWithPassword({
      email,
      password
    });

    if (error) {
      setStatus("loginStatus", error.message, "error");
      return;
    }

    if (!data?.user) {
      setStatus("loginStatus", "Login failed: no user returned.", "error");
      return;
    }

    loginForm.reset();
    setStatus("loginStatus", "Login successful.", "success");
  }

  async function logout() {
    const { error } = await supabaseClient.auth.signOut();
    if (error) {
      alert(error.message);
    }
  }

  async function loadProfile(userId, fallbackEmail) {
    const { data, error } = await supabaseClient
      .from("profiles")
      .select("full_name,email")
      .eq("id", userId)
      .maybeSingle();

    if (error) {
      console.error("PROFILE LOAD ERROR:", error.message);
      userBadge.textContent = fallbackEmail || "";
      return;
    }

    if (data?.full_name) {
      userBadge.textContent = `${data.full_name} • ${data.email}`;
    } else {
      userBadge.textContent = fallbackEmail || "";
    }
  }

  async function loadInbox() {
    setStatus("inboxStatus", "Loading inbox...", "");
    inboxList.innerHTML = "";

    try {
      const response = await fetch("/.netlify/functions/readInbox");
      const raw = await response.text();
      const data = JSON.parse(raw);

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Failed to load inbox.");
      }

      setStatus("inboxStatus", `Loaded ${data.count} email(s).`, "success");

      if (!data.emails || data.emails.length === 0) {
        inboxList.innerHTML = '<p class="muted">Inbox is empty.</p>';
        return;
      }

      inboxList.innerHTML = data.emails.map((email) => `
        <div class="mail-item" data-uid="${escapeHtml(email.uid)}">
          <div class="mail-subject">${escapeHtml(email.subject || "(No Subject)")}</div>
          <div class="mail-meta">From: ${escapeHtml(email.from || "Unknown sender")}</div>
          <div class="mail-meta">Date: ${escapeHtml(email.date || "")}</div>
        </div>
      `).join("");

      document.querySelectorAll(".mail-item").forEach((item) => {
        item.addEventListener("click", async () => {
          document.querySelectorAll(".mail-item").forEach((el) => el.classList.remove("active"));
          item.classList.add("active");
          await loadEmail(item.dataset.uid);
        });
      });
    } catch (error) {
      console.error("INBOX ERROR:", error);
      setStatus("inboxStatus", error.message || "Failed to load inbox.", "error");
      inboxList.innerHTML = '<p class="muted">Could not load inbox.</p>';
    }
  }

  async function loadEmail(uid) {
    reader.innerHTML = '<p class="muted">Loading email...</p>';

    try {
      const response = await fetch(`/.netlify/functions/readEmail?uid=${encodeURIComponent(uid)}`);
      const raw = await response.text();
      const data = JSON.parse(raw);

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Failed to load email.");
      }

      const email = data.email;
      reader.innerHTML = `
        <div class="email-header">
          <h2>${escapeHtml(email.subject || "(No Subject)")}</h2>
          <p><strong>From:</strong> ${escapeHtml(email.from || "Unknown sender")}</p>
          <p><strong>Date:</strong> ${escapeHtml(email.date || "")}</p>
        </div>
        <hr />
        ${email.html ? `<div>${email.html}</div>` : `<pre>${escapeHtml(email.text || "")}</pre>`}
      `;
    } catch (error) {
      console.error("READ EMAIL ERROR:", error);
      reader.innerHTML = `<p class="status error">${escapeHtml(error.message || "Failed to load email.")}</p>`;
    }
  }

  async function sendEmail(event) {
    event.preventDefault();

    const payload = {
      to: document.getElementById("to").value.trim(),
      subject: document.getElementById("subject").value.trim(),
      message: document.getElementById("message").value.trim()
    };

    setStatus("composeStatus", "Sending email...", "");

    try {
      const response = await fetch("/.netlify/functions/sendMail", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(payload)
      });

      const raw = await response.text();
      const data = JSON.parse(raw);

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Failed to send email.");
      }

      composeForm.reset();
      setStatus("composeStatus", "Email sent successfully.", "success");
    } catch (error) {
      console.error("SEND ERROR:", error);
      setStatus("composeStatus", error.message || "Failed to send email.", "error");
    }
  }

  function setStatus(id, text, type) {
    const el = document.getElementById(id);
    el.textContent = text;
    el.className = `status ${type || ""}`.trim();
  }

  function escapeHtml(value) {
    return String(value)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }
});
