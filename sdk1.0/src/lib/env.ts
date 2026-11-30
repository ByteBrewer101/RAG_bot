const PUBLIC_KEY_ENV_VARS = ["NEXT_PUBLIC_CONVOX_PUBLIC_KEY", "CONVOX_PUBLIC_KEY"] as const;

export function resolvePublicKey(explicit?: string): string | undefined {
  if (explicit && explicit.trim()) return explicit.trim();

  // Safe best-effort env lookup for common React/Next setups.
  try {
    const env = (globalThis as typeof globalThis & {
      process?: { env?: Record<string, string | undefined> };
    }).process?.env;
    if (!env) return undefined;
    for (const key of PUBLIC_KEY_ENV_VARS) {
      const value = env[key];
      if (typeof value === "string" && value.trim()) return value.trim();
    }
  } catch {
    // Ignore env access errors in constrained runtimes.
  }

  return undefined;
}

export function missingPublicKeyMessage() {
  return "ConvoxSDK: Missing public key. Pass `publicKey` to <ConvoxProvider /> or <ChatWidget />, or set NEXT_PUBLIC_CONVOX_PUBLIC_KEY.";
}
