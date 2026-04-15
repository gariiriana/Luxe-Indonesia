/**
 * copyText — robust clipboard copy dengan fallback execCommand
 * Bekerja di semua browser dan environment (HTTP, HTTPS, iframe, preview).
 */
export function copyText(text: string): boolean {
  // 1. Modern Clipboard API (butuh HTTPS / secure context)
  if (typeof navigator !== "undefined" && navigator.clipboard && window.isSecureContext) {
    navigator.clipboard.writeText(text).catch(() => {
      // jika modern API gagal, gunakan fallback
      legacyCopy(text);
    });
    return true;
  }

  // 2. Fallback: textarea + execCommand (bekerja di HTTP & semua konteks)
  return legacyCopy(text);
}

function legacyCopy(text: string): boolean {
  try {
    const el = document.createElement("textarea");
    el.value = text;
    // Sembunyikan textarea dari layar
    el.style.cssText =
      "position:fixed;top:0;left:0;width:1px;height:1px;opacity:0;pointer-events:none;";
    document.body.appendChild(el);
    el.focus();
    el.select();
    el.setSelectionRange(0, el.value.length); // untuk mobile
    const ok = document.execCommand("copy");
    document.body.removeChild(el);
    return ok;
  } catch {
    return false;
  }
}
