import { NextRequest, NextResponse } from 'next/server';
import { searchCourses } from '@/lib/search/indexer';
import { parseSearchQuery } from '@/lib/search/params';

export async function GET(request: NextRequest) {
  // Plan 3.3 (N-4): level from the enum, limit clamped to 1-50, offset to >= 0;
  // non-numeric numbers and unknown levels are a 400, not a 500 or a filter injection.
  const parsed = parseSearchQuery(new URL(request.url).searchParams);
  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.error }, { status: 400 });
  }

  try {
    const { q, level, maxPrice, limit, offset } = parsed.params;
    const result = await searchCourses({ query: q, level, maxPrice, limit, offset });

    return NextResponse.json(result, {
      headers: {
        'Cache-Control': 'public, s-maxage=30, stale-while-revalidate=60',
      },
    });
  } catch (error) {
    console.error('Error in /api/search:', error);
    return NextResponse.json(
      { error: 'Failed to search courses' },
      { status: 500 }
    );
  }
}
