import { HttpError } from './http';

const TYPES: Record<string, (b: Buffer) => boolean> = {
  'image/jpeg': (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  'image/png': (b) => b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
  'image/webp': (b) => b.subarray(0, 4).toString('latin1') === 'RIFF' && b.subarray(8, 12).toString('latin1') === 'WEBP',
};

export function decodePhoto(data: string) {
  const m = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(data);
  if (!m) throw new HttpError(400, 'Please choose a JPG, PNG or WebP photo.', 'bad_photo');
  const buf = Buffer.from(m[2], 'base64');
  if (buf.length > 400_000) throw new HttpError(413, 'That photo is too large. Please choose a smaller one.', 'too_large');
  if (!TYPES[m[1]](buf)) throw new HttpError(400, 'That file is not a valid photo.', 'bad_photo');
  return { type: m[1], data: buf };
}
