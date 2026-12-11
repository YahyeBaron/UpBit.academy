import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import {
  requireAuthUser,
  requireCourseAccess,
  requireCourseManager,
  assertCanManageCourse,
  validateLessonRelationship,
  handleApiError,
  badRequestResponse,
  notFoundResponse,
  forbiddenResponse,
} from '@/lib/auth-policy';
import { logger } from '@/lib/logger';
import { sanitizeText } from '@/lib/sanitize';
import { isVideoResource } from '@/lib/courses/resources';
import { getCourseViewer } from '@/lib/courses/session-viewer';

// ─────────────────────────────────────────────────────────────
// Constants
// ─────────────────────────────────────────────────────────────

const MAX_FILE_SIZE_BYTES = 50 * 1024 * 1024; // 50 MB hard limit

const ALLOWED_MIME_TYPES = new Set([
  // Documents
  'application/pdf',
  'application/zip',
  'application/x-zip-compressed',
  'application/x-tar',
  'application/gzip',
  // Text / Code
  'text/plain',
  'text/html',
  'text/css',
  'text/javascript',
  'application/json',
  'application/xml',
  // Images
  'image/png',
  'image/jpeg',
  'image/gif',
  'image/webp',
  'image/svg+xml',
  // Office documents
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  // Fallback
  'application/octet-stream',
]);

/**
 * Sanitizes a display filename for safe rendering.
 * Strips null bytes, path traversal, and control characters.
 */
function sanitizeFilename(raw: string): string {
  return raw
    .replace(/\0/g, '')
    .replace(/\.\./g, '')
    .replace(/[/\\]/g, '')
    .trim()
    .slice(0, 255);
}

// ─────────────────────────────────────────────
// GET /api/resources?courseId=x&lessonId=y
// Returns resource metadata for enrolled users.
// Resource URLs are returned as-is (UploadThing CDN URLs).
// Private resources are gated behind enrollment check.
// ─────────────────────────────────────────────
export async function GET(req: NextRequest) {
  try {
    // Staff (admin-panel login or ADMIN/INSTRUCTOR) see every course's resources; students need
    // access to the course (plan 3.5: the admin editor works with an admin-panel login alone).
    const viewer = await getCourseViewer();

    const { searchParams } = new URL(req.url);
    const courseId = searchParams.get('courseId');
    const lessonId = searchParams.get('lessonId');

    if (!courseId) {
      return badRequestResponse('Missing required courseId parameter');
    }

    if (!viewer.isStaff) {
      const dbUser = await requireAuthUser();
      await requireCourseAccess(dbUser.id, dbUser.role, courseId);
    }

    if (lessonId) {
      await validateLessonRelationship(courseId, lessonId);
    }

    if (!process.env.DATABASE_URL) {
      return NextResponse.json({ resources: [] });
    }

    const resources = await prisma.uploadedFile.findMany({
      where: {
        courseId,
        ...(lessonId ? { lessonId } : {}),
      },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        name: true,
        url: true,
        size: true,
        type: true,
        createdAt: true,
        lessonId: true,
        courseId: true,
        // Deliberately exclude `key` and `uploadedBy` from client response
      },
    });

    return NextResponse.json({ resources });
  } catch (error) {
    return handleApiError(error);
  }
}

// ─────────────────────────────────────────────
// POST /api/resources
// Save uploaded resource metadata.
// Staff only (admin-panel login, ADMIN or INSTRUCTOR) who may manage the course.
// ─────────────────────────────────────────────
export async function POST(req: NextRequest) {
  try {
    const manager = await requireCourseManager();

    const body = await req.json().catch(() => null);
    if (!body) return badRequestResponse('Invalid JSON payload');

    const { courseId, lessonId, key, url, name, size, type } = body;

    // Required field validation
    if (!url || !name || !courseId || !key) {
      return badRequestResponse('Missing required fields: courseId, url, key, and name are required');
    }

    // MIME type validation
    const mimeType = (typeof type === 'string' && type ? type : 'application/octet-stream').toLowerCase();
    if (typeof name === 'string' && isVideoResource(name, mimeType)) {
      logger.warn('Resource upload rejected: video file', { mimeType, courseId });
      return badRequestResponse('Video files cannot be course resources. Lesson videos stream from Mux.');
    }
    if (!ALLOWED_MIME_TYPES.has(mimeType)) {
      logger.warn('Resource upload rejected: unsupported MIME type', { mimeType, courseId });
      return badRequestResponse(`File type '${mimeType}' is not permitted for course resources`);
    }

    // File size validation
    const fileSize = typeof size === 'number' ? size : 0;
    if (fileSize > MAX_FILE_SIZE_BYTES) {
      return badRequestResponse(`File size exceeds the ${MAX_FILE_SIZE_BYTES / (1024 * 1024)} MB limit`);
    }

    // Filename sanitization
    const safeName = sanitizeFilename(sanitizeText(name, { singleLine: true }));
    if (!safeName || safeName.length < 1) {
      return badRequestResponse('Invalid or empty filename provided');
    }

    // The manager must be allowed to change this course; the lesson must belong to it.
    await assertCanManageCourse(manager, courseId);
    if (lessonId) {
      await validateLessonRelationship(courseId, lessonId);
    }

    if (!process.env.DATABASE_URL) {
      return NextResponse.json(
        {
          resource: {
            id: key,
            courseId,
            lessonId: lessonId || null,
            key,
            url,
            name: safeName,
            size: fileSize,
            type: mimeType,
            createdAt: new Date().toISOString(),
          },
        },
        { status: 201 }
      );
    }

    const resource = await prisma.uploadedFile.upsert({
      where: { key },
      update: {
        courseId,
        lessonId: lessonId || undefined,
        name: safeName,
        size: fileSize,
        type: mimeType,
      },
      create: {
        courseId,
        lessonId: lessonId || undefined,
        key,
        url,
        name: safeName,
        size: fileSize,
        type: mimeType,
        uploadedBy: manager.uploadedBy,
        userId: manager.userId,
      },
    });

    logger.info('Resource uploaded', { courseId, lessonId, name: safeName, uploadedBy: manager.uploadedBy });

    return NextResponse.json({ resource }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}

// ─────────────────────────────────────────────
// DELETE /api/resources
// Delete an uploaded resource.
// Requires: resource ID + courseId (never by ID alone).
// Staff only (admin-panel login, ADMIN or INSTRUCTOR) who may manage the course.
// ─────────────────────────────────────────────
export async function DELETE(req: NextRequest) {
  try {
    const manager = await requireCourseManager();

    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    const courseId = searchParams.get('courseId');

    if (!id) return badRequestResponse('Missing resource ID parameter');
    if (!courseId) return badRequestResponse('Missing courseId parameter — deletion requires course context');

    if (!process.env.DATABASE_URL) {
      return NextResponse.json({ message: 'Resource deleted' });
    }

    // Fetch and validate: the resource must belong to the specified course
    const existingFile = await prisma.uploadedFile.findUnique({
      where: { id },
    });

    if (!existingFile) {
      return notFoundResponse('Resource file not found');
    }

    // Verify the resource actually belongs to the courseId in the request
    if (existingFile.courseId !== courseId) {
      logger.warn('Resource deletion rejected: course mismatch', {
        resourceId: id,
        requestedCourseId: courseId,
        actualCourseId: existingFile.courseId,
        requestedBy: manager.uploadedBy,
      });
      return forbiddenResponse('Resource does not belong to the specified course');
    }
    await assertCanManageCourse(manager, courseId);

    await prisma.uploadedFile.delete({
      where: { id },
    });

    logger.info('Resource deleted', { resourceId: id, courseId, deletedBy: manager.uploadedBy });

    return NextResponse.json({ message: 'Resource deleted successfully' });
  } catch (error) {
    return handleApiError(error);
  }
}
