const PUBLIC_KEY_ENV_VARS = ["NEXT_PUBLIC_CONVOX_PUBLIC_KEY", "CONVOX_PUBLIC_KEY"] as const;
const API_URL_ENV_VARS = ["NEXT_PUBLIC_CONVOX_API_URL", "CONVOX_API_URL"] as const;

function readEnv(name: string): string | undefined {
  try {
    const env = (globalThis as typeof globalThis & {
      process?: { env?: Record<string, string | undefined> };
    }).process?.env;
    const value = env?.[name];
    return typeof value === "string" && value.trim() ? value.trim() : undefined;
  } catch {
    return undefined;
  }
}

export function resolvePublicKey(explicit?: string): string | undefined {
  if (explicit && explicit.trim()) return explicit.trim();

  for (const key of PUBLIC_KEY_ENV_VARS) {
    const value = readEnv(key);
    if (value) return value;
  }

  return undefined;
}

export function resolveApiUrl(explicit?: string): string | undefined {
  if (explicit && explicit.trim()) return explicit.trim().replace(/\/$/, "");

  for (const key of API_URL_ENV_VARS) {
    const value = readEnv(key);
    if (value) return value.replace(/\/$/, "");
  }

  return undefined;
}

export function missingPublicKeyMessage() {
  return "ConvoxSDK: Missing public key. Pass `publicKey` to <ConvoxProvider /> or <ChatWidget />, or set NEXT_PUBLIC_CONVOX_PUBLIC_KEY.";
}

export function missingApiUrlMessage() {
  return "ConvoxSDK: Missing API URL. Pass `apiUrl` to <ConvoxProvider /> or <ChatWidget />, or set NEXT_PUBLIC_CONVOX_API_URL.";
}
