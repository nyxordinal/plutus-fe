export const ssoEnabled = process.env.NEXT_PUBLIC_ALETHEIA_ENABLED === "true";
export const ssoOrigin = (process.env.NEXT_PUBLIC_ALETHEIA_API_ORIGIN || "").replace(/\/$/, "");

export async function ssoRequest(path: string, body?: object) {
  const response = await fetch(ssoOrigin + "/api/auth/" + path, {
    method: body ? "POST" : "GET",
    credentials: "include",
    cache: "no-store",
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!response.ok) throw new Error("Could not connect your account. Please sign in again.");
  return response.status === 204 ? null : response.json();
}
