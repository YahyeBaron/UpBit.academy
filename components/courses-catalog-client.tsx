'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Course } from '@/lib/data';
import { getCourseImageUrl } from '@/lib/course-image';
import { courseDuration } from '@/lib/course-stats';
import { COURSE_CATEGORIES } from '@/lib/course-categories';
import CurriculumSection from '@/components/curriculum-section';
import {
  Search,
  BookOpen,
  Filter,
  LayoutGrid,
  List,
  X,
  Compass,
  Clock,
} from 'lucide-react';
import { Button, Chip, Input, Label, Panel, Select, Tag } from '@/components/ui';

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
  const [sortBy, setSortBy] = useState<'order' | 'price-low' | 'price-high'>('order');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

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
    })
    .sort((a, b) => {
      if (sortBy === 'price-low') return a.price - b.price;
      if (sortBy === 'price-high') return b.price - a.price;
      // Course order: series first, in series order, then by title.
      const sa = a.seriesName ?? '\uffff';
      const sb = b.seriesName ?? '\uffff';
      if (sa !== sb) return sa.localeCompare(sb);
      const oa = a.seriesOrder ?? Number.MAX_SAFE_INTEGER;
      const ob = b.seriesOrder ?? Number.MAX_SAFE_INTEGER;
      if (oa !== ob) return oa - ob;
      return a.title.localeCompare(b.title);
    });

  return (
    <div className="min-h-screen bg-page text-white selection:bg-sky selection:text-page font-sans">
      {/* Header Banner */}
      <section className="relative pt-32 sm:pt-36 pb-14 sm:pb-16 overflow-hidden bg-page border-b border-white/10">
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <Label className="justify-center mb-6">Courses and learning tracks</Label>

          <h1 className="font-heading text-h1 font-bold text-white mb-4">
            Master production-ready AI and engineering skills
          </h1>

          <p className="max-w-2xl mx-auto text-white/70 text-body mb-8">
            Explore hands-on courses and interactive curriculum roadmaps that take you from web fundamentals to AI engineering.
          </p>

          {/* Primary View Switcher */}
          <div className="flex flex-wrap items-center justify-center gap-2" role="group" aria-label="View">
            <Chip selected={mainTab === 'catalog'} onClick={() => handleTabChange('catalog')}>
              <BookOpen size={16} aria-hidden />
              All courses ({initialCourses.length})
            </Chip>
            <Chip selected={mainTab === 'roadmap'} onClick={() => handleTabChange('roadmap')}>
              <Compass size={16} aria-hidden />
              12-month roadmap
              <Tag tone="sky">New</Tag>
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
            <div className="max-w-2xl mx-auto relative group">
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

                <Select
                  aria-label="Sort by"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                  className="w-auto"
                >
                  <option value="order" className="bg-page text-white">Course order</option>
                  <option value="price-low" className="bg-page text-white">Price: low to high</option>
                  <option value="price-high" className="bg-page text-white">Price: high to low</option>
                </Select>

                <div className="flex items-center gap-1 rounded-control border border-white/10 p-1" role="group" aria-label="Layout">
                  <button
                    type="button"
                    onClick={() => setViewMode('grid')}
                    aria-pressed={viewMode === 'grid'}
                    className={`hit-44 p-1.5 rounded-tag transition-colors cursor-pointer ${viewMode === 'grid' ? 'bg-sky/15 text-white' : 'text-white/60 hover:text-white'}`}
                    aria-label="Grid view"
                  >
                    <LayoutGrid size={16} aria-hidden />
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('list')}
                    aria-pressed={viewMode === 'list'}
                    className={`hit-44 p-1.5 rounded-tag transition-colors cursor-pointer ${viewMode === 'list' ? 'bg-sky/15 text-white' : 'text-white/60 hover:text-white'}`}
                    aria-label="List view"
                  >
                    <List size={16} aria-hidden />
                  </button>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <p className="text-small text-white/60" aria-live="polite">
                Showing <span className="font-bold text-white tabular-nums">{filteredCourses.length}</span> course{filteredCourses.length === 1 ? '' : 's'}
              </p>
            </div>

            {filteredCourses.length === 0 ? (
              <Panel className="text-center py-20">
                <Filter size={40} className="mx-auto text-white/40 mb-4" aria-hidden />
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
            ) : viewMode === 'grid' ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                {filteredCourses.map((course) => (
                  <UnifiedCourseCard key={course.slug} course={course} />
                ))}
              </div>
            ) : (
              <div className="space-y-4">
                {filteredCourses.map((course) => (
                  <UnifiedListCard key={course.slug} course={course} />
                ))}
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}

function UnifiedCourseCard({ course }: { course: Course }) {
  const imageUrl = getCourseImageUrl(course.image);
  const level = course.level || 'Beginner';
  const duration = courseDuration(course);
  const mentor = course.instructors && course.instructors[0];

  return (
    <Link
      href={`/courses/${course.slug}`}
      className="group rounded-container border border-white/10 bg-panel overflow-hidden flex flex-col hover:border-sky/30 transition-colors duration-150 no-underline"
    >
      <div className="relative w-full aspect-video overflow-hidden bg-page shrink-0">
        {imageUrl ? (
          <img
            src={imageUrl}
            alt={course.title}
            className="w-full h-full object-cover block"
            loading="lazy"
          />
        ) : (
          <div className="w-full h-full bg-panel-raised flex items-center justify-center text-sky font-bold">
            BitScholar Academy
          </div>
        )}
        <Tag className="absolute bottom-3 left-3 bg-page/90 text-white">{level}</Tag>
      </div>

      <div className="p-5 flex flex-col flex-1">
        {duration && (
          <p className="flex items-center gap-1.5 mb-2.5 text-small text-white/60 tabular-nums">
            <Clock size={16} aria-hidden />
            {duration.label}
          </p>
        )}

        <h2 className="font-heading text-h4 font-bold text-white mb-2 group-hover:text-sky transition-colors">
          {course.title}
        </h2>
        <p className="text-small text-white/70 line-clamp-2 mb-4">
          {course.tagline || course.description}
        </p>

        <div className="mt-auto pt-3.5 border-t border-white/10 flex items-center justify-between gap-2 text-small">
          <span className="truncate text-white/60">{mentor}</span>
          <span className="font-bold text-sky shrink-0">View course &rarr;</span>
        </div>
      </div>
    </Link>
  );
}

function UnifiedListCard({ course }: { course: Course }) {
  const imageUrl = getCourseImageUrl(course.image);
  const duration = courseDuration(course);

  return (
    <Link
      href={`/courses/${course.slug}`}
      className="group block rounded-container border border-white/10 bg-panel p-4 sm:p-5 hover:border-sky/30 transition-colors duration-150 no-underline"
    >
      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5">
        <div className="relative w-full sm:w-48 aspect-video rounded-container overflow-hidden shrink-0 bg-page">
          <Image src={imageUrl} alt={course.title} fill className="object-cover" />
        </div>

        <div className="flex-1 min-w-0 space-y-2">
          <div className="flex flex-wrap items-center gap-2 text-small">
            <Tag>{course.level}</Tag>
            {duration && <span className="text-white/60 tabular-nums">{duration.label}</span>}
          </div>

          <h2 className="font-heading text-h4 font-bold text-white group-hover:text-sky transition-colors truncate">
            {course.title}
          </h2>

          <p className="text-small text-white/70 line-clamp-2">
            {course.tagline || course.description}
          </p>
        </div>

        <div className="sm:text-right shrink-0">
          <span className="text-small font-bold text-sky flex items-center gap-1">
            View course &rarr;
          </span>
        </div>
      </div>
    </Link>
  );
}
