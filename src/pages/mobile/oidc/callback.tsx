import Head from "next/head";
import { useEffect } from "react";

export default function MobileCallback() {
  useEffect(() => {
    window.history.replaceState(null, "", "/mobile/oidc/callback");
  }, []);
  return <main style={{ maxWidth: 480, margin: "12vh auto", padding: 24, color: "#17263b" }}>
    <Head><title>Return to Plutus App</title><meta name="referrer" content="no-referrer" /></Head>
    <h1>Return to Plutus App</h1>
    <p>Open the installed Plutus App and start sign-in again. Check that Android supports opening links for plutus.nyxordinal.dev.</p>
  </main>;
}
