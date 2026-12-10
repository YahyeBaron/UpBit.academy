// Homepage course grid: the first six courses and the "View all" button, with the same markup and
// classes the Webflow template used, so the section looks the same.
import type { Course } from '@/lib/data';
import { courseDuration } from '@/lib/course-stats';

export const HOME_COURSE_LIMIT = 6;

export function levelClass(level: string): 'advanced' | 'intermediate' | 'beginner' {
  const l = level.toLowerCase();
  if (l.includes('adv')) return 'advanced';
  if (l.includes('inter')) return 'intermediate';
  return 'beginner';
}

function CourseCard({ course }: { course: Course }) {
  const level = course.level || 'Beginner';
  const duration = courseDuration(course);
  const mentor = course.instructors?.[0] || 'BitScholar Mentor';
  const title = course.title || 'Course';
  const desc = course.tagline || course.description || '';

  return (
    <a
      href={`/courses/${course.slug || ''}`}
      className="course-card"
      style={{ textDecoration: 'none', color: 'inherit', display: 'flex', flexDirection: 'column' }}
    >
      <div
        className="course-card__thumb"
        style={{ position: 'relative', width: '100%', aspectRatio: '16/9', overflow: 'hidden', flexShrink: '0' }}
      >
        {course.image ? (
          <img
            src={course.image}
            alt={title}
            style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
            loading="lazy"
          />
        ) : (
          <div className="course-card__thumb-art" style={{ background: 'var(--color-panel)' }}>
            <span
              className="thumb-glow"
              style={{ width: '120px', height: '120px', top: '-20px', left: '-20px', background: 'var(--color-sky)' }}
            />
            <span
              className="thumb-glow"
              style={{ width: '90px', height: '90px', bottom: '-10px', right: '10px', background: 'var(--color-brand-coral)' }}
            />
          </div>
        )}
        <div className="course-card__preview-btn">
          <span>&#9654; View course</span>
        </div>
        <div className={`course-card__badge ${levelClass(level)}`}>{level}</div>
        <div className="course-card__bookmark">&#9646;</div>
      </div>
      <div className="course-card__body">
        <div className="course-card__meta">
          {duration ? (
            <div className="course-card__duration">
              <svg width="13" height="13" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="10" />
                <path d="M12 6v6l4 2" />
              </svg>{' '}
              {duration.label}{' '}
            </div>
          ) : null}
        </div>
        <h3 className="course-card__title">{title}</h3>
        <p className="course-card__desc">{desc}</p>
        <div className="course-card__footer">
          <div className="course-card__mentor">
            <div className="course-card__mentor-icon">&#127891;</div> {mentor}{' '}
          </div>
          <span className="course-card__cta">View course &#8594;</span>
        </div>
      </div>
    </a>
  );
}

export function HomeCourseCards({ courses }: { courses: Course[] }) {
  return (
    <>
      {courses.slice(0, HOME_COURSE_LIMIT).map((course) => (
        <CourseCard key={course.slug} course={course} />
      ))}
    </>
  );
}

export function HomeViewAllButton() {
  return (
    <div
      className="courses-view-all-wrap"
      style={{ display: 'flex', justifyContent: 'center', marginTop: '3.5rem', width: '100%' }}
    >
      <a
        href="/courses"
        className="button is-chamfer is-grad w-button"
        style={{
          padding: '16px 44px',
          fontSize: '1.05rem',
          fontWeight: '700',
          display: 'inline-flex',
          alignItems: 'center',
          gap: '12px',
          textDecoration: 'none',
          letterSpacing: '0.02em',
          boxShadow: '0 12px 36px rgba(255,77,90,0.35)',
        }}
      >
        View all courses &amp; categories &#8594;
      </a>
    </div>
  );
}
