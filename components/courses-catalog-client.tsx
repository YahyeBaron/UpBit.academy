'use client';

import { useState } from 'react';
import { Course } from '@/lib/data';
import { courseDuration, courseLessonCount, priceInfo } from '@/lib/course-stats';
import { COURSE_CATEGORIES } from '@/lib/course-categories';
import { groupCatalog, ledgerNumeral } from '@/lib/courses/catalog-ledger';
import CurriculumSection from '@/components/curriculum-section';
import { Search, X } from 'lucide-react';
import { Button, Chip, Input, Label, Panel, Row, Select, Tag } from '@/components/ui';

interface CoursesCatalogClientProps {
  initialCourses: Course[];
  initialTab?: 'catalog' | 'roadmap';
}

export default function CoursesCatalogClient({
  initialCourses,
  initialTab = 'catalog',
}: CoursesCatalogClientProps) {
  const [mainTab, setMainTab] = useState<'catalog' | 'roadmap'>(initialTab);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedLevel, setSelectedLevel] = useState<string>('all');

  const handleTabChange = (tab: 'catalog' | 'roadmap') => {
    setMainTab(tab);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      if (tab === 'roadmap') {
        url.searchParams.set('tab', 'roadmap');
      } else {
        url.searchParams.delete('tab');
      }
      url.searchParams.delete('category');
      window.history.replaceState({}, '', url.toString());
    }
  };

  const filteredCourses = (initialCourses || [])
    .filter((course) => {
      const matchesSearch =
        course.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        course.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (course.tags && course.tags.some((t: string) => t.toLowerCase().includes(searchQuery.toLowerCase())));

      const matchesCategory = selectedCategory === 'all' || course.category === selectedCategory;
      const matchesLevel = selectedLevel === 'all' || course.level === selectedLevel;

      return matchesSearch && matchesCategory && matchesLevel;
    });
  const groups = groupCatalog(filteredCourses);

  return (
    <div className="min-h-screen bg-page text-white selection:bg-sky selection:text-page font-sans">
      {/* Header Banner */}
      <section className="relative pt-32 sm:pt-36 pb-14 sm:pb-16 overflow-hidden bg-page border-b border-white/10">
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Label className="mb-6">Courses</Label>

          <h1 className="max-w-4xl font-heading text-h1 font-bold text-white mb-4">
            Every course in the program, in the order you&apos;ll take them.
          </h1>

          <p className="max-w-reading text-white/70 text-body mb-8">
            Each course lists its real lesson count and video time. Start at the top of a series and work down.
          </p>

          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="View">
            <Chip selected={mainTab === 'catalog'} onClick={() => handleTabChange('catalog')}>
              All courses ({initialCourses.length})
            </Chip>
            <Chip selected={mainTab === 'roadmap'} onClick={() => handleTabChange('roadmap')}>
              12-month roadmap
            </Chip>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {mainTab === 'roadmap' ? (
          <div className="rounded-container overflow-x-clip border border-white/10">
            <CurriculumSection rounded />
          </div>
        ) : (
          <>
            {/* Catalog Search bar */}
            <div className="max-w-reading relative group">
              <Search size={20} className="absolute left-4 top-1/2 -translate-y-1/2 text-white/50 group-focus-within:text-sky transition-colors pointer-events-none" aria-hidden />
              <Input
                type="search"
                aria-label="Search courses"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by title, topic or keyword"
                className="pl-12 pr-12"
              />
              {searchQuery && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => setSearchQuery('')}
                  className="hit-44 absolute right-4 top-1/2 -translate-y-1/2 text-white/70 hover:text-white cursor-pointer"
                >
                  <X size={16} aria-hidden />
                </button>
              )}
            </div>

            {/* Filter Bar */}
            <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4 pb-6 border-b border-white/10">
              <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Category">
                {[
                  { id: 'all', label: 'All categories' },
                  ...COURSE_CATEGORIES,
                ].map((cat) => {
                  const isActive = selectedCategory === cat.id;
                  return (
                    <Chip key={cat.id} selected={isActive} onClick={() => setSelectedCategory(cat.id)}>
                      {cat.label}
                    </Chip>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <Select
                  aria-label="Level"
                  value={selectedLevel}
                  onChange={(e) => setSelectedLevel(e.target.value)}
                  className="w-auto"
                >
                  <option value="all" className="bg-page text-white">All levels</option>
                  <option value="Beginner" className="bg-page text-white">Beginner</option>
                  <option value="Intermediate" className="bg-page text-white">Intermediate</option>
                  <option value="Advanced" className="bg-page text-white">Advanced</option>
                </Select>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <p className="text-small text-white/60" aria-live="polite">
                Showing <span className="font-bold text-white tabular-nums">{filteredCourses.length}</span> course{filteredCourses.length === 1 ? '' : 's'}
              </p>
            </div>

            {filteredCourses.length === 0 ? (
              <Panel className="text-center py-20">
                <h2 className="font-heading text-h4 font-bold text-white mb-2">No courses match these filters</h2>
                <p className="text-white/60 text-small mb-6">Clear the filters or try a different search.</p>
                <Button
                  onClick={() => {
                    setSearchQuery('');
                    setSelectedCategory('all');
                    setSelectedLevel('all');
                  }}
                >
                  Reset filters
                </Button>
              </Panel>
            ) : (
              <div className="space-y-12">
                {groups.map((group) => (
                  <section key={group.series ?? 'other'} aria-labelledby={`group-${group.series ?? 'other'}`}>
                    <div className="flex items-baseline justify-between gap-4 border-b border-white/10 pb-3">
                      <h2 id={`group-${group.series ?? 'other'}`} className="font-heading text-h3 font-bold text-white">
                        {group.series ?? 'Other courses'}
                      </h2>
                      <span className="text-small text-white/60 tabular-nums">
                        {group.courses.length} course{group.courses.length === 1 ? '' : 's'}
                      </span>
                    </div>
                    <ol>
                      {group.courses.map((course) => (
                        <LedgerRow key={course.slug} course={course} />
                      ))}
                    </ol>
                  </section>
                ))}
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}

function LedgerRow({ course }: { course: Course }) {
  const lessons = courseLessonCount(course);
  const duration = courseDuration(course);
  const price = priceInfo(course.price, course.originalPrice);
  const numeral = ledgerNumeral(course);
  const meta = [
    lessons ? `${lessons} lesson${lessons === 1 ? '' : 's'}` : null,
    duration?.label ?? null,
    course.level || null,
  ].filter(Boolean).join(' · ');

  return (
    <Row
      large
      href={`/courses/${course.slug}`}
      numeral={numeral ?? '—'}
      title={course.title}
      meta={meta || undefined}
      className="px-2 -mx-2"
      action={
        <span className="flex items-center gap-3">
          {course.isComingSoon ? (
            <Tag>Coming soon</Tag>
          ) : price.isFree ? (
            <Tag tone="sky">Free</Tag>
          ) : (
            <span className="font-heading text-h4 font-bold text-white tabular-nums">${course.price}</span>
          )}
        </span>
      }
    />
  );
}
