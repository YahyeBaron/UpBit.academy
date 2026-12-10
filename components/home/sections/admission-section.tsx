// Homepage: "Admission process".
// Ported from the Webflow export with the same markup and classes, so the page looks the same.
export function AdmissionSection() {
  return (
    <section className="section_steps theme-light">
      <div className="padding-global padding-section-medium">
        <div className="container-large">
          <div className="w-layout-grid process-steps-wrap-copy">
            <div className="sticky-wrap">
              <div className="margin-bottom margin-small">
                <h2 className="heading-style-h2">
                  Admission process
                </h2>
              </div>
              <p className="text-color-secondary">
                Joining is simple. We make sure the program is the right fit for you before you start.
              </p>
              <p className="text-color-secondary" style={{ marginTop: "1rem" }}>
                The whole process takes about a week. No prior coding experience is required, just the commitment to learn for 12 months.
              </p>
              <ul style={{ listStyle: "none", padding: "0", margin: "1.5rem 0 0", display: "grid", gap: ".75rem" }}>
                <li style={{ display: "flex", alignItems: "center", gap: ".65rem", fontSize: "1rem" }}>
                  <span aria-hidden="true" style={{ flex: "none", width: "20px", height: "20px", borderRadius: "50%", background: "rgba(255,77,90,.12)", color: "var(--color-brand-coral)", display: "grid", placeItems: "center", fontSize: ".75rem", fontWeight: "700" }}>
                    ✓
                  </span>
                  Apply online in under 10 minutes
                </li>
                <li style={{ display: "flex", alignItems: "center", gap: ".65rem", fontSize: "1rem" }}>
                  <span aria-hidden="true" style={{ flex: "none", width: "20px", height: "20px", borderRadius: "50%", background: "rgba(255,77,90,.12)", color: "var(--color-brand-coral)", display: "grid", placeItems: "center", fontSize: ".75rem", fontWeight: "700" }}>
                    ✓
                  </span>
                  A short check to place you at the right level
                </li>
                <li style={{ display: "flex", alignItems: "center", gap: ".65rem", fontSize: "1rem" }}>
                  <span aria-hidden="true" style={{ flex: "none", width: "20px", height: "20px", borderRadius: "50%", background: "rgba(255,77,90,.12)", color: "var(--color-brand-coral)", display: "grid", placeItems: "center", fontSize: ".75rem", fontWeight: "700" }}>
                    ✓
                  </span>
                  A quick call to answer your questions
                </li>
                <li style={{ display: "flex", alignItems: "center", gap: ".65rem", fontSize: "1rem" }}>
                  <span aria-hidden="true" style={{ flex: "none", width: "20px", height: "20px", borderRadius: "50%", background: "rgba(255,77,90,.12)", color: "var(--color-brand-coral)", display: "grid", placeItems: "center", fontSize: ".75rem", fontWeight: "700" }}>
                    ✓
                  </span>
                  Start Semester 1 with your cohort
                </li>
              </ul>
              <div className="margin-top margin-medium">
                <a href="#header" className="button is-chamfer w-button">
                  Request a callback
                </a>
              </div>
            </div>
            <div data-process-steps="" className="process_steps_wrapper is-animated">
              <ol className="process_steps_list">
                <li className="process_step">
                  <div className="process_step_line">
                    <div className="process_step_line-fill" style={{ transform: "scaleY(0)" }} />
                  </div>
                  <div aria-hidden="true" className="process_step_number">
                    1
                  </div>
                  <div className="process_step_content">
                    <h3 className="process_step_title">
                      Application
                    </h3>
                    <p className="process_step_text">
                      (Online form)
                    </p>
                  </div>
                </li>
                <li className="process_step">
                  <div className="process_step_line">
                    <div className="process_step_line-fill" style={{ transform: "scaleY(0)" }} />
                  </div>
                  <div aria-hidden="true" className="process_step_number">
                    2
                  </div>
                  <div className="process_step_content">
                    <h3 className="process_step_title">
                      Placement check
                    </h3>
                    <p className="process_step_text">
                      (Online)
                    </p>
                  </div>
                </li>
                <li className="process_step">
                  <div className="process_step_line">
                    <div className="process_step_line-fill" style={{ transform: "scaleY(0)" }} />
                  </div>
                  <div aria-hidden="true" className="process_step_number">
                    3
                  </div>
                  <div className="process_step_content">
                    <h3 className="process_step_title">
                      Short interview
                    </h3>
                    <p className="process_step_text">
                      (15–20 minutes)
                    </p>
                  </div>
                </li>
                <li className="process_step">
                  <div className="process_step_line">
                    <div className="process_step_line-fill" style={{ transform: "scaleY(0)" }} />
                  </div>
                  <div aria-hidden="true" className="process_step_number">
                    4
                  </div>
                  <div className="process_step_content">
                    <h3 className="process_step_title">
                      Enrollment
                    </h3>
                    <p className="process_step_text">
                      (Secure your seat)
                    </p>
                  </div>
                </li>
                <li className="process_step is-last">
                  <div aria-hidden="true" className="process_step_number">
                    5
                  </div>
                  <div className="process_step_content is-last">
                    <h3 className="process_step_title">
                      Start learning
                    </h3>
                    <p className="process_step_text">
                      (Semester 1 begins)
                    </p>
                  </div>
                </li>
              </ol>
              <div className="u-embed-js w-embed w-script" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}