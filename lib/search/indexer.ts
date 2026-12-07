import { prisma } from '@/lib/prisma';
import { getMeilisearchClient, COURSES_INDEX } from './client';
import { publicCourseWhere, isPublicCourse } from '@/lib/courses/visibility';
import { searchInputSchema } from './params';
import type {
  CourseSearchDocument,
  SearchCoursesParams,
  SearchCoursesResponse,
} from './types';

/**
 * Configure Meilisearch index settings:
 * - Searchable attributes: title, description, instructorName, category, tags
 * - Filterable attributes: level, price, category
 * - Ranking rules: standard relevance ranking
 */
export async function configureIndex() {
  try {
    const client = getMeilisearchClient();
    const index = client.index<CourseSearchDocument>(COURSES_INDEX);

    await index.updateSearchableAttributes([
      'title',
      'tags',
      'category',
      'instructorName',
      'description',
    ]);

    await index.updateFilterableAttributes(['level', 'price', 'category']);

    return true;
  } catch (error) {
    console.warn('⚠️ Unable to configure Meilisearch index:', error);
    return false;
  }
}

/**
 * Add or update courses in Meilisearch
 */
export async function indexCourses(docs: CourseSearchDocument[]) {
  if (docs.length === 0) return;
  const client = getMeilisearchClient();
  const index = client.index<CourseSearchDocument>(COURSES_INDEX);
  return await index.addDocuments(docs, { primaryKey: 'id' });
}

/**
 * Remove courses from Meilisearch
 */
export async function deleteFromIndex(slugs: string[]) {
  if (slugs.length === 0) return;
  const client = getMeilisearchClient();
  const index = client.index(COURSES_INDEX);
  return await index.deleteDocuments(slugs);
}

type CourseWithInstructor = Awaited<ReturnType<typeof prisma.course.findMany<{ include: { instructor: true } }>>>[number];

export function toSearchDocument(c: CourseWithInstructor): CourseSearchDocument {
  return {
    id: c.slug,
    slug: c.slug,
    title: c.title,
    description: c.description || c.tagline || '',
    instructorName: c.instructor?.name || 'Instructor',
    category: c.category,
    level: c.level,
    price: Number(c.price),
    tags: c.tags || [],
    thumbnail: c.image,
  };
}

/** The part of a Meilisearch index this module uses (injectable for tests). */
export type CourseIndex = {
  addDocuments(docs: CourseSearchDocument[], options?: { primaryKey?: string }): Promise<unknown>;
  deleteDocuments(ids: string[]): Promise<unknown>;
  search(query: string, options: { limit: number; offset: number; filter?: string }): Promise<{
    hits: CourseSearchDocument[];
    estimatedTotalHits?: number;
    processingTimeMs?: number;
  }>;
};
const defaultIndex = (): CourseIndex =>
  getMeilisearchClient().index<CourseSearchDocument>(COURSES_INDEX) as unknown as CourseIndex;

/**
 * Plan 3.3 (N-4): after a course is created, edited, published, unpublished, deleted or
 * restored, put it in the index if it is public and take it out otherwise.
 * Never throws: an unreachable search server must not fail the admin save.
 */
export async function syncCourseInSearchIndex(
  slug: string,
  index: () => CourseIndex = defaultIndex
): Promise<{ action: 'indexed' | 'removed'; ok: boolean; error?: string }> {
  let action: 'indexed' | 'removed' = 'removed';
  try {
    const course = await prisma.course.findUnique({ where: { slug }, include: { instructor: true } });
    if (course && isPublicCourse(course)) {
      action = 'indexed';
      await index().addDocuments([toSearchDocument(course)], { primaryKey: 'id' });
    } else {
      await index().deleteDocuments([slug]);
    }
    return { action, ok: true };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    console.warn(`⚠️ Search index update for ${slug} failed (${action}):`, message);
    return { action, ok: false, error: message };
  }
}

/**
 * Sync all courses from Postgres/Prisma into Meilisearch: public courses are indexed, and
 * drafts and deleted courses are removed (including any indexed before plan 3.3).
 */
export async function syncAllCourses(index: () => CourseIndex = defaultIndex) {
  const courses = await prisma.course.findMany({
    where: publicCourseWhere,
    include: {
      instructor: true,
    },
  });
  const hidden = await prisma.course.findMany({
    where: { NOT: publicCourseWhere },
    select: { slug: true },
  });

  const documents: CourseSearchDocument[] = courses.map(toSearchDocument);

  try {
    if (index === defaultIndex) await configureIndex();
    const result = documents.length ? await index().addDocuments(documents, { primaryKey: 'id' }) : undefined;
    if (hidden.length) await index().deleteDocuments(hidden.map((c) => c.slug));
    return {
      success: true,
      syncedCount: documents.length,
      removedCount: hidden.length,
      task: result,
    };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    console.error('❌ Meilisearch sync error:', message);
    return {
      success: false,
      syncedCount: 0,
      error: message,
    };
  }
}

/**
 * Search courses with graceful database fallback if Meilisearch service is unreachable
 */
export class SearchParamsError extends Error {}

export async function searchCourses(
  params: SearchCoursesParams,
  getIndex: () => CourseIndex = defaultIndex
): Promise<SearchCoursesResponse> {
  const startTime = Date.now();
  // Plan 3.3 (N-4): validate again here, whatever the caller did. level comes from the enum, so
  // it cannot break out of the filter string; limit is clamped to 1-50 and offset to >= 0.
  const parsed = searchInputSchema.safeParse({
    q: params.query ?? '',
    level: params.level || undefined,
    maxPrice: params.maxPrice,
    limit: params.limit,
    offset: params.offset,
  });
  if (!parsed.success) throw new SearchParamsError(parsed.error.issues[0]?.message ?? 'Invalid search parameters');
  const { q: query, level, maxPrice, limit, offset } = parsed.data;

  try {
    const index = getIndex();

    const filter: string[] = [];
    if (level) {
      filter.push(`level = ${JSON.stringify(level)}`);
    }
    if (typeof maxPrice === 'number') {
      filter.push(`price <= ${maxPrice}`);
    }

    const searchResults = await index.search(query, {
      limit,
      offset,
      filter: filter.length > 0 ? filter.join(' AND ') : undefined,
    });

    // The index can hold courses hidden since its last sync: serve only hits that are public now.
    const hitSlugs = searchResults.hits.map((h) => h.slug);
    const publicSlugs = hitSlugs.length
      ? new Set(
          (await prisma.course.findMany({ where: { slug: { in: hitSlugs }, ...publicCourseWhere }, select: { slug: true } })).map((c) => c.slug)
        )
      : new Set<string>();
    const hits = searchResults.hits.filter((h) => publicSlugs.has(h.slug));
    const dropped = searchResults.hits.length - hits.length;

    return {
      hits,
      totalHits: Math.max(0, (searchResults.estimatedTotalHits ?? searchResults.hits.length) - dropped),
      processingTimeMs: searchResults.processingTimeMs ?? (Date.now() - startTime),
      query,
    };
  } catch (error) {
    // Graceful fallback to Prisma database search
    console.warn(
      '⚠️ Meilisearch query failed or unreachable, falling back to database query:',
      error instanceof Error ? error.message : error
    );

    const whereClause: Record<string, unknown> = { ...publicCourseWhere };

    if (query.trim()) {
      whereClause.OR = [
        { title: { contains: query, mode: 'insensitive' } },
        { description: { contains: query, mode: 'insensitive' } },
        { tagline: { contains: query, mode: 'insensitive' } },
        { category: { contains: query, mode: 'insensitive' } },
      ];
    }

    if (level) {
      whereClause.level = level;
    }

    if (typeof maxPrice === 'number') {
      whereClause.price = { lte: maxPrice };
    }

    const [dbCourses, total] = await Promise.all([
      prisma.course.findMany({
        where: whereClause,
        include: { instructor: true },
        skip: offset,
        take: limit,
      }),
      prisma.course.count({ where: whereClause }),
    ]);

    const hits: CourseSearchDocument[] = dbCourses.map(toSearchDocument);

    return {
      hits,
      totalHits: total,
      processingTimeMs: Date.now() - startTime,
      query,
    };
  }
}
