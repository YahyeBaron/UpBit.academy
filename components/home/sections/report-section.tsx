// Homepage: "The market told uswhat's missing".
// Ported from the Webflow export with the same markup and classes, so the page looks the same.
export function ReportSection() {
  return (
    <section id="blog" className="section_retreat">
      <div className="padding-global padding-section-medium">
        <div className="container-large">
          <div>
            <div data-wf--spacer--variant="4" className="spacer w-variant-c7c4eb69-0a96-cf4d-5f28-c4b5ac244843" />
            <div className="bsr" data-bsr="root">
              <div className="bsr-bg" aria-hidden="true">
                <div className="bsr-grid" />
                <div className="bsr-glow is-ice" />
                <div className="bsr-glow is-red" />
              </div>
              <div className="bsr-copy">
                <h3 className="bsr-title bsr-disp">
                  The market told us
                  <br />
                  <span>
                    what's missing
                  </span>
                </h3>
                <p className="bsr-sub">
                  We partnered with AIM Research to ask top tech companies what they need, want, and can't find. Here's a snapshot of what came back.
                </p>
                <ul className="bsr-list">
                  <li>
                    <b>
                      01
                    </b>
                    Where AFE hiring demand is heading
                  </li>
                  <li>
                    <b>
                      02
                    </b>
                    The skills companies can't find
                  </li>
                  <li>
                    <b>
                      03
                    </b>
                    Salary benchmarks across India &amp; global markets
                  </li>
                </ul>
                <div className="bsr-cta">
                  <a data-modal-trigger="modal-aim-report" href="#" className="button is-chamfer is-white w-button">
                    Download AFE Jobs Report
                  </a>
                  <span className="bsr-note">
                    Free PDF · BitScholar × AIM Research
                  </span>
                </div>
              </div>
              <div className="bsr-stage" role="img" aria-label="Cover of the report 'The AI-Native Engineer Talent Landscape' by BitScholar Academy and AIM Research, September 2026.">
                <div className="bsr-floor" />
                <div className="bsr-book" aria-hidden="true">
                  <div className="bsr-back" />
                  <div className="bsr-pages" />
                  <div className="bsr-face">
                    <div className="bsr-cgrid" />
                    <div className="bsr-ctop">
                      <img src="/brand/01-Logo-Full-Horizontal/svg/bitscholar-academy-logo-full-horizontal-for-dark-bg.svg" alt="BitScholar Academy" />
                      <span>
                        × AIM RESEARCH
                      </span>
                    </div>
                    <div className="bsr-ctag">
                      TALENT REPORT 2026
                    </div>
                    <p className="bsr-ctitle bsr-disp">
                      The{" "}
                      <em>
                        AI-Native Engineer
                      </em>
                      {" "}talent landscape
                    </p>
                    <div className="bsr-bars">
                      <span style={{ height: "34%", animationDelay: ".05s" }} />
                      <span style={{ height: "52%", animationDelay: ".12s" }} />
                      <span style={{ height: "41%", animationDelay: ".19s" }} />
                      <span style={{ height: "66%", animationDelay: ".26s" }} />
                      <span style={{ height: "58%", animationDelay: ".33s" }} />
                      <span style={{ height: "80%", animationDelay: ".4s" }} />
                      <span className="is-red" style={{ height: "100%", animationDelay: ".47s" }} />
                    </div>
                    <div className="bsr-cfoot">
                      <span>
                        BITSCHOLAR ACADEMY
                      </span>
                      <span>
                        SEPTEMBER 2026
                      </span>
                    </div>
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