export type RegistrationOptionsJSON = Omit<
  PublicKeyCredentialCreationOptions,
  "challenge" | "user" | "excludeCredentials"
> & {
  challenge: string;
  user: Omit<PublicKeyCredentialCreationOptions["user"], "id"> & {
    id: string;
  };
  excludeCredentials?: Array<
    Omit<PublicKeyCredentialDescriptor, "id"> & { id: string }
  >;
};

function decodeBase64Url(value: string): ArrayBuffer {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const binary = atob(normalized.padEnd(Math.ceil(normalized.length / 4) * 4, "="));
  const buffer = new ArrayBuffer(binary.length);
  const bytes = new Uint8Array(buffer);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return buffer;
}

function encodeBase64Url(value: ArrayBuffer): string {
  const bytes = new Uint8Array(value);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

export function isWebAuthnAvailable(): boolean {
  return (
    typeof window !== "undefined" &&
    window.isSecureContext &&
    typeof window.PublicKeyCredential !== "undefined" &&
    typeof navigator.credentials?.create === "function"
  );
}

export async function createPhoneCredential(
  options: RegistrationOptionsJSON,
  signal?: AbortSignal,
): Promise<Record<string, unknown>> {
  const publicKey: PublicKeyCredentialCreationOptions = {
    ...options,
    challenge: decodeBase64Url(options.challenge),
    user: {
      ...options.user,
      id: decodeBase64Url(options.user.id),
    },
    excludeCredentials: options.excludeCredentials?.map((descriptor) => ({
      ...descriptor,
      id: decodeBase64Url(descriptor.id),
    })),
  };
  const credential = await navigator.credentials.create({ publicKey, signal });

  if (!(credential instanceof PublicKeyCredential)) {
    throw new Error("The phone did not return a passkey credential.");
  }
  if (!(credential.response instanceof AuthenticatorAttestationResponse)) {
    throw new Error("The phone returned an unsupported credential response.");
  }

  return {
    id: credential.id,
    rawId: encodeBase64Url(credential.rawId),
    type: credential.type,
    response: {
      clientDataJSON: encodeBase64Url(credential.response.clientDataJSON),
      attestationObject: encodeBase64Url(credential.response.attestationObject),
    },
    transports: credential.response.getTransports(),
    clientExtensionResults: credential.getClientExtensionResults(),
    authenticatorAttachment: credential.authenticatorAttachment,
  };
}

export function getAuthErrorMessage(error: unknown): string {
  if (error instanceof DOMException) {
    if (error.name === "NotAllowedError") {
      return "The phone check was cancelled or timed out. You can try again.";
    }
    if (error.name === "SecurityError") {
      return "Phone linking needs a secure browser connection. Open AttendFlow over HTTPS or localhost.";
    }
  }
  if (error instanceof Error) return error.message;
  return "We couldn’t link this phone. Please try again.";
}
