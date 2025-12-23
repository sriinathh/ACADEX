// Utility to validate image src values before rendering
// Returns true for valid http/https URLs and for well-formed data: base64 images
export default function isValidSrc(src) {
  if (!src) return false;
  // quick reject of the exact broken pattern seen in logs
  if (src === 'data:;base64,=') return false;

  // If data URL, validate base64 part exists and looks reasonable
  if (src.startsWith('data:')) {
    // matches data:<mediatype>;base64,<payload>
    const m = src.match(/^data:([\w/+.-]+\/[\w.+-]+)?;base64,([A-Za-z0-9+/]+=*)$/);
    return !!m;
  }

  // For normal URLs, try constructing URL object
  try {
    // allow relative paths too (they will not throw)
    new URL(src, window.location.origin);
    return true;
  } catch (e) {
    return false;
  }
}
