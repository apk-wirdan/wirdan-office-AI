import { createRemoteJWKSet, jwtVerify } from "jose";
import type { Env } from "./env";
import { ApiError } from "./errors";

const JWKS = createRemoteJWKSet(
  new URL("https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com"),
);

export interface User { id: string; email: string; name: string | null }

/** Memeriksa ID token Firebase: tanda tangan, penerbit, proyek, masa berlaku, dan cara masuk. */
export async function authenticate(req: Request, env: Env): Promise<User> {
  const token = req.headers.get("authorization")?.match(/^Bearer (.+)$/)?.[1];
  if (!token) throw new ApiError(401, "unauthenticated", "Silakan masuk dulu");
  let claims;
  try {
    ({ payload: claims } = await jwtVerify(token, JWKS, {
      algorithms: ["RS256"],
      issuer: `https://securetoken.google.com/${env.FIREBASE_PROJECT_ID}`,
      audience: env.FIREBASE_PROJECT_ID,
      requiredClaims: ["sub", "exp", "iat"],
    }));
  } catch {
    throw new ApiError(401, "unauthenticated", "Sesi tidak berlaku. Silakan masuk lagi");
  }
  const provider = (claims.firebase as { sign_in_provider?: string } | undefined)?.sign_in_provider;
  const email = typeof claims.email === "string" ? claims.email.toLowerCase() : "";
  if (!claims.sub || !email || claims.email_verified !== true || provider !== "google.com")
    throw new ApiError(403, "not_allowed", "Gunakan akun Google yang terverifikasi");

  // Tertutup secara bawaan: tanpa ALLOWED_EMAILS, tidak ada yang bisa masuk.
  const allowed = (env.ALLOWED_EMAILS ?? "").split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
  if (!allowed.some((a) => a === email || (a.startsWith("@") && email.endsWith(a))))
    throw new ApiError(403, "not_allowed", "Akun ini belum terdaftar");
  return { id: claims.sub, email, name: typeof claims.name === "string" ? claims.name : null };
}
