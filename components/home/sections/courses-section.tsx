// Homepage: "Courses included in your learning journey".
// Ported from the Webflow export with the same markup and classes, so the page looks the same.
import type { ReactNode } from 'react';

export function CoursesSection({ cards, viewAll }: { cards: ReactNode; viewAll: ReactNode }) {
  return (
    <section id="courses" className="section_courses">
      <div className="padding-global">
        <div className="container-large">
          <div className="margin-bottom margin-xsmall">
            <p className="section-label">
              Our Curriculum
            </p>
          </div>
          <h2 className="section-heading">
            Courses included in{" "}
            <span className="text-gradient text-weight-bold">
              your learning journey
            </span>
          </h2>
          <p className="section-subheading">
            Hands-on, mentor-led courses that take you from your first web page to production apps and AI agents.
          </p>
          <div className="courses-grid">
            {cards}
          </div>
          {" "}
          {viewAll}
        </div>
      </div>
    </section>
  );
}