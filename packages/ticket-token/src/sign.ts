import { ed25519 } from '@noble/curves/ed25519';
import { canonicalCredential, fromBase64, toBase64 } from './encoding';
import type { SignedCredential, TicketCredential } from './types';

/** Server side: sign a credential with the FairSeat Ed25519 private key (base64, 32 bytes). */
export function signCredential(credential: TicketCredential, privateKeyB64: string): SignedCredential {
  const sig = ed25519.sign(canonicalCredential(credential), fromBase64(privateKeyB64));
  return { credential, serverSignature: toBase64(sig) };
}
