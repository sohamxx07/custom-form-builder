/**
 * Build the absolute public URL for a published CloudForms form using the active browser origin.
 * Returns an empty string if neither publicPath nor slug is present.
 */
export function getPublicFormPath(form) {
  if (!form) return '';
  if (typeof form.publicPath === 'string' && form.publicPath.trim()) {
    return form.publicPath.startsWith('/') ? form.publicPath.trim() : `/${form.publicPath.trim()}`;
  }
  if (typeof form.slug === 'string' && form.slug.trim()) {
    return `/public/forms/${form.slug.trim()}`;
  }
  return '';
}

export function getPublicFormUrl(form) {
  const path = getPublicFormPath(form);
  if (!path) return '';
  const origin = typeof window !== 'undefined' && window.location?.origin ? window.location.origin : '';
  return origin ? `${origin}${path}` : path;
}

export async function copyTextToClipboard(text) {
  if (!text) return false;
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback below
    }
  }
  if (typeof document !== 'undefined') {
    try {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      const copied = document.execCommand('copy');
      document.body.removeChild(textarea);
      return copied;
    } catch {
      return false;
    }
  }
  return false;
}
