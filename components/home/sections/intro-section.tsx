// Homepage: "Most AI projects never reach real usersand AI-Native Full-Stack Engineers close that gap".
// Ported from the Webflow export with the same markup and classes, so the page looks the same.
export function IntroSection() {
  return (
    <section id="intro-fde-academy" className="section_fde-academy-intro">
      <div className="padding-global padding-section-medium">
        <div className="container-large">
          <div className="text-align-center">
            <div className="margin-bottom margin-small">
              <div className="max-width-large align-center">
                <h2 className="heading-style-h4 font-heading text-weight-medium">
                  <span className="text-weight-bold">
                    Most AI projects never reach real users
                  </span>
                  <br />
                  and AI-Native Full-Stack Engineers close that gap
                </h2>
              </div>
            </div>
          </div>
          <img loading="lazy" src="/assets/images/hand-you-piece.avif" alt="A hand placing a puzzle piece labelled YOU into the gap" className="img-hand-fde" />
          <div data-wf--spacer--variant="18" className="spacer w-variant-ac026394-ba6c-f820-85e2-3271185bd7f4" />
          <div className="margin-bottom margin-large">
            <div className="text-align-center">
              <div className="max-width-xlarge align-center">
                <div className="margin-bottom margin-small">
                  <h2 className="heading-style-h3 font-heading-bold">
                    Join a structured 12-month pathway to become an{" "}
                    <span className="text-gradient">
                      AI-Native Full-Stack Engineer.
                    </span>
                  </h2>
                </div>
                <div className="text-weight-normal">
                  <p className="text-size-large text-color-lighter">
                    Built and taught by engineers who ship real web apps and AI systems.
                  </p>
                </div>
              </div>
              <div data-wf--spacer--variant="3" className="spacer w-variant-65e8100d-93ee-affb-7de9-cd769c6e9c88" />
              <div data-player-muted="false" className="bunny-player" data-player-fullscreen="false" data-player-activated="false" data-player-autoplay="false" data-bunny-player-init="" data-player-hover="idle" data-player-src="/assets/videos/bitscholar-ai-native-promo-1080p.mp4" data-player-status="idle" data-player-update-size="true" data-player-lazy="true">
                <div className="w-embed" />
                <div data-player-before="" className="bunny-player__before" />
                <video preload="none" width="1920" height="1080" poster="/assets/images/bitscholar-ai-native-promo-poster.webp" playsInline className="bunny-player__video" muted webkit-playsinline="" disableRemotePlayback />
                <div className="card-image bunny-player__placeholder w-embed">
                  <img src="/assets/images/bitscholar-ai-native-promo-poster.webp" alt="" width="1920" height="1080" loading="lazy" className="card-image radius-medium" style={{ display: "block", width: "100%", height: "100%", objectFit: "cover" }} />
                </div>
                <div className="bunny-player__dark" />
                <div data-player-control="playpause" className="bunny-player__playpause">
                  <div className="bunny-player__big-btn color">
                    <svg xmlns="http://www.w3.org/2000/svg" width="100%" viewBox="0 0 24 24" fill="none" className="bunny-player__pause-svg">
                      <path d="M16 5V19" stroke="currentColor" strokeWidth="3" strokeMiterlimit="10" />
                      <path d="M8 5V19" stroke="currentColor" strokeWidth="3" strokeMiterlimit="10" />
                    </svg>
                    <img src="/assets/images/6aab02ac248cbbf423ade312_play.svg" loading="lazy" alt="" className="bunny-player__play-svg center" />
                  </div>
                </div>
                <div className="bunny-player__interface">
                  <div className="bunny-player__interface-fade" />
                  <div className="bunny-player__interface-bottom">
                    <div data-player-control="playpause" className="bunny-player__toggle-playpause">
                      <svg xmlns="http://www.w3.org/2000/svg" width="100%" viewBox="0 0 24 24" fill="none" className="bunny-player__pause-svg">
                        <path d="M16 5V19" stroke="currentColor" strokeWidth="3" strokeMiterlimit="10" />
                        <path d="M8 5V19" stroke="currentColor" strokeWidth="3" strokeMiterlimit="10" />
                      </svg>
                      <svg xmlns="http://www.w3.org/2000/svg" width="100%" viewBox="0 0 24 24" fill="none" className="bunny-player__play-svg">
                        <path d="M6 12V5.01109C6 4.05131 7.03685 3.4496 7.87017 3.92579L14 7.42855L20.1007 10.9147C20.9405 11.3945 20.9405 12.6054 20.1007 13.0853L14 16.5714L7.87017 20.0742C7.03685 20.5503 6 19.9486 6 18.9889V12Z" fill="currentColor" />
                      </svg>
                    </div>
                    <div className="bunny-player__time">
                      <p data-player-time-progress="" className="bunny-player__text">
                        00:00
                      </p>
                      <p className="bunny-player__text is--transparent">
                        /
                      </p>
                      <p data-player-time-duration="" className="bunny-player__text is--transparent">
                        00:00
                      </p>
                    </div>
                    <div data-player-timeline="" className="bunny-player__timeline">
                      <div className="bunny-player__timeline-bar">
                        <div className="bunny-player__timeline-bg" />
                        <div data-player-buffered="" className="bunny-player__timeline-buffered" />
                        <div data-player-progress="" className="bunny-player__timeline-progress" />
                      </div>
                      <div data-player-timeline-handle="" className="bunny-player__timeline-handle" />
                    </div>
                    <div className="bunny-player__interface-btns">
                      <div data-player-control="mute" className="bunny-player__toggle-mute">
                        <svg xmlns="http://www.w3.org/2000/svg" width="100%" viewBox="0 0 24 24" fill="none" className="bunny-player__volume-up-svg">
                          <path d="M3 8.99998V15H7L12 20V3.99998L7 8.99998H3ZM16.5 12C16.5 10.23 15.48 8.70998 14 7.96998V16.02C15.48 15.29 16.5 13.77 16.5 12ZM14 3.22998V5.28998C16.89 6.14998 19 8.82998 19 12C19 15.17 16.89 17.85 14 18.71V20.77C18.01 19.86 21 16.28 21 12C21 7.71998 18.01 4.13998 14 3.22998Z" fill="currentColor" />
                        </svg>
                        <svg xmlns="http://www.w3.org/2000/svg" width="100%" viewBox="0 0 24 24" fill="none" className="bunny-player__volume-mute-svg">
                          <path d="M16.5 12C16.5 10.23 15.48 8.71 14 7.97V10.18L16.45 12.63C16.48 12.43 16.5 12.22 16.5 12ZM19 12C19 12.94 18.8 13.82 18.46 14.64L19.97 16.15C20.63 14.91 21 13.5 21 12C21 7.72 18.01 4.14 14 3.23V5.29C16.89 6.15 19 8.83 19 12ZM4.27 3L3 4.27L7.73 9H3V15H7L12 20V13.27L16.25 17.52C15.58 18.04 14.83 18.45 14 18.7V20.76C15.38 20.45 16.63 19.81 17.69 18.95L19.73 21L21 19.73L12 10.73L4.27 3ZM12 4L9.91 6.09L12 8.18V4Z" fill="currentColor" />
                        </svg>
                      </div>
                      <div data-player-control="fullscreen" className="bunny-player__toggle-fullscreen">
                        <svg xmlns="http://www.w3.org/2000/svg" width="100%" viewBox="0 0 24 24" fill="none" className="bunny-player__fullscreen-scale-svg">
                          <rect x="3" y="14" width="2" height="7" fill="currentColor" />
                          <rect x="3" y="3" width="2" height="7" fill="currentColor" />
                          <rect x="19" y="3" width="2" height="7" fill="currentColor" />
                          <rect x="19" y="14" width="2" height="7" fill="currentColor" />
                          <rect x="3" y="19" width="7" height="2" fill="currentColor" />
                          <rect x="14" y="19" width="7" height="2" fill="currentColor" />
                          <rect x="3" y="3" width="7" height="2" fill="currentColor" />
                          <rect x="14" y="3" width="7" height="2" fill="currentColor" />
                        </svg>
                        <svg xmlns="http://www.w3.org/2000/svg" width="100%" viewBox="0 0 24 24" fill="none" className="bunny-player__fullscreen-shrink-svg">
                          <rect x="7" y="2" width="2" height="7" fill="currentColor" />
                          <rect x="15" y="2" width="2" height="7" fill="currentColor" />
                          <rect x="15" y="15" width="2" height="7" fill="currentColor" />
                          <rect x="8" y="15" width="2" height="7" fill="currentColor" />
                          <rect x="2" y="7" width="7" height="2" fill="currentColor" />
                          <rect x="3" y="15" width="7" height="2" fill="currentColor" />
                          <rect x="15" y="7" width="7" height="2" fill="currentColor" />
                          <rect x="15" y="15" width="7" height="2" fill="currentColor" />
                        </svg>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="bunny-player__loading">
                  <svg xmlns="http://www.w3.org/2000/svg" xmlnsXlink="http://www.w3.org/1999/xlink" version="1.1" id="L9" x="0px" y="0px" viewBox="0 0 100 100" enableBackground="new 0 0 0 0" xmlSpace="preserve" width="100%" fill="none" className="bunny-player__loading-svg vimeo-player__loading-svg">
                    <path fill="currentColor" d="M73,50c0-12.7-10.3-23-23-23S27,37.3,27,50 M30.9,50c0-10.5,8.5-19.1,19.1-19.1S69.1,39.5,69.1,50">
                      <animateTransform attributeName="transform" attributeType="XML" type="rotate" dur="1s" from="0 50 50" to="360 50 50" repeatCount="indefinite" />
                    </path>
                  </svg>
                </div>
              </div>
              <dialog data-wf--modal--variant="video" data-modal-target="modal-video" data-show-in-designer="false" className="modal_dialog">
                <div className="u-embed-css w-embed" />
                <div className="modal_inner">
                  <div data-modal-close="" className="modal_backdrop" />
                  <div className="modal_content w-variant-701517dd-ee5d-cd3d-b323-471f13b1c900">
                    <div className="modal_close">
                      <div data-modal-close=" " autoFocus data-button=" " data-trigger="hover focus" className="button_close_wrap">
                        <div className="button_close_element">
                          <div aria-hidden="true" className="button_close_icon">
                            <svg xmlns="http://www.w3.org/2000/svg" width="100%" viewBox="0 0 26 26" fill="none" aria-hidden="true" className="u-svg">
                              <path d="M2 2L24.6274 24.6274" className="u-path" />
                              <path d="M2 25L24.6274 2.37258" className="u-path" />
                            </svg>
                          </div>
                        </div>
                        <div className="clickable_wrap u-cover-absolute" />
                      </div>
                    </div>
                    <div data-lenis-prevent=" " data-modal-scroll="" className="modal_scroll w-variant-701517dd-ee5d-cd3d-b323-471f13b1c900">
                      <div className="modal_slot">
                        <div className="video-embed-css w-embed" />
                        <div data-embed="" className="youtube">
                          <div className="play-button" />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="u-embed-js w-embed w-script" />
              </dialog>
            </div>
          </div>
        </div>
      </div>
      <img loading="lazy" src="/assets/images/puzzle-blocks-bitscholar.svg" alt="" className="img-left-right-blocks-puzzle" />
    </section>
  );
}