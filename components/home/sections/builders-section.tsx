// Homepage: "Built for builders. Not just another online course.".
// Ported from the Webflow export with the same markup and classes, so the page looks the same.
export function BuildersSection() {
  return (
    <section id="what-difference" className="section_different theme-light overflow-hidden">
      <div className="padding-global padding-section-medium">
        <div className="container-large">
          <div className="margin-bottom margin-large">
            <div className="margin-bottom margin-xsmall">
              <h2 className="heading-style-h3">
                Built for{" "}
                <span className="text-gradient text-weight-bold">
                  builders
                </span>
                . Not just another online course.
              </h2>
            </div>
            <p className="text-size-medium text-color-secondary">
              Everything in the program is designed around shipping real software.
            </p>
          </div>
          <div data-swiper-group="" className="swiper-group">
            <div data-swiper-wrap="" className="swiper ">
              <div className="swiper-wrapper stretch" aria-live="polite">
                <div className="swiper-slide highlight-borders" role="group" aria-label="1 / 4">
                  <div className="card_webinar higlight">
                    <div className="flex-vertical _0-75rem">
                      <p className="text-size-small">
                        01
                      </p>
                      <h3 className="text-size-large bold-small">
                        Projects, not lectures
                      </h3>
                      <p className="text-size-small text-color-secondary">
                        Every semester ends with a real project, so you learn by building, not by watching videos.
                      </p>
                    </div>
                  </div>
                </div>
                <div className="swiper-slide highlight-borders" role="group" aria-label="2 / 4">
                  <div className="card_webinar higlight">
                    <div className="flex-vertical _0-75rem">
                      <p className="text-size-small">
                        02
                      </p>
                      <h3 className="text-size-large bold-small">
                        Always up to date
                      </h3>
                      <p className="text-size-small text-color-secondary">
                        We update the syllabus as tools and AI practices change, so you learn what engineering teams use today.
                      </p>
                    </div>
                  </div>
                </div>
                <div className="swiper-slide highlight-borders" role="group" aria-label="3 / 4">
                  <div className="card_webinar higlight">
                    <div className="flex-vertical _0-75rem">
                      <p className="text-size-small">
                        03
                      </p>
                      <h3 className="text-size-large bold-small">
                        Learn with peers
                      </h3>
                      <p className="text-size-small text-color-secondary">
                        You learn alongside people at your level, review each other's code, and grow together.
                      </p>
                    </div>
                  </div>
                </div>
                <div className="swiper-slide highlight-borders" role="group" aria-label="4 / 4">
                  <div className="card_webinar higlight">
                    <div className="flex-vertical _0-75rem">
                      <p className="text-size-small">
                        04
                      </p>
                      <h3 className="text-size-large bold-small">
                        A real portfolio
                      </h3>
                      <p className="text-size-small text-color-secondary">
                        You finish with four deployed projects you can demo and show to employers.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            <div className="swiper-navigation top-right">
              <button data-swiper-prev="" className="swiper-navigation__button dark" tabIndex={0} aria-label="Previous slide">
                <svg xmlns="http://www.w3.org/2000/svg" width="100%" viewBox="0 0 24 24" fill="none" className="swiper-navigation__button-arorw is--prev">
                  <path d="M14 19L21 12L14 5" stroke="currentColor" strokeMiterlimit="10" strokeWidth="2" />
                  <path d="M21 12H2" stroke="currentColor" strokeMiterlimit="10" strokeWidth="2" />
                </svg>
              </button>
              <div className="swiper-pagination" />
              <button data-swiper-next="" className="swiper-navigation__button dark" tabIndex={0} aria-label="Next slide">
                <svg xmlns="http://www.w3.org/2000/svg" width="100%" viewBox="0 0 24 24" fill="none" className="swiper-navigation__button-arorw">
                  <path d="M14 19L21 12L14 5" stroke="currentColor" strokeMiterlimit="10" strokeWidth="2" />
                  <path d="M21 12H2" stroke="currentColor" strokeMiterlimit="10" strokeWidth="2" />
                </svg>
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}