import { z } from 'zod';
import { sanitizeText } from '@/lib/sanitize';

/**
 * Plan 7 (M-8): profile updates are validated and only the profile fields are returned.
 * - name: plain text, 1–100 characters after cleaning.
 * - avatar: an image the site itself stores or shows (UploadThing, Clerk) or a bundled /assets/ image.
 */
const AVATAR_HOSTS = [/^utfs\.io$/, /\.ufs\.sh$/, /^img\.clerk\.com$/, /\.clerk\.com$/];

export function isAllowedAvatarUrl(value: string): boolean {
  if (/^\/assets\/[\w./-]+\.(png|jpe?g|webp|gif|svg)$/i.test(value) && !value.includes('..')) return true;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && AVATAR_HOSTS.some((h) => h.test(url.hostname));
  } catch {
    return false;
  }
}

export const ProfileUpdateSchema = z
  .object({
    name: z
      .string()
      .transform((v) => sanitizeText(v, { singleLine: true }))
      .pipe(z.string().min(1, 'Name cannot be empty').max(100, 'Name is too long'))
      .optional(),
    avatar: z
      .string()
      .trim()
      .max(500)
      .refine(isAllowedAvatarUrl, 'Avatar must be an uploaded or account image')
      .optional(),
  })
  .strict()
  .refine((d) => d.name !== undefined || d.avatar !== undefined, 'Nothing to update');
