// Homepage: "The demand for this role is exploding".
// Ported from the Webflow export with the same markup and classes, so the page looks the same.
export function DemandSection() {
  return (
    <section className="section_report_industry theme-light">
      <div className="padding-global padding-section-medium">
        <div className="container-large">
          <div className="report_industry_wrap">
            <div className="report_ind_left">
              <h2 className="heading-style-h2 medium_size-semibold-mobile">
                The demand for this role is{" "}
                <span className="text-gradient text-weight-bold">
                  exploding
                </span>
              </h2>
              <p data-count-up="2000" className="num_big">
                100%
              </p>
              <div className="max-width-medium">
                <p className="text-size-medium">
                  A role most engineers haven't heard of, and one of the fastest-growing in tech in 2026
                </p>
              </div>
            </div>
            <div className="slider_report_industry_slider">
              <img src="/assets/images/demand-slider-bg.avif" loading="lazy" alt="" className="report-slider_bg" />
              <div className="slider_wrapper_report">
                <div aria-label="Why this role is in demand" data-report-slider="component" data-autoplay="2500" role="region" aria-roledescription="carousel" className="report-slider_component">
                  <div className="report-slider_mask">
                    <div className="report-slider_track" aria-live="polite" style={{ transform: "translateX(0%)" }}>
                      <div className="report-slider_slide" role="group" aria-roledescription="slide" aria-label="1 of 3" aria-hidden="false">
                        <div className="report-slider_content">
                          <h3 className="heading-style-h3 small-grotesk-bold">
                            Every product is becoming an AI product
                          </h3>
                          <p className="report_text">
                            Teams want engineers who can build the web app, the backend and the AI features, not three separate hires.
                          </p>
                        </div>
                        <img loading="lazy" src="/assets/images/demand-badge-ai-native.avif" alt="AI-Native" className="report-slider_logo" />
                      </div>
                      <div className="report-slider_slide" role="group" aria-roledescription="slide" aria-label="2 of 3" aria-hidden="true" inert>
                        <div className="report-slider_content">
                          <h3 className="heading-style-h3 small-grotesk-bold">
                            Full-stack plus AI is the new baseline
                          </h3>
                          <p className="report_text">
                            Job posts increasingly ask for LLM and agent experience alongside React, Node.js and Python.
                          </p>
                        </div>
                        <img loading="lazy" src="/assets/images/demand-badge-fullstack-ai.avif" alt="Full-Stack plus AI" className="report-slider_logo" />
                      </div>
                      <div className="report-slider_slide" role="group" aria-roledescription="slide" aria-label="3 of 3" aria-hidden="true" inert>
                        <div className="report-slider_content">
                          <h3 className="heading-style-h3 small-grotesk-bold">
                            Companies hire engineers who ship
                          </h3>
                          <p className="report_text">
                            Employers look for people who can take an idea to production: build it, deploy it and keep it running.
                          </p>
                        </div>
                        <img loading="lazy" src="/assets/images/demand-badge-ship.avif" alt="Build, deploy, run" className="report-slider_logo" />
                      </div>
                    </div>
                  </div>
                  <div className="report-slider_controls">
                    <div className="report-slider_bullets">
                      <button type="button" aria-label="Go to slide 1" className="report-slider_bullet is-active" aria-current="true" />
                      <button type="button" aria-label="Go to slide 2" className="report-slider_bullet" />
                      <button type="button" aria-label="Go to slide 3" className="report-slider_bullet" />
                    </div>
                    <div className="report-slider_arrows">
                      <button type="button" data-report-slider="prev" aria-label="Previous slide" className="report-slider_arrow">
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" aria-hidden="true" className="report-slider_arrow-icon">
                          <path d="M19 12H5M11 6l-6 6 6 6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      </button>
                      <button type="button" data-report-slider="next" aria-label="Next slide" className="report-slider_arrow">
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" aria-hidden="true" className="report-slider_arrow-icon">
                          <path d="M5 12h14M13 6l6 6-6 6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
          <div className="spacer-huge" />
          <div className="w-layout-grid grid section-lg">
            <div className="content">
              <img alt="Venn diagram with three overlapping circles: Full-Stack Developer in semesters 1 to 2 (React, Next.js, Node.js, Python), Backend and DevOps in semester 3 (Django, CI/CD, system design), and AI Engineer in semester 4 (LLMs, MCP tools, agents). Where all three overlap: AI-Native Full-Stack Engineer." loading="lazy" src="/assets/images/bitscholar-who-is-ai-native-1200.webp" className="fde-academy-intersect-image" />
            </div>
            <div id="w-node-_59e77453-e717-5004-0b42-0b96402e5b09-84842e95" className="content">
              <div className="text-align-center-mobile">
                <div className="margin-bottom margin-small">
                  <h2 className="heading-style-h2 lg-desktop">
                    Who is an{" "}
                    <span className="text-gradient">
                      AI-Native Full-Stack Engineer?
                    </span>
                  </h2>
                </div>
                <div className="max-width-medium align-center-mobile">
                  <p>
                    An AI-Native Full-Stack Engineer brings three roles together in one person: the full-stack developer who builds web apps with React, Next.js, Node.js and Python; the backend and DevOps engineer who designs, deploys and runs reliable systems; and the AI engineer who adds LLMs, MCP tools and agents to real products. Over 12 months you learn all three, one semester at a time.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <img src="/assets/images/6aaaf8f10055e293b2c3344c_Frame 2147206706.avif" loading="lazy" alt="" className="background-img" />
    </section>
  );
}