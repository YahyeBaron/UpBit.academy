// Homepage: "The AI-Native Full-Stack Engineer".
// Ported from the Webflow export with the same markup and classes, so the page looks the same.
export function HeroSection() {
  return (
    <section id="header" className="section_header" style={{ position: "relative", overflow: "hidden", marginTop: "0", paddingTop: "0", width: "100%" }}>
      <div className="padding-global padding-section-medium add-hero-padding" style={{ position: "relative", zIndex: "1" }}>
        <div className="container-large">
          <div className="w-layout-grid header_content">
            <div className="header_content-left">
              <div className="margin-bottom margin-small">
                <h1 className="heading-style-h1-small" style={{ letterSpacing: "-.04em" }}>
                  The AI-Native Full-Stack Engineer
                </h1>
              </div>
              <p className="heading-style-h5 space-grotext-regular">
                From your first web page to production apps and autonomous AI agents.
              </p>
              <div className="margin-top margin-medium">
                <div className="button-group">
                  <a href="/courses" className="button is-chamfer w-button">
                    Explore courses
                  </a>
                  <a href="/roadmap" className="button is-chamfer is-white2 w-button">
                    View curriculum
                  </a>
                </div>
              </div>
              <div className="margin-top margin-large">
                <div className="info_stat">
                  <div className="info_pro_wrap">
                    <div className="text-small-mobile font-heading">
                      4{" "}
                      <br />
                      Semesters
                    </div>
                  </div>
                  <div className="live_prog_info" />
                  <div className="info_pro_wrap">
                    <div className="text-small-mobile font-heading-bold">
                      4
                      <br />
                      Real Projects
                    </div>
                  </div>
                  <div className="live_prog_info" />
                  <div className="info_pro_wrap">
                    <div className="text-small-mobile font-heading">
                      From Web Basics to AI Agents
                    </div>
                  </div>
                  <svg xmlns="http://www.w3.org/2000/svg" width="100%" viewBox="0 0 5 5" fill="none" className="plus_icon">
                    <path d="M0 1.98603H1.99V0H3.01V1.98603H5V3.00399H3.01V5H1.99V3.00399H0V1.98603Z" fill="#FF4D9E" />
                  </svg>
                  <svg xmlns="http://www.w3.org/2000/svg" width="100%" viewBox="0 0 5 5" fill="none" className="plus_icon top-right">
                    <path d="M0 1.98603H1.99V0H3.01V1.98603H5V3.00399H3.01V5H1.99V3.00399H0V1.98603Z" fill="#FF4D9E" />
                  </svg>
                  <svg xmlns="http://www.w3.org/2000/svg" width="100%" viewBox="0 0 5 5" fill="none" className="plus_icon bottom_left">
                    <path d="M0 1.98603H1.99V0H3.01V1.98603H5V3.00399H3.01V5H1.99V3.00399H0V1.98603Z" fill="#FF4D9E" />
                  </svg>
                  <svg xmlns="http://www.w3.org/2000/svg" width="100%" viewBox="0 0 5 5" fill="none" className="plus_icon bottom_right">
                    <path d="M0 1.98603H1.99V0H3.01V1.98603H5V3.00399H3.01V5H1.99V3.00399H0V1.98603Z" fill="#FF4D9E" />
                  </svg>
                </div>
              </div>
            </div>
            <div id="otp-form-wrapper" className="header_form-wrapper w-node-_59e77453-e717-5004-0b42-0b96402e5a9c-84842e95">
              <div id="otp-form" className="form_fde form-class otp-form-wrapper fde-new w-form">
                <div className="start-date">
                  <div className="text-align-center">
                    <span className="text-weight-normal">
                      Next Cohort Start Date
                    </span>
                    :{" "}
                    <span className="text-weight-bold">
                      14th December, 2026
                    </span>
                  </div>
                </div>
                <div className="spacer-medium" />
                <form id="wf-form-Form" name="wf-form-Form" data-name="Form" data-redirect="#" method="get" className="form_form" data-wf-page-id="697c1ba50a3d9d8d84842e95" data-wf-element-id="59e77453-e717-5004-0b42-0b96402e5aa2" aria-label="Form" {...{ "redirect": "#" }}>
                  <div className="w-layout-grid form_grid">
                    <div className="form_field-wrapper">
                      <label htmlFor="name" className="form_label fde">
                        Full Name
                      </label>
                      <input className="form_input first-name w-input" maxLength={256} name="Full-Name" data-name="Full Name" placeholder="John Doe" type="text" id="name" required />
                    </div>
                    <div className="form_field-wrapper">
                      <label htmlFor="email" className="form_label fde">
                        Email
                      </label>
                      <input className="form_input email-address w-input" maxLength={256} name="Email" data-name="Email" placeholder="john@gmail.com" type="email" id="email" required />
                    </div>
                  </div>
                  <div className="w-layout-grid form_grid">
                    <div className="form_field-wrapper">
                      <label htmlFor="Degree" className="form_label fde">
                        Degree
                      </label>
                      <select id="Degree" name="Degree" data-name="Degree" required className="form_input degree w-select">
                        <option value="">
                          Select one...
                        </option>
                        <option value="B.Tech/M.Tech">
                          B.Tech/M.Tech
                        </option>
                        <option value="BSc/MSc">
                          BSc/MSc
                        </option>
                        <option value="BCA/MCA">
                          BCA/MCA
                        </option>
                        <option value="Other">
                          Other
                        </option>
                      </select>
                    </div>
                    <div className="form_field-wrapper">
                      <label htmlFor="graduation-year" className="form_label fde">
                        Graduation Year
                      </label>
                      <input className="form_input graduation-year w-input" maxLength={256} name="Graduation-Year" data-name="Graduation Year" placeholder="2019" type="number" id="graduation-year" required />
                    </div>
                  </div>
                  <div className="form_field-wrapper">
                    <label htmlFor="designation" className="form_label fde">
                      Designation
                    </label>
                    <input className="form_input designation w-input" maxLength={256} name="Designation" data-name="Designation" placeholder="SDE-II" type="text" id="designation" required />
                  </div>
                  <div className="form_field-wrapper">
                    <label htmlFor="phone" className="form_label fde">
                      Phone Number
                    </label>
                    <div className="flex-horizontal">
                      <input className="form_input phone-number phone-input w-input" autoComplete="tel" maxLength={10} name="Phone-Number" inputMode="numeric" data-name="Phone Number" pattern={"[6-9][0-9]{9}"} placeholder="6789123450" type="tel" id="phone" required />
                      <a id="send-otp-btn" href="#" className="button-otp send-otp-btn-final w-button">
                        Send OTP
                      </a>
                    </div>
                  </div>
                  <div id="otp-section" className="otp-section">
                    <div className="flex-horizontal-center _0-5rem">
                      <label htmlFor="otp-input" className="form_label">
                        Enter OTP
                      </label>
                      <label htmlFor="otp-input" className="otp-sent-message">
                        (OTP sent. Check your Phone)
                      </label>
                    </div>
                    <input className="form_input otp otp-input w-input" maxLength={256} name="otp-input" data-name="otp-input" placeholder="000000" type="text" id="otp-input" required />
                    <p className="otp-error-msg">
                      * Verify your phone number before submitting. Click on 'Send OTP' button and Verify first.
                    </p>
                    <input type="button" data-wait="Please wait..." id="verify-btn" className="button is-form-submit verify-btn w-button" defaultValue="Verify OTP" />
                    <div className="spacer-xsmall" />
                    <a id="resend-btn" href="#" className="resend-btn">
                      Resend OTP
                    </a>
                    <div id="status-message" />
                  </div>
                  <input type="submit" data-wait="Please wait..." className="button is-form-submit is-disabled submit-btn w-button" defaultValue="Request a callback" />
                  <p className="submit-form-otp-message">
                    * Verify your phone number before submitting. Click on 'Send OTP' button and Verify first.
                  </p>
                </form>
                <div className="form_message-success w-form-done" tabIndex={-1} role="region" aria-label="Form success">
                  <div>
                    Thank you! Your submission has been received!
                  </div>
                </div>
                <div className="form_message-error w-form-fail" tabIndex={-1} role="region" aria-label="Form failure">
                  <div>
                    Oops! Something went wrong while submitting the form.
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <img fetchPriority="high" src="/assets/images/hero-bg.jpg" alt="" aria-hidden="true" width="3200" height="1600" loading="eager" className="background-img" style={{ position: "absolute", top: "0", left: "0", right: "0", bottom: "0", width: "100%", height: "100%", objectFit: "cover", objectPosition: "top left", zIndex: "0", pointerEvents: "none", opacity: "1" }} />
    </section>
  );
}