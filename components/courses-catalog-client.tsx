'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Course } from '@/lib/data';
import { getCourseImageUrl } from '@/lib/course-image';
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
  GraduationCap,
} from 'lucide-react';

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
  const [sortBy, setSortBy] = useState<'popular' | 'rating' | 'price-low' | 'price-high'>('popular');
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
      if (sortBy === 'rating') return b.rating - a.rating;
      if (sortBy === 'price-low') return a.price - b.price;
      if (sortBy === 'price-high') return b.price - a.price;
      return b.students - a.students;
    });

  return (
    <div className="min-h-screen bg-[#050914] text-white selection:bg-[#A8D8FF] selection:text-[#050914] font-sans">
      {/* Header Banner */}
      <section className="relative pt-32 sm:pt-36 pb-14 sm:pb-16 overflow-hidden bg-[#050914] border-b border-[#A8D8FF]/15">
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background: 'radial-gradient(ellipse at top, rgba(168, 216, 255, 0.16), transparent 70%)',
          }}
        />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-[#A8D8FF]/30 bg-[#A8D8FF]/15 text-xs text-[#A8D8FF] font-semibold mb-6">
            <span className="w-2 h-2 rounded-full bg-[#FF4D5A] animate-pulse" />
            BitScholar Academy Full Curriculum &amp; Learning Tracks
          </div>

          <h1 className="text-3xl sm:text-5xl lg:text-6xl font-bold font-space-grotesk text-white tracking-tight mb-4">
            Master Production-Ready{' '}
            <span className="text-[#A8D8FF]">
              AI &amp; Engineering Skills
            </span>
          </h1>

          <p className="max-w-2xl mx-auto text-white/75 text-sm sm:text-lg mb-8 leading-relaxed">
            Explore hands-on courses and interactive curriculum roadmaps that take you from web fundamentals to AI engineering.
          </p>

          {/* Primary View Switcher */}
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              onClick={() => handleTabChange('catalog')}
              className={`flex items-center gap-2 px-5 sm:px-6 py-3 rounded-2xl text-xs sm:text-sm font-bold font-space-grotesk transition-all cursor-pointer ${
                mainTab === 'catalog'
                  ? 'bg-[#FF4D5A] text-white shadow-xl shadow-[#FF4D5A]/25 border border-[#FF4D5A]'
                  : 'bg-[#0A1124] text-white/75 hover:text-white hover:border-[#A8D8FF]/50 border border-[#A8D8FF]/20'
              }`}
            >
              <BookOpen size={16} />
              <span>All Courses ({initialCourses.length})</span>
            </button>
            <button
              onClick={() => handleTabChange('roadmap')}
              className={`flex items-center gap-2 px-5 sm:px-6 py-3 rounded-2xl text-xs sm:text-sm font-bold font-space-grotesk transition-all cursor-pointer ${
                mainTab === 'roadmap'
                  ? 'bg-[#FF4D5A] text-white shadow-xl shadow-[#FF4D5A]/25 border border-[#FF4D5A]'
                  : 'bg-[#0A1124] text-white/75 hover:text-white hover:border-[#A8D8FF]/50 border border-[#A8D8FF]/20'
              }`}
            >
              <Compass size={16} />
              <span>Interactive 12-Month RoadMap</span>
              <span className="px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider bg-white text-[#050914]">
                New
              </span>
            </button>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {mainTab === 'roadmap' ? (
          <div className="rounded-3xl overflow-x-clip border border-[#A8D8FF]/25 shadow-2xl">
            <CurriculumSection rounded />
          </div>
        ) : (
          <>
            {/* Catalog Search bar */}
            <div className="max-w-2xl mx-auto relative group">
              <Search size={20} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#A8D8FF]/70 group-focus-within:text-[#A8D8FF] transition-colors" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search courses by title, topic, or keyword..."
                className="w-full pl-12 pr-10 py-3.5 rounded-2xl bg-[#0A1124] border border-[#A8D8FF]/25 text-white placeholder-white/45 text-sm focus:outline-none focus:border-[#A8D8FF] shadow-xl transition-all"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-white/70 hover:text-white cursor-pointer"
                >
                  <X size={16} />
                </button>
              )}
            </div>

            {/* Filter Bar */}
            <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4 pb-6 border-b border-[#A8D8FF]/15">
              <div className="flex flex-wrap items-center gap-2">
                {[
                  { id: 'all', label: 'All Categories' },
                  { id: 'frontend', label: 'Frontend & Next.js' },
                  { id: '3d', label: '3D & Animations' },
                  { id: 'saas', label: 'SaaS & Backend' },
                  { id: 'career', label: 'Career & AI' },
                ].map((cat) => {
                  const isActive = selectedCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      onClick={() => setSelectedCategory(cat.id)}
                      className={`px-4 py-2 rounded-xl text-xs font-bold font-space-grotesk transition-all duration-200 cursor-pointer ${
                        isActive
                          ? 'bg-[#FF4D5A] text-white shadow-lg shadow-[#FF4D5A]/25'
                          : 'bg-[#0A1124] text-white/75 hover:text-white border border-[#A8D8FF]/20'
                      }`}
                    >
                      {cat.label}
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <select
                  value={selectedLevel}
                  onChange={(e) => setSelectedLevel(e.target.value)}
                  className="bg-[#0A1124] border border-[#A8D8FF]/25 rounded-xl px-3 py-2 text-xs font-semibold text-white focus:outline-none focus:border-[#A8D8FF]"
                >
                  <option value="all" className="bg-[#050914] text-white">All Levels</option>
                  <option value="Beginner" className="bg-[#050914] text-white">Beginner</option>
                  <option value="Intermediate" className="bg-[#050914] text-white">Intermediate</option>
                  <option value="Advanced" className="bg-[#050914] text-white">Advanced</option>
                </select>

                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                  className="bg-[#0A1124] border border-[#A8D8FF]/25 rounded-xl px-3 py-2 text-xs font-semibold text-white focus:outline-none focus:border-[#A8D8FF]"
                >
                  <option value="popular" className="bg-[#050914] text-white">Most Popular</option>
                  <option value="rating" className="bg-[#050914] text-white">Highest Rated</option>
                  <option value="price-low" className="bg-[#050914] text-white">Price: Low to High</option>
                  <option value="price-high" className="bg-[#050914] text-white">Price: High to Low</option>
                </select>

                <div className="flex items-center bg-[#0A1124] border border-[#A8D8FF]/25 rounded-xl p-1">
                  <button
                    onClick={() => setViewMode('grid')}
                    className={`p-1.5 rounded-lg transition-colors cursor-pointer ${viewMode === 'grid' ? 'bg-[#FF4D5A] text-white' : 'text-white/65 hover:text-white'}`}
                    aria-label="Grid view"
                  >
                    <LayoutGrid size={16} />
                  </button>
                  <button
                    onClick={() => setViewMode('list')}
                    className={`p-1.5 rounded-lg transition-colors cursor-pointer ${viewMode === 'list' ? 'bg-[#FF4D5A] text-white' : 'text-white/65 hover:text-white'}`}
                    aria-label="List view"
                  >
                    <List size={16} />
                  </button>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <p className="text-xs text-white/70 font-mono">
                Showing <span className="font-bold text-white">{filteredCourses.length}</span> course{filteredCourses.length === 1 ? '' : 's'}
              </p>
            </div>

            {filteredCourses.length === 0 ? (
              <div className="text-center py-20 bg-[#0A1124] rounded-3xl border border-[#A8D8FF]/20 px-4">
                <Filter size={48} className="mx-auto text-[#A8D8FF]/50 mb-4" />
                <h3 className="text-xl font-bold font-space-grotesk text-white mb-2">No courses match your criteria</h3>
                <p className="text-white/65 text-xs mb-6">Try clearing your filters or searching for something else.</p>
                <button
                  onClick={() => {
                    setSearchQuery('');
                    setSelectedCategory('all');
                    setSelectedLevel('all');
                  }}
                  className="is-chamfer px-6 py-2.5 bg-[#FF4D5A] hover:bg-[#E63B48] text-white font-bold text-sm cursor-pointer transition-colors"
                >
                  Reset Filters
                </button>
              </div>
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
  const rating = Number(course.rating || 4.95).toFixed(2);
  const reviews = course.reviews || 980;
  const duration = course.duration || '6h';
  const mentor = (course.instructors && course.instructors[0]) || 'BitScholar Mentor';

  return (
    <Link
      href={`/courses/${course.slug}`}
      className="group rounded-2xl border border-[#A8D8FF]/20 bg-[#0A1124] overflow-hidden flex flex-col hover:border-[#A8D8FF] hover:-translate-y-1.5 transition-all duration-300 shadow-xl no-underline"
    >
      <div className="relative w-full aspect-video overflow-hidden bg-[#050914] shrink-0">
        {imageUrl ? (
          <img
            src={imageUrl}
            alt={course.title}
            className="w-full h-full object-cover block group-hover:scale-105 transition-transform duration-300"
            loading="lazy"
          />
        ) : (
          <div className="w-full h-full bg-[#101B36] flex items-center justify-center text-[#A8D8FF] font-bold">
            BitScholar Academy
          </div>
        )}
        <div className="absolute inset-0 bg-[#050914]/55 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
          <span className="px-4 py-2 rounded-full bg-[#FF4D5A] text-white font-space-grotesk text-xs font-bold">
            &#9654; View Course
          </span>
        </div>
        <div className="absolute bottom-3 left-3 px-3 py-1 rounded-full bg-[#050914]/90 border border-[#A8D8FF]/40 text-[#A8D8FF] font-space-grotesk text-xs font-bold">
          {level}
        </div>
      </div>

      <div className="p-5 flex flex-col flex-1">
        <div className="flex items-center justify-between mb-2.5 text-xs">
          <div className="flex items-center gap-1.5 font-semibold text-white">
            <span className="text-[#FF4D5A]">&#9733;</span> {rating}{' '}
            <span className="text-white/55 font-normal">({reviews})</span>
          </div>
          <div className="flex items-center gap-1.5 text-[#A8D8FF]/80">
            <Clock size={13} />
            {duration}
          </div>
        </div>

        <h3 className="font-space-grotesk text-lg font-bold text-white leading-snug mb-2 group-hover:text-[#A8D8FF] transition-colors">
          {course.title}
        </h3>
        <p className="text-sm text-white/70 line-clamp-2 mb-4 leading-relaxed">
          {course.tagline || course.description}
        </p>

        <div className="mt-auto pt-3.5 border-t border-[#A8D8FF]/15 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs text-white/75 min-w-0">
            <div className="w-7 h-7 rounded-full bg-[#FF4D5A] text-white flex items-center justify-center shrink-0">
              <GraduationCap size={14} />
            </div>
            <span className="truncate">{mentor}</span>
          </div>
          <span className="text-xs font-bold text-[#A8D8FF] group-hover:text-[#FF4D5A] transition-colors shrink-0">
            View Course &rarr;
          </span>
        </div>
      </div>
    </Link>
  );
}

function UnifiedListCard({ course }: { course: Course }) {
  const imageUrl = getCourseImageUrl(course.image);
  const rating = Number(course.rating || 4.95).toFixed(2);
  const reviews = course.reviews || 980;

  return (
    <Link
      href={`/courses/${course.slug}`}
      className="group block rounded-2xl border border-[#A8D8FF]/20 bg-[#0A1124] p-4 sm:p-5 hover:border-[#A8D8FF] hover:bg-[#101B36] transition-all duration-300 no-underline"
    >
      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5">
        <div className="relative w-full sm:w-48 aspect-video rounded-xl overflow-hidden shrink-0 bg-[#050914]">
          <Image
            src={imageUrl}
            alt={course.title}
            fill
            className="object-cover group-hover:scale-105 transition-transform duration-300"
          />
        </div>

        <div className="flex-1 min-w-0 space-y-2">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="px-2.5 py-0.5 rounded-full font-bold bg-[#A8D8FF]/15 text-[#A8D8FF] border border-[#A8D8FF]/30">
              {course.level}
            </span>
            <span className="text-white/40">•</span>
            <span className="text-[#FF4D5A] font-bold flex items-center gap-1">
              ★ {rating} <span className="text-white/60 font-normal">({reviews})</span>
            </span>
            <span className="text-white/40">•</span>
            <span className="text-white/65">{course.duration}</span>
          </div>

          <h3 className="text-base sm:text-lg font-bold font-space-grotesk text-white group-hover:text-[#A8D8FF] transition-colors truncate">
            {course.title}
          </h3>

          <p className="text-xs sm:text-sm text-white/70 line-clamp-2">
            {course.tagline || course.description}
          </p>
        </div>

        <div className="sm:text-right shrink-0">
          <span className="text-xs font-bold text-[#FF4D5A] group-hover:text-white transition-colors flex items-center gap-1">
            View Details &rarr;
          </span>
        </div>
      </div>
    </Link>
  );
}
