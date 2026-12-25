import { useState, FormEvent } from "react";
import { useRouter } from "next/router";
import { ssoOrigin, ssoRequest } from "./sso";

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
  return <main className="min-h-screen flex items-center justify-center p-4">
    <section className="bg-white rounded-lg shadow-lg p-8 w-full max-w-md">
      <h1 className="text-2xl font-bold mb-4">Sign in to Plutus</h1>
      {router.query.sso === "failed" && <p role="alert">Sign-in failed. Please try again.</p>}
      {router.query.sso === "complete" ? <>
        <p className="mb-4">Connect your Plutus account. Link your existing account to keep your financial records.</p>
        <button className="mb-4 underline" onClick={() => setLink(!link)}>
          {link ? "Create a new profile" : "Link an existing account"}
        </button>
        <form onSubmit={setup} className="flex flex-col gap-3">
          {link ? <>
            <input className="border p-2" type="email" required placeholder="Existing email" value={email} onChange={e => setEmail(e.target.value)} />
            <input className="border p-2" type="password" required placeholder="Existing password" value={password} onChange={e => setPassword(e.target.value)} />
          </> : <input className="border p-2" required maxLength={100} placeholder="Name" value={name} onChange={e => setName(e.target.value)} />}
          <button disabled={busy} className="bg-blue-600 text-white p-2 rounded">Connect account</button>
        </form>
      </> : <a className="bg-blue-600 text-white p-2 rounded inline-block" href={ssoOrigin + "/api/auth/start"}>Sign in with Nyxordinal</a>}
      {error && <p role="alert" className="text-red-600">{error}</p>}
    </section>
  </main>;
}
