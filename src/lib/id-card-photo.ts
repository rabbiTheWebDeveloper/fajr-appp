/**
 * The photo on the teacher and student ID cards, as the website's components/IDCardPhoto does it.
 *
 * The card's photo window is 320×250 (32:25), the top of a 320×520 card, and exports are drawn larger, so the
 * window needs a 640×500 image. Photos are uploaded in any shape, and a plain top-anchored crop cuts the face off
 * when a photo has space above the head. For Cloudinary photos Cloudinary is asked for a 640×500 crop centred on
 * the detected face (a centre crop when there is no face). Other addresses are used unchanged. If the crop cannot
 * load (e.g. the Cloudinary account allows only pre-approved transformations), the original photo is used.
 */

const CLOUDINARY_UPLOAD = "/image/upload/";

/** The face-centred 640×500 crop of a Cloudinary photo; any other address unchanged */
export function idCardPhotoUrl(url: string): string {
  const at = url.indexOf(CLOUDINARY_UPLOAD);
  if (!url.startsWith("https://res.cloudinary.com/") || at === -1) return url;
  const head = url.slice(0, at + CLOUDINARY_UPLOAD.length);
  return `${head}c_fill,g_face,w_640,h_500,q_auto/${url.slice(head.length)}`;
}

const checked = new Map<string, boolean>();

/**
 * For an exported card (a PDF page cannot fall back by itself): the cropped photo when it can be fetched,
 * otherwise the original.
 */
export async function idCardPhotoForExport(url: string): Promise<string> {
  if (!url) return url;
  const cropped = idCardPhotoUrl(url);
  if (cropped === url) return url;
  const known = checked.get(cropped);
  if (known !== undefined) return known ? cropped : url;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    // A plain GET: the crop is small, and Cloudinary makes it on the first request
    const reply = await fetch(cropped, { signal: controller.signal });
    const ok = reply.ok && (reply.headers.get("content-type") ?? "image/").startsWith("image/");
    checked.set(cropped, ok);
    return ok ? cropped : url;
  } catch {
    // Offline or slow: the original is the safe choice, and the next export asks again
    return url;
  } finally {
    clearTimeout(timer);
  }
}

/** The photo rules shown by the "ID Card Photo Guide" button */
export const ID_CARD_PHOTO_GUIDE: { label: string; text: string }[] = [
  { label: "Card photo area", text: "320 × 250 px (wide, 32:25), head and shoulders" },
  { label: "Upload size", text: "At least 640 × 640 px, square or portrait (3:4)" },
  { label: "File", text: "JPG, PNG or WebP, under 10 MB" },
  { label: "Framing", text: "Face straight to camera, head and shoulders in view, a little space above the head" },
  { label: "Background", text: "Plain and light, good even light, no filters or sunglasses" },
];
