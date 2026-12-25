import { useState, FormEvent } from "react";
import { useRouter } from "next/router";
import { ssoOrigin, ssoRequest } from "./sso";
import styles from "./SSOLogin.module.css";

export default function SSOLogin() {
  const router = useRouter();
  const [link, setLink] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const setup = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    try {
      await ssoRequest("setup", { action: link ? "link" : "create", email, password, name });
      window.location.replace("/dashboard");
    } catch (err) {
      setError((err as Error).message);
    } finally { setBusy(false); }
  };
  return <main className={styles.page}>
    <section className={styles.card} aria-labelledby="sso-title">
      <div className={styles.brand}>Plutus</div>
      <h1 id="sso-title">Sign in to Plutus</h1>
      {router.query.sso === "failed" && <p role="alert" className={styles.error}>Sign-in failed. Please try again.</p>}
      {router.query.sso === "complete" ? <>
        <p>Connect your Plutus account. Link your existing account to keep your financial records.</p>
        <button type="button" className={styles.switch} onClick={() => setLink(!link)}>
          {link ? "Create a new profile" : "Link an existing account"}
        </button>
        <form onSubmit={setup} className={styles.form}>
          {link ? <>
            <label>Existing email<input type="email" required value={email} onChange={e => setEmail(e.target.value)} /></label>
            <label>Existing password<input type="password" autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} /></label>
            <small>Leave blank only for an SSO-created account with the same verified email.</small>
          </> : <label>Name<input required maxLength={100} value={name} onChange={e => setName(e.target.value)} /></label>}
          <button disabled={busy} className={styles.primary}>Connect account</button>
        </form>
      </> : <>
        <p>Continue with your Nyxordinal account to access your finances.</p>
        <a className={styles.primary} href={ssoOrigin + "/api/auth/start"}>Sign in with Nyxordinal</a>
      </>}
      {error && <p role="alert" className={styles.error}>{error}</p>}
    </section>
  </main>;
}
