import { deviceMessage } from './encoding';
import type { RotatingQrPayload, SignedCredential } from './types';

export const ROTATION_SECONDS = 20;

export const currentWindow = (nowMs: number, rotationSeconds = ROTATION_SECONDS) =>
  Math.floor(nowMs / 1000 / rotationSeconds);

/** Seconds until the QR changes. */
export const secondsLeftInWindow = (nowMs: number, rotationSeconds = ROTATION_SECONDS) =>
  rotationSeconds - (Math.floor(nowMs / 1000) % rotationSeconds);

/** Browser side: produce the payload rendered as the QR. Re-run every rotation window. */
export async function buildRotatingPayload(
  signed: SignedCredential,
  signWithDeviceKey: (message: Uint8Array) => Promise<string>,
  nowMs = Date.now(),
): Promise<RotatingQrPayload> {
  const window = currentWindow(nowMs);
  const { ticketId, revision } = signed.credential;
  const deviceSignature = await signWithDeviceKey(deviceMessage(ticketId, revision, window));
  return { signed, window, deviceSignature };
}
