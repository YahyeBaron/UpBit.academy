/**
 * Search tRPC Router — Meilisearch-backed course search
 */
import { createTRPCRouter, publicProcedure } from '../server';
import { searchCourses } from '@/lib/search/indexer';
import { searchInputSchema } from '@/lib/search/params';

export const searchRouter = createTRPCRouter({
  /** Full-text search across course title, description, instructor, tags */
  courses: publicProcedure
    .input(searchInputSchema) // plan 3.3 (N-4): level from the enum; limit 1-50, offset >= 0
    .query(async ({ input }) => {
      return searchCourses({
        query: input.q,
        level: input.level,
        maxPrice: input.maxPrice,
        limit: input.limit,
        offset: input.offset,
      });
    }),
});
