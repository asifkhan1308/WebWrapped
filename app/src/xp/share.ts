import { toBlob } from 'html-to-image';

export const SHARE_TEXT = 'My internet has a plot. Get yours at webwrapped.vercel.app';

/** Render a story frame to a 1080×1920 PNG. Elements marked data-nocapture are left out. */
export async function captureFrame(node: HTMLElement): Promise<Blob> {
  const w = node.offsetWidth || 360;
  const blob = await toBlob(node, {
    pixelRatio: 1080 / w,
    cacheBust: false,
    filter: (el) => !(el instanceof HTMLElement && el.dataset.nocapture !== undefined),
  });
  if (!blob) throw new Error('Could not make the image.');
  return blob;
}

export type ShareResult = 'shared' | 'downloaded' | 'copied' | 'cancelled';

/** Native share sheet where the device has one (phones, Windows, ChromeOS), otherwise a download. */
export async function shareBlob(blob: Blob, filename: string): Promise<ShareResult> {
  const file = new File([blob], filename, { type: 'image/png' });
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
  if (nav.canShare?.({ files: [file] })) {
    try {
      await nav.share({ files: [file], text: SHARE_TEXT });
      return 'shared';
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return 'cancelled';
    }
  }
  downloadBlob(blob, filename);
  return 'downloaded';
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export async function copyBlob(blob: Blob): Promise<boolean> {
  try {
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
    return true;
  } catch { return false; }
}
