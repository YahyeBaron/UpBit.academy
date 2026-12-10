import { NextResponse } from 'next/server';
import { getCoursesAsync } from '@/lib/db-data';

export async function GET() {
  try {
    const courses = await getCoursesAsync();
    return NextResponse.json({ courses });
  } catch (error) {
    console.error('Error in /api/courses:', error);
    return NextResponse.json(
      { error: 'Failed to fetch courses' },
      { status: 500 }
    );
  }
}
