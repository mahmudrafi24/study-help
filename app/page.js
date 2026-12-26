"use client";

import { useEffect, useState } from "react";
import { adminURL } from "./config";
import { api, showError } from "./ui";
import { mountStudent } from "./student";

function Landing() {
  return (
    <div className="landing">
      <h1>Hello!</h1>
      <p>Choose your login option</p>
      <a href="#login">
        <span><b>Student</b>Practice exams and view scores.</span>
        <img alt="" src="/assets/white.svg" />
      </a>
      <a href={adminURL}>
        <span><b>Admin</b>Manage exams and students.</span>
        <img alt="" src="/assets/blue.svg" />
      </a>
    </div>
  );
}

function VerifyEmail() {
  const [busy, setBusy] = useState(false);
  const email = sessionStorage.signupEmail;

  async function verify(event) {
    event.preventDefault();
    const code = new FormData(event.currentTarget).get("code");
    setBusy(true);
    try {
      await api("/register/verify", "POST", { challenge: sessionStorage.signupChallenge, code });
      sessionStorage.removeItem("signupChallenge");
      sessionStorage.removeItem("signupEmail");
      sessionStorage.verifiedEmail = email;
      location.replace("#login");
    } catch (error) {
      showError(error);
      setBusy(false);
    }
  }

  return (
    <form id="auth" onSubmit={verify}>
      <h1>Check your email</h1>
      <p>Enter the six-digit code sent to <strong>{email}</strong>. It expires in 10 minutes.</p>
      <label>Verification code
        <input required autoFocus name="code" inputMode="numeric" autoComplete="one-time-code"
          pattern="[0-9]{6}" maxLength={6} placeholder="000000" />
      </label>
      <button disabled={busy} className="primary">{busy ? "Verifying…" : "Verify email"}</button>
      <p>Need a new code? After one minute, <a href="#signup">sign up again</a>.</p>
    </form>
  );
}

function AuthForm({ register }) {
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    const { confirm, ...data } = Object.fromEntries(new FormData(event.currentTarget));
    if (register && data.password !== confirm) return showError(Error("Passwords do not match."));
    setBusy(true);
    try {
      const result = await api(register ? "/register" : "/login", "POST", data);
      if (register) {
        sessionStorage.signupChallenge = result.challenge;
        sessionStorage.signupEmail = data.email;
        location.hash = "#verify";
        return;
      }
      sessionStorage.removeItem("verifiedEmail");
      sessionStorage.token = result.token;
      history.replaceState(null, "", "#dashboard");
      location.reload();
    } catch (error) {
      showError(error);
      setBusy(false);
    }
  }

  return (
    <form id="auth" onSubmit={submit}>
      <h1>{register ? "Welcome to StudyHelp!" : "Welcome Back"}</h1>
      {!register && sessionStorage.verifiedEmail && <p role="status">Email verified. Sign in to continue.</p>}
      {register && <label>Full name<input required maxLength={80} name="name" autoComplete="name" placeholder="Your full name" /></label>}
      <label>Email<input type="email" name="email" defaultValue={register ? "" : sessionStorage.verifiedEmail || ""} autoComplete="username" required maxLength={254} placeholder="Example@email.com" /></label>
      <label>Password<input type="password" name="password" required minLength={12} maxLength={128}
        autoComplete={register ? "new-password" : "current-password"} placeholder="At least 12 characters" /></label>
      {register && <label>Confirm password<input type="password" name="confirm" required autoComplete="new-password" placeholder="Repeat your password" /></label>}
      <button disabled={busy} className="primary">{register ? "Send verification code" : "Sign in"}</button>
      {register ? <p>Already have an account? <a href="#login">Login</a></p>
        : <p>Don’t have an account? <a href="#signup">Sign up</a></p>}
    </form>
  );
}

function Student() {
  useEffect(mountStudent, []);
  return <main id="app" />;
}

export default function Home() {
  const [screen, setScreen] = useState(null);
  useEffect(() => {
    function navigate() {
      if (location.hash === "#verify" && !sessionStorage.signupChallenge) {
        history.replaceState(null, "", "#login");
      }
      setScreen(sessionStorage.token ? "student" : location.hash);
    }
    navigate();
    window.addEventListener("hashchange", navigate);
    return () => window.removeEventListener("hashchange", navigate);
  }, []);

  const register = screen === "#signup";
  return (
    <>
      {screen === "student" ? <Student /> : (
        <main id="app">
          {screen === null ? "Loading…" : (
            <div className={register ? "auth signup" : "auth"}>
              <section>
                <div className="brand"><i />StudyHelp</div>
                {screen === "#verify" ? <VerifyEmail /> : register || screen === "#login" ? <AuthForm key={screen} register={register} /> : <Landing />}
              </section>
              <div className="art" />
            </div>
          )}
        </main>
      )}
      <dialog id="dialog" />
      <div id="error" role="alert" hidden />
    </>
  );
}
