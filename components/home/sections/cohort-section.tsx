// Homepage: "The top 4% you'll be joining".
// Ported from the Webflow export with the same markup and classes, so the page looks the same.
export function CohortSection() {
  return (
    <section id="cohort" className="section_cohort theme-light">
      <div className="padding-global padding-section-medium">
        <div className="container-large">
          <div className="w-layout-grid grid section">
            <div className="content">
              <div className="margin-bottom margin-small">
                <div className="text-size-medium text-weight-semibold">
                  THE COHORT
                </div>
              </div>
              <div className="margin-bottom margin-small">
                <h2 className="heading-style-h2 text-weight-medium">
                  <span className="text-weight-bold text-gradient">
                    The top 4%
                  </span>
                  {" "}you'll be joining
                </h2>
              </div>
              <div data-current="Tab 1" data-easing="ease" data-duration-in="300" data-duration-out="100" className="w-tabs">
                <div className="tab-menu-fde w-tab-menu" role="tablist">
                  <a data-w-tab="Tab 1" className="tab-link-fde w-inline-block w-tab-link w--current" id="w-tabs-0-data-w-tab-0" href="#w-tabs-0-data-w-pane-0" role="tab" aria-controls="w-tabs-0-data-w-pane-0" aria-selected="true">
                    <div>
                      YOUR PATH
                    </div>
                  </a>
                  <a data-w-tab="Tab 2" className="tab-link-fde w-inline-block w-tab-link" tabIndex={-1} id="w-tabs-0-data-w-tab-1" href="#w-tabs-0-data-w-pane-1" role="tab" aria-controls="w-tabs-0-data-w-pane-1" aria-selected="false">
                    <div>
                      YOUR 12 MONTHS
                    </div>
                  </a>
                </div>
                <div className="tab-content w-tab-content">
                  <div data-w-tab="Tab 1" className="w-tab-pane w--tab-active" id="w-tabs-0-data-w-pane-0" role="tabpanel" aria-labelledby="w-tabs-0-data-w-tab-0">
                    <div className="tab_fde_content">
                      <img alt="Pyramid showing the path through the program: Semester 1 Foundations at the base, then Semester 2 Full-Stack Apps, Semester 3 Backend and DevOps, Semester 4 AI and Agents, and AI-Native Engineer at the top." src="/assets/images/cohort-path-pyramid.avif" loading="lazy" className="full-width-height contain" />
                    </div>
                  </div>
                  <div data-w-tab="Tab 2" className="w-tab-pane" id="w-tabs-0-data-w-pane-1" role="tabpanel" aria-labelledby="w-tabs-0-data-w-tab-1">
                    <div className="tab_fde_content">
                      <img alt="Donut chart of the 12-month program split into four equal 3-month semesters: Foundations, Full-Stack Apps, Backend and DevOps, and AI and Agents." src="/assets/images/cohort-12-months-donut.avif" loading="lazy" className="full-width-height contain" />
                    </div>
                  </div>
                </div>
              </div>
            </div>
            <div className="content">
              <div className="margin-bottom margin-small">
                <div className="text-size-large">
                  Technologies used by the world's top companies
                </div>
              </div>
              <div className="marquee-1_layout">
                <div className="marquee-1_track">
                  <div className="marquee-1_panel">
                    <div className="marquee-1_list">
                      <div className="marquee-1_item">
                        <img loading="lazy" src="/assets/images/tech/html5.svg" alt="HTML5" title="HTML5" className="marquee-1_logo xxsmall" />
                      </div>
                      <div className="marquee-1_item">
                        <img loading="lazy" src="/assets/images/tech/css3.svg" alt="CSS3" title="CSS3" className="marquee-1_logo xxsmall" />
                      </div>
                      <div className="marquee-1_item">
                        <img loading="lazy" src="/assets/images/tech/javascript.svg" alt="JavaScript" title="JavaScript" className="marquee-1_logo xxsmall" />
                      </div>
                      <div className="marquee-1_item">
                        <img loading="lazy" src="/assets/images/tech/typescript.svg" alt="TypeScript" title="TypeScript" className="marquee-1_logo xxsmall" />
                      </div>
                      <div className="marquee-1_item">
                        <img loading="lazy" src="/assets/images/tech/react.svg" alt="React" title="React" className="marquee-1_logo xxsmall" />
                      </div>
                    </div>
                  </div>
                  <div className="marquee-1_panel">
                    <div className="marquee-1_list">
                      <div className="marquee-1_item">
                        <img loading="lazy" src="/assets/images/tech/html5.svg" alt="HTML5" title="HTML5" className="marquee-1_logo xxsmall" />
                      </div>
                      <div className="marquee-1_item">
                        <img loading="lazy" src="/assets/images/tech/css3.svg" alt="CSS3" title="CSS3" className="marquee-1_logo xxsmall" />
                      </div>
                      <div className="marquee-1_item">
                        <img loading="lazy" src="/assets/images/tech/javascript.svg" alt="JavaScript" title="JavaScript" className="marquee-1_logo xxsmall" />
                      </div>
                      <div className="marquee-1_item">
                        <img loading="lazy" src="/assets/images/tech/typescript.svg" alt="TypeScript" title="TypeScript" className="marquee-1_logo xxsmall" />
                      </div>
                      <div className="marquee-1_item">
                        <img loading="lazy" src="/assets/images/tech/react.svg" alt="React" title="React" className="marquee-1_logo xxsmall" />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              <div className="marquee-1_layout">
                <div className="marquee-1_track is-reversed">
                  <div className="marquee-1_panel">
                    <div className="marquee-1_list">
                      <div className="marquee-1_item">
                        <img loading="lazy" src="/assets/images/tech/nodejs.svg" alt="Node.js" title="Node.js" className="marquee-1_logo xxsmall" />
                      </div>
                      <div className="marquee-1_item">
                        <img loading="lazy" src="/assets/images/tech/nextjs.svg" alt="Next.js" title="Next.js" className="marquee-1_logo xxsmall" />
                      </div>
                      <div className="marquee-1_item">
                        <img loading="lazy" src="/assets/images/tech/python.svg" alt="Python" title="Python" className="marquee-1_logo xxsmall" />
                      </div>
                      <div className="marquee-1_item">
                        <img loading="lazy" src="/assets/images/tech/django.svg" alt="Django" title="Django" className="marquee-1_logo xxsmall" />
                      </div>
                      <div className="marquee-1_item">
                        <img loading="lazy" src="/assets/images/tech/flask.svg" alt="Flask" title="Flask" className="marquee-1_logo xxsmall" />
                      </div>
                    </div>
                  </div>
                  <div className="marquee-1_panel">
                    <div className="marquee-1_list">
                      <div className="marquee-1_item">
                        <img loading="lazy" src="/assets/images/tech/nodejs.svg" alt="Node.js" title="Node.js" className="marquee-1_logo xxsmall" />
                      </div>
                      <div className="marquee-1_item">
                        <img loading="lazy" src="/assets/images/tech/nextjs.svg" alt="Next.js" title="Next.js" className="marquee-1_logo xxsmall" />
                      </div>
                      <div className="marquee-1_item">
                        <img loading="lazy" src="/assets/images/tech/python.svg" alt="Python" title="Python" className="marquee-1_logo xxsmall" />
                      </div>
                      <div className="marquee-1_item">
                        <img loading="lazy" src="/assets/images/tech/django.svg" alt="Django" title="Django" className="marquee-1_logo xxsmall" />
                      </div>
                      <div className="marquee-1_item">
                        <img loading="lazy" src="/assets/images/tech/flask.svg" alt="Flask" title="Flask" className="marquee-1_logo xxsmall" />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              <div className="marquee-1_layout">
                <div className="marquee-1_track">
                  <div className="marquee-1_panel">
                    <div className="marquee-1_list">
                      <div className="marquee-1_item">
                        <img loading="lazy" src="/assets/images/tech/postgresql.svg" alt="PostgreSQL" title="PostgreSQL" className="marquee-1_logo xxsmall" />
                      </div>
                      <div className="marquee-1_item">
                        <img loading="lazy" src="/assets/images/tech/docker.svg" alt="Docker" title="Docker" className="marquee-1_logo xxsmall" />
                      </div>
                      <div className="marquee-1_item">
                        <img loading="lazy" src="/assets/images/tech/git.svg" alt="Git" title="Git" className="marquee-1_logo xxsmall" />
                      </div>
                      <div className="marquee-1_item">
                        <img loading="lazy" src="/assets/images/tech/github.svg" alt="GitHub" title="GitHub" className="marquee-1_logo xxsmall" />
                      </div>
                      <div className="marquee-1_item">
                        <img loading="lazy" src="/assets/images/tech/tailwindcss.svg" alt="Tailwind CSS" title="Tailwind CSS" className="marquee-1_logo xxsmall" />
                      </div>
                    </div>
                  </div>
                  <div className="marquee-1_panel">
                    <div className="marquee-1_list">
                      <div className="marquee-1_item">
                        <img loading="lazy" src="/assets/images/tech/postgresql.svg" alt="PostgreSQL" title="PostgreSQL" className="marquee-1_logo xxsmall" />
                      </div>
                      <div className="marquee-1_item">
                        <img loading="lazy" src="/assets/images/tech/docker.svg" alt="Docker" title="Docker" className="marquee-1_logo xxsmall" />
                      </div>
                      <div className="marquee-1_item">
                        <img loading="lazy" src="/assets/images/tech/git.svg" alt="Git" title="Git" className="marquee-1_logo xxsmall" />
                      </div>
                      <div className="marquee-1_item">
                        <img loading="lazy" src="/assets/images/tech/github.svg" alt="GitHub" title="GitHub" className="marquee-1_logo xxsmall" />
                      </div>
                      <div className="marquee-1_item">
                        <img loading="lazy" src="/assets/images/tech/tailwindcss.svg" alt="Tailwind CSS" title="Tailwind CSS" className="marquee-1_logo xxsmall" />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              <div data-wf--spacer--variant="2" className="spacer w-variant-1c71388d-271b-58cc-9fe7-42d5575a1178" />
              <div aria-label="Top companies and the technologies they use" data-report-slider="component" data-autoplay="5000" role="region" aria-roledescription="carousel" className="report-slider_component is-image">
                <div className="report-slider_mask">
                  <div className="report-slider_track" aria-live="polite">
                    <div data-wf--slider-image--variant="base" className="report-slider_slide" role="group" aria-roledescription="slide" aria-label="1 of 14" aria-hidden="false">
                      <img loading="lazy" src="/assets/images/companies/meta.jpg" alt="Meta builds with React, JavaScript and Python" className="report-slider_image" />
                    </div>
                    <div data-wf--slider-image--variant="base" className="report-slider_slide" role="group" aria-roledescription="slide" aria-label="2 of 14" aria-hidden="true" inert>
                      <img loading="lazy" src="/assets/images/companies/instagram.jpg" alt="Instagram builds with Python, Django and PostgreSQL" className="report-slider_image" />
                    </div>
                    <div data-wf--slider-image--variant="base" className="report-slider_slide" role="group" aria-roledescription="slide" aria-label="3 of 14" aria-hidden="true" inert>
                      <img loading="lazy" src="/assets/images/companies/netflix.jpg" alt="Netflix builds with React, Node.js and Python" className="report-slider_image" />
                    </div>
                    <div data-wf--slider-image--variant="base" className="report-slider_slide" role="group" aria-roledescription="slide" aria-label="4 of 14" aria-hidden="true" inert>
                      <img loading="lazy" src="/assets/images/companies/microsoft.jpg" alt="Microsoft builds with TypeScript, GitHub and Git" className="report-slider_image" />
                    </div>
                    <div data-wf--slider-image--variant="base" className="report-slider_slide" role="group" aria-roledescription="slide" aria-label="5 of 14" aria-hidden="true" inert>
                      <img loading="lazy" src="/assets/images/companies/google.jpg" alt="Google builds with Python, TypeScript and JavaScript" className="report-slider_image" />
                    </div>
                    <div data-wf--slider-image--variant="base" className="report-slider_slide" role="group" aria-roledescription="slide" aria-label="6 of 14" aria-hidden="true" inert>
                      <img loading="lazy" src="/assets/images/companies/airbnb.jpg" alt="Airbnb builds with React, TypeScript and Node.js" className="report-slider_image" />
                    </div>
                    <div data-wf--slider-image--variant="base" className="report-slider_slide" role="group" aria-roledescription="slide" aria-label="7 of 14" aria-hidden="true" inert>
                      <img loading="lazy" src="/assets/images/companies/spotify.jpg" alt="Spotify builds with Python, Docker and React" className="report-slider_image" />
                    </div>
                    <div data-wf--slider-image--variant="base" className="report-slider_slide" role="group" aria-roledescription="slide" aria-label="8 of 14" aria-hidden="true" inert>
                      <img loading="lazy" src="/assets/images/companies/uber.jpg" alt="Uber builds with Node.js, Python and React" className="report-slider_image" />
                    </div>
                    <div data-wf--slider-image--variant="base" className="report-slider_slide" role="group" aria-roledescription="slide" aria-label="9 of 14" aria-hidden="true" inert>
                      <img loading="lazy" src="/assets/images/companies/paypal.jpg" alt="PayPal builds with Node.js, JavaScript and React" className="report-slider_image" />
                    </div>
                    <div data-wf--slider-image--variant="base" className="report-slider_slide" role="group" aria-roledescription="slide" aria-label="10 of 14" aria-hidden="true" inert>
                      <img loading="lazy" src="/assets/images/companies/dropbox.jpg" alt="Dropbox builds with Python, TypeScript and React" className="report-slider_image" />
                    </div>
                    <div data-wf--slider-image--variant="base" className="report-slider_slide" role="group" aria-roledescription="slide" aria-label="11 of 14" aria-hidden="true" inert>
                      <img loading="lazy" src="/assets/images/companies/notion.jpg" alt="Notion builds with React, TypeScript and PostgreSQL" className="report-slider_image" />
                    </div>
                    <div data-wf--slider-image--variant="base" className="report-slider_slide" role="group" aria-roledescription="slide" aria-label="12 of 14" aria-hidden="true" inert>
                      <img loading="lazy" src="/assets/images/companies/pinterest.jpg" alt="Pinterest builds with Python, Django and React" className="report-slider_image" />
                    </div>
                    <div data-wf--slider-image--variant="base" className="report-slider_slide" role="group" aria-roledescription="slide" aria-label="13 of 14" aria-hidden="true" inert>
                      <img loading="lazy" src="/assets/images/companies/hulu.jpg" alt="Hulu builds with Next.js, React and Node.js" className="report-slider_image" />
                    </div>
                    <div data-wf--slider-image--variant="base" className="report-slider_slide" role="group" aria-roledescription="slide" aria-label="14 of 14" aria-hidden="true" inert>
                      <img loading="lazy" src="/assets/images/companies/shopify.jpg" alt="Shopify builds with React, TypeScript and Docker" className="report-slider_image" />
                    </div>
                  </div>
                </div>
                <div className="report-slider_controls is-image">
                  <div className="report-slider_bullets is-image">
                    <button type="button" aria-label="Go to slide 1" className="report-slider_bullet is-active" aria-current="true" />
                    <button type="button" aria-label="Go to slide 2" className="report-slider_bullet" />
                    <button type="button" aria-label="Go to slide 3" className="report-slider_bullet" />
                    <button type="button" aria-label="Go to slide 4" className="report-slider_bullet" />
                    <button type="button" aria-label="Go to slide 5" className="report-slider_bullet" />
                    <button type="button" aria-label="Go to slide 6" className="report-slider_bullet" />
                    <button type="button" aria-label="Go to slide 7" className="report-slider_bullet" />
                    <button type="button" aria-label="Go to slide 8" className="report-slider_bullet" />
                    <button type="button" aria-label="Go to slide 9" className="report-slider_bullet" />
                    <button type="button" aria-label="Go to slide 10" className="report-slider_bullet" />
                    <button type="button" aria-label="Go to slide 11" className="report-slider_bullet" />
                    <button type="button" aria-label="Go to slide 12" className="report-slider_bullet" />
                    <button type="button" aria-label="Go to slide 13" className="report-slider_bullet" />
                    <button type="button" aria-label="Go to slide 14" className="report-slider_bullet" />
                  </div>
                  <div className="report-slider_arrows is-image">
                    <button type="button" data-report-slider="prev" aria-label="Previous slide" className="report-slider_arrow is-image">
                      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" aria-hidden="true" className="report-slider_arrow-icon">
                        <path d="M19 12H5M11 6l-6 6 6 6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </button>
                    <button type="button" data-report-slider="next" aria-label="Next slide" className="report-slider_arrow is-image">
                      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" aria-hidden="true" className="report-slider_arrow-icon">
                        <path d="M5 12h14M13 6l6 6-6 6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
          <div id="bitscholar-lab" className="bsl" data-bsl="root" role="region" aria-label="The AI-Native Journey">
            <div className="bsl-wrap">
              <div className="bsl-panel bsl-journey">
                <div className="bsl-label">
                  <span>
                    THE AI-NATIVE JOURNEY
                  </span>
                  <i data-bsl="month">
                    MONTH 0 / 12
                  </i>
                </div>
                {" "}
                <div className="bsl-track" aria-hidden="true">
                  <i data-bsl="fill" />
                  <b data-bsl="marker" />
                </div>
                {" "}
                <div className="bsl-months" aria-hidden="true">
                  <span>
                    M0
                  </span>
                  <span>
                    M3
                  </span>
                  <span>
                    M6
                  </span>
                  <span>
                    M9
                  </span>
                  <span>
                    M12
                  </span>
                </div>
                {" "}
                <div className="bsl-flow">
                  <div className="bsl-stage" data-bsl-stage="0">
                    <small>
                      SEMESTER 1 · M1–3
                    </small>
                    <h3 className="bsl-disp">
                      Foundations
                    </h3>
                    <p>
                      Web basics, React and Node.js. Ships Project 1.
                    </p>
                    {" "}
                    <div className="bsl-logos">
                      <img src="/assets/images/tech/html5.svg" alt="HTML5" />
                      <img src="/assets/images/tech/javascript.svg" alt="JavaScript" />
                      <img src="/assets/images/tech/typescript.svg" alt="TypeScript" />
                      <img src="/assets/images/tech/git.svg" alt="Git" />
                    </div>
                  </div>
                  {" "}
                  <div className="bsl-wire" data-bsl-wire="0">
                    <i />
                  </div>
                  {" "}
                  <div className="bsl-stage" data-bsl-stage="1">
                    <small>
                      SEMESTER 2 · M4–6
                    </small>
                    <h3 className="bsl-disp">
                      Full-stack apps
                    </h3>
                    <p>
                      Next.js, APIs, databases and Python. Ships Project 2.
                    </p>
                    {" "}
                    <div className="bsl-logos">
                      <img src="/assets/images/tech/nextjs.svg" alt="Next.js" />
                      <img src="/assets/images/tech/react.svg" alt="React" />
                      <img src="/assets/images/tech/postgresql.svg" alt="PostgreSQL" />
                      <img src="/assets/images/tech/python.svg" alt="Python" />
                    </div>
                  </div>
                  {" "}
                  <div className="bsl-wire" data-bsl-wire="1">
                    <i />
                  </div>
                  {" "}
                  <div className="bsl-stage" data-bsl-stage="2">
                    <small>
                      SEMESTER 3 · M7–9
                    </small>
                    <h3 className="bsl-disp">
                      Backend &amp; DevOps
                    </h3>
                    <p>
                      Django, CI/CD, containers and system design. Ships Project 3.
                    </p>
                    {" "}
                    <div className="bsl-logos">
                      <img src="/assets/images/tech/django.svg" alt="Django" />
                      <img src="/assets/images/tech/docker.svg" alt="Docker" />
                      <img src="/assets/images/tech/github.svg" alt="GitHub" />
                    </div>
                  </div>
                  {" "}
                  <div className="bsl-wire" data-bsl-wire="2">
                    <i />
                  </div>
                  {" "}
                  <div className="bsl-stage" data-bsl-stage="3">
                    <small>
                      SEMESTER 4 · M10–12
                    </small>
                    <h3 className="bsl-disp">
                      AI &amp; agents
                    </h3>
                    <p>
                      LLMs, RAG, MCP tools and autonomous agents. Ships Project 4.
                    </p>
                    {" "}
                    <div className="bsl-logos">
                      <span className="bsl-chip">
                        LLMs
                      </span>
                      <span className="bsl-chip">
                        RAG
                      </span>
                      <span className="bsl-chip">
                        MCP
                      </span>
                      <span className="bsl-chip">
                        Agents
                      </span>
                    </div>
                  </div>
                  {" "}
                  <div className="bsl-wire" data-bsl-wire="3">
                    <i />
                  </div>
                  {" "}
                  <div className="bsl-stage bsl-goal" data-bsl-stage="4">
                    <span className="gi">
                      <svg width="22" height="22" viewBox="0 0 24 24">
                        <path d="M12 2.5l2.3 6.2 6.2 2.3-6.2 2.3L12 19.5l-2.3-6.2L3.5 11l6.2-2.3z" fill="#fff" />
                      </svg>
                    </span>
                    {" "}
                    <small>
                      OUTPUT
                    </small>
                    <h3 className="bsl-disp">
                      AI-Native Full-Stack Engineer
                    </h3>
                    <p>
                      4 deployed projects and a portfolio employers can check.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}