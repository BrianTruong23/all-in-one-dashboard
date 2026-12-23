"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { getSupabase } from "@/lib/supabase/client";
import { Icon, Logo } from "@/components/icons";

export default function Home() {
  const [view, setView] = useState<"old" | "new">("new");
  const [busy, setBusy] = useState(false);
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  useEffect(() => {
    getSupabase()
      ?.auth.getSession()
      .then(({ data }) => setEmail(data.session?.user.email || ""));
    if (new URLSearchParams(window.location.search).has("auth_error"))
      setMessage("Google sign-in was not completed. Please try again.");
  }, []);
  async function signIn() {
    if (email) {
      window.location.assign(`/dashboard/${view}`);
      return;
    }
    const supabase = getSupabase();
    if (!supabase) {
      setMessage(
        "Google sign-in needs Supabase configuration. You can explore either dashboard below.",
      );
      return;
    }
    setBusy(true);
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback?view=${view}`,
        scopes: "https://www.googleapis.com/auth/calendar.readonly",
        queryParams: { access_type: "online", prompt: "consent" },
      },
    });
    if (error) setMessage(error.message);
    setBusy(false);
  }
  return (
    <div className="landing">
      <header className="landing-header">
        <a className="new-brand" href="/">
          <Logo />
          <span>Alter Ego</span>
        </a>
        <span className="landing-tagline">
          YOUR WORK. A LITTLE MORE TOGETHER.
        </span>
        <Link href="/dashboard/new">
          Explore workspace <span>↗</span>
        </Link>
      </header>
      <main className="landing-main">
        <section className="landing-copy">
          <span className="welcome-pill">
            <span /> A calmer kind of command center
          </span>
          <h1>
            Everything you need.
            <br />
            <em>Room to think.</em>
          </h1>
          <p>
            All your links, your schedule, and your next big idea.
            <br className="desktop-break" /> One beautifully organized place to
            start your day.
          </p>
          <div className="landing-benefits">
            <span>
              <Icon name="link" />
              Every tool, one home
            </span>
            <span>
              <Icon name="calendar" />
              Your Google Calendar
            </span>
            <span>
              <Icon name="grid" />
              Made for your everyday
            </span>
          </div>
          <div className="landing-landscape">
            <img
              src="/landscape.svg"
              alt="Illustrated rolling green hills and a golden sunrise"
            />
            <span>A little more clarity, every day.</span>
          </div>
        </section>
        <section className="signin-card">
          <span className="eyebrow">WELCOME TO YOUR WORKSPACE</span>
          <h2>Make yourself at home.</h2>
          <p>Sign in and pick the space that feels like you.</p>
          <button className="google-signin" onClick={signIn} disabled={busy}>
            <GoogleLogo />
            {busy
              ? "Connecting…"
              : email
                ? "Continue to your workspace"
                : "Continue with Google"}
            <span>→</span>
          </button>
          {email && <p className="signed-in-email">Signed in as {email}</p>}
          <p className="signin-privacy">
            Your workspace stays private. Calendar access is read-only.
          </p>
          <div className="signin-divider">
            <span>CHOOSE YOUR DASHBOARD</span>
          </div>
          <div className="dashboard-options">
            <button
              className={`dashboard-option ${view === "old" ? "chosen" : ""}`}
              onClick={() => setView("old")}
              aria-pressed={view === "old"}
            >
              <div className="mini-classic">
                <i />
                <div>
                  <span />
                  <span />
                  <span />
                  <span />
                </div>
                <b>23</b>
                <em />
              </div>
              <div className="option-label">
                <strong>Old dashboard</strong>
                <span className="radio-indicator" />
              </div>
              <small>Familiar, simple, all in one.</small>
            </button>
            <button
              className={`dashboard-option ${view === "new" ? "chosen" : ""}`}
              onClick={() => setView("new")}
              aria-pressed={view === "new"}
            >
              <div className="mini-modern">
                <div />
                <section>
                  <span />
                  <span />
                  <span />
                </section>
                <footer>
                  <i />
                  <i />
                </footer>
              </div>
              <div className="option-label">
                <strong>
                  New dashboard <span className="new-badge">NEW</span>
                </strong>
                <span className="radio-indicator" />
              </div>
              <small>A fresh perspective on your day.</small>
            </button>
          </div>
          <div className="preview-links">
            <Link href="/dashboard/old">Preview old ↗</Link>
            <Link href="/dashboard/new">Preview new ↗</Link>
          </div>
          {message && (
            <p className="signin-message" role="status">
              {message}
            </p>
          )}
          <div className="same-workspace">
            <Icon name="shield" />
            <span>
              Two designs. The same workspace.
              <br />
              <small>Your links, notes, and calendar move with you.</small>
            </span>
          </div>
        </section>
      </main>
      <footer className="landing-footer">
        <span>© {new Date().getFullYear()} Alter Ego</span>
        <span>Less searching. More doing.</span>
        <span>Built around your day.</span>
      </footer>
    </div>
  );
}
function GoogleLogo() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M21.6 12.2c0-.7-.1-1.4-.2-2.1H12v4h5.4a4.6 4.6 0 0 1-2 3v2.5h3.3c2-1.8 2.9-4.3 2.9-7.4Z"
      />
      <path
        fill="#34A853"
        d="M12 22c2.7 0 5-.9 6.7-2.4l-3.3-2.5c-.9.6-2 1-3.4 1-2.6 0-4.8-1.8-5.6-4.1H3v2.6A10 10 0 0 0 12 22Z"
      />
      <path
        fill="#FBBC05"
        d="M6.4 14a6 6 0 0 1 0-4V7.4H3a10 10 0 0 0 0 9.2L6.4 14Z"
      />
      <path
        fill="#EA4335"
        d="M12 5.9c1.5 0 2.8.5 3.8 1.5l2.9-2.9A9.6 9.6 0 0 0 12 2a10 10 0 0 0-9 5.4L6.4 10c.8-2.4 3-4.1 5.6-4.1Z"
      />
    </svg>
  );
}
