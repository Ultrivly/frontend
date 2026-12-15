/**
 * Passkey ceremonies. The backend (webauthn-rs) sends options as JSON with
 * base64url-encoded binary fields and accepts the browser's JSON encoding of
 * the resulting credential, which is what PublicKeyCredential's JSON helpers
 * produce. Browsers that lack those helpers fall back to manual decoding.
 */

type Json = Record<string, unknown>;

function fromB64url(value: string): ArrayBuffer {
  const b64 = value.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(value.length / 4) * 4, "=");
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes.buffer;
}

function toB64url(buffer: ArrayBuffer | null | undefined): string | undefined {
  if (!buffer) return undefined;
  const bytes = new Uint8Array(buffer);
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

const PKC = typeof window === "undefined" ? undefined : (window.PublicKeyCredential as unknown as {
  parseCreationOptionsFromJSON?: (o: Json) => PublicKeyCredentialCreationOptions;
  parseRequestOptionsFromJSON?: (o: Json) => PublicKeyCredentialRequestOptions;
} | undefined);

export function passkeysSupported() {
  return typeof window !== "undefined" && "PublicKeyCredential" in window;
}

function decodeCreation(o: Json): PublicKeyCredentialCreationOptions {
  if (PKC?.parseCreationOptionsFromJSON) return PKC.parseCreationOptionsFromJSON(o);
  const user = o.user as Json;
  return {
    ...(o as unknown as PublicKeyCredentialCreationOptions),
    challenge: fromB64url(o.challenge as string),
    user: { ...(user as unknown as PublicKeyCredentialUserEntity), id: fromB64url(user.id as string) },
    excludeCredentials: ((o.excludeCredentials as Json[]) ?? []).map((c) => ({
      ...(c as unknown as PublicKeyCredentialDescriptor),
      id: fromB64url(c.id as string),
    })),
  };
}

function decodeRequest(o: Json): PublicKeyCredentialRequestOptions {
  if (PKC?.parseRequestOptionsFromJSON) return PKC.parseRequestOptionsFromJSON(o);
  return {
    ...(o as unknown as PublicKeyCredentialRequestOptions),
    challenge: fromB64url(o.challenge as string),
    allowCredentials: ((o.allowCredentials as Json[]) ?? []).map((c) => ({
      ...(c as unknown as PublicKeyCredentialDescriptor),
      id: fromB64url(c.id as string),
    })),
  };
}

function encode(credential: PublicKeyCredential): Json {
  const withJson = credential as PublicKeyCredential & { toJSON?: () => Json };
  if (typeof withJson.toJSON === "function") return withJson.toJSON();
  const r = credential.response as AuthenticatorAttestationResponse & AuthenticatorAssertionResponse;
  return {
    id: credential.id,
    rawId: toB64url(credential.rawId),
    type: credential.type,
    extensions: credential.getClientExtensionResults(),
    response: {
      clientDataJSON: toB64url(r.clientDataJSON),
      attestationObject: toB64url(r.attestationObject),
      authenticatorData: toB64url(r.authenticatorData),
      signature: toB64url(r.signature),
      userHandle: toB64url(r.userHandle),
    },
  };
}

/** Registers a new passkey. `options` is the backend's { publicKey } object. */
export async function createPasskey(options: { publicKey: Json }) {
  const credential = (await navigator.credentials.create({ publicKey: decodeCreation(options.publicKey) })) as
    | PublicKeyCredential
    | null;
  if (!credential) throw new Error("Passkey setup was cancelled.");
  return encode(credential);
}

/** Signs in with an existing passkey. */
export async function getPasskey(options: { publicKey: Json }) {
  const credential = (await navigator.credentials.get({ publicKey: decodeRequest(options.publicKey) })) as
    | PublicKeyCredential
    | null;
  if (!credential) throw new Error("Passkey sign-in was cancelled.");
  return encode(credential);
}

export function passkeyErrorMessage(error: unknown) {
  if (error instanceof DOMException && error.name === "NotAllowedError")
    return "The passkey prompt was closed or timed out.";
  if (error instanceof DOMException && error.name === "InvalidStateError")
    return "This device already has a passkey for your account.";
  return null;
}
