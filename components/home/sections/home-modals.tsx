// Homepage: shared embed styles and the contact, brochure and report modals.
// Ported from the Webflow export with the same markup and classes, so the page looks the same.
export function HomeModals() {
  return (
    <>
      <div className="global-styles w-embed" />
      <dialog data-wf--modal--variant="small" data-modal-target="modal-contact" data-show-in-designer="false" className="modal_dialog">
        <div className="u-embed-css w-embed" />
        <div className="modal_inner">
          <div data-modal-close="" className="modal_backdrop" />
          <div className="modal_content">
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
            <div data-lenis-prevent=" " data-modal-scroll="" className="modal_scroll">
              <div className="modal_slot">
                <div className="contact-modal-wrap">
                  <h2 className="heading-style-h5">
                    Claim your free 15-min career consultation now
                  </h2>
                  <p className="text-size-small text-color-secondary">
                    Get a quick consultation and boost your chances of landing top AFE roles with BitScholar Academy.
                  </p>
                  <div className="flex-horizontal-center _0-5rem">
                    <div className="icon-1x1-xsmall">
                      <svg xmlns="http://www.w3.org/2000/svg" width="100%" viewBox="0 0 24 24" fill="none">
                        <path d="M21.5 18L14.8571 12M9.14286 12L2.50003 18M2 7L10.1649 12.7154C10.8261 13.1783 11.1567 13.4097 11.5163 13.4993C11.8339 13.5785 12.1661 13.5785 12.4837 13.4993C12.8433 13.4097 13.1739 13.1783 13.8351 12.7154L22 7M6.8 20H17.2C18.8802 20 19.7202 20 20.362 19.673C20.9265 19.3854 21.3854 18.9265 21.673 18.362C22 17.7202 22 16.8802 22 15.2V8.8C22 7.11984 22 6.27976 21.673 5.63803C21.3854 5.07354 20.9265 4.6146 20.362 4.32698C19.7202 4 18.8802 4 17.2 4H6.8C5.11984 4 4.27976 4 3.63803 4.32698C3.07354 4.6146 2.6146 5.07354 2.32698 5.63803C2 6.27976 2 7.11984 2 8.8V15.2C2 16.8802 2 17.7202 2.32698 18.362C2.6146 18.9265 3.07354 19.3854 3.63803 19.673C4.27976 20 5.11984 20 6.8 20Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </div>
                    <a href="#" className="text-style-link text-color-primary">
                      info@bitscholar.academy{" "}
                    </a>
                  </div>
                  <div className="flex-horizontal-center _0-5rem">
                    <div className="flex-horizontal wrap-down">
                      <div className="icon-1x1-xsmall">
                        <svg xmlns="http://www.w3.org/2000/svg" width="100%" viewBox="0 0 24 24" fill="none">
                          <path d="M8.38028 8.85323C9.07627 10.3028 10.0251 11.6615 11.2266 12.8631C12.4282 14.0646 13.7869 15.0134 15.2365 15.7094C15.3612 15.7693 15.4235 15.7992 15.5024 15.8222C15.7828 15.904 16.127 15.8453 16.3644 15.6752C16.4313 15.6274 16.4884 15.5702 16.6027 15.4559C16.9523 15.1063 17.1271 14.9315 17.3029 14.8172C17.9658 14.3862 18.8204 14.3862 19.4833 14.8172C19.6591 14.9315 19.8339 15.1063 20.1835 15.4559L20.3783 15.6508C20.9098 16.1822 21.1755 16.448 21.3198 16.7333C21.6069 17.3009 21.6069 17.9712 21.3198 18.5387C21.1755 18.8241 20.9098 19.0898 20.3783 19.6213L20.2207 19.7789C19.6911 20.3085 19.4263 20.5733 19.0662 20.7756C18.6667 21 18.0462 21.1614 17.588 21.16C17.1751 21.1588 16.8928 21.0787 16.3284 20.9185C13.295 20.0575 10.4326 18.433 8.04466 16.045C5.65668 13.6571 4.03221 10.7947 3.17124 7.76131C3.01103 7.19687 2.93092 6.91464 2.9297 6.5017C2.92833 6.04347 3.08969 5.42298 3.31411 5.02348C3.51636 4.66345 3.78117 4.39863 4.3108 3.86901L4.46843 3.71138C4.99987 3.17993 5.2656 2.91421 5.55098 2.76987C6.11854 2.4828 6.7888 2.4828 7.35636 2.76987C7.64174 2.91421 7.90747 3.17993 8.43891 3.71138L8.63378 3.90625C8.98338 4.25585 9.15819 4.43065 9.27247 4.60643C9.70347 5.26932 9.70347 6.1239 9.27247 6.78679C9.15819 6.96257 8.98338 7.13738 8.63378 7.48698C8.51947 7.60129 8.46231 7.65845 8.41447 7.72526C8.24446 7.96269 8.18576 8.30695 8.26748 8.5873C8.29048 8.6662 8.32041 8.72854 8.38028 8.85323Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      </div>
                      <a href="#" className="text-style-link text-color-primary">
                        +91 9217395923
                      </a>
                    </div>
                  </div>
                  <div data-whatsapp-modal-trigger="" className="whatsapp-modal__btn hide">
                    <svg xmlns="http://www.w3.org/2000/svg" width="100%" viewBox="0 0 24 24" fill="none" className="whatsapp-modal__icon-svg">
                      <path fillRule="evenodd" clipRule="evenodd" d="M19.049 4.90701C17.3493 3.20721 15.0898 2.18312 12.6912 2.02547C10.2926 1.86782 7.91847 2.58735 6.01096 4.05007C4.10345 5.51278 2.7926 7.61896 2.32257 9.97633C1.85254 12.3337 2.25535 14.7816 3.456 16.864L2.049 22L7.3 20.621C8.75245 21.4124 10.3799 21.8277 12.034 21.829C13.9949 21.8301 15.912 21.2495 17.5429 20.1607C19.1737 19.072 20.445 17.5239 21.1958 15.7125C21.9467 13.9011 22.1434 11.9077 21.7611 9.98441C21.3788 8.06116 20.4346 6.29453 19.048 4.90801L19.049 4.90701ZM12.041 20.157C10.5648 20.1573 9.11572 19.76 7.846 19.007L7.546 18.827L4.428 19.644L5.261 16.605L5.066 16.293C4.38658 15.2118 3.96778 13.9875 3.84265 12.7167C3.71752 11.4459 3.88948 10.1634 4.34497 8.97049C4.80045 7.77755 5.52699 6.70681 6.46722 5.84279C7.40746 4.97877 8.53566 4.34513 9.76277 3.99188C10.9899 3.63863 12.2823 3.57544 13.538 3.8073C14.7937 4.03916 15.9783 4.55973 16.9984 5.3279C18.0184 6.09608 18.8459 7.09084 19.4156 8.23366C19.9853 9.37647 20.2816 10.6361 20.281 11.913C20.2778 14.0977 19.4088 16.192 17.8642 17.7371C16.3197 19.2822 14.2257 20.153 12.041 20.157ZM16.557 13.985C16.311 13.86 15.092 13.263 14.865 13.185C14.638 13.107 14.474 13.06 14.306 13.31C14.138 13.56 13.666 14.11 13.521 14.283C13.376 14.456 13.233 14.47 12.986 14.345C12.2559 14.0533 11.5819 13.6371 10.994 13.115C10.4534 12.6137 9.98909 12.0359 9.616 11.4C9.471 11.154 9.6 11.018 9.726 10.9C9.852 10.782 9.972 10.611 10.097 10.466C10.1992 10.3409 10.2824 10.2014 10.344 10.052C10.3769 9.98367 10.3922 9.90823 10.3887 9.83248C10.3852 9.75674 10.363 9.68304 10.324 9.61801C10.261 9.49301 9.765 8.27401 9.562 7.77801C9.359 7.28201 9.156 7.35201 9 7.34401C8.844 7.33601 8.69 7.33601 8.527 7.33601C8.40171 7.33967 8.2785 7.36898 8.16498 7.42213C8.05147 7.47527 7.95005 7.55113 7.867 7.64501C7.58693 7.9105 7.36521 8.23139 7.21594 8.58725C7.06667 8.94312 6.99313 9.32616 7 9.71201C7.08057 10.6462 7.43193 11.5365 8.011 12.274C9.07331 13.8657 10.5309 15.1541 12.241 16.013C12.831 16.267 13.292 16.419 13.651 16.537C14.156 16.6901 14.6896 16.7244 15.21 16.637C15.5548 16.567 15.8813 16.4264 16.1691 16.224C16.4569 16.0216 16.6996 15.7618 16.882 15.461C17.0444 15.0917 17.0948 14.6827 17.027 14.285C16.969 14.174 16.805 14.114 16.555 13.985H16.557Z" fill="currentColor" />
                    </svg>
                    <span className="whatsapp-modal__btn-span">
                      WhatsApp us
                    </span>
                    <a data-whatsapp-modal-link="" href="#" className="whatsapp-modal__overlay-link w-inline-block" />
                    <div data-whatsapp-modal-toggle="" className="whatsapp-modal__overlay-toggle" />
                  </div>
                  <div className="hide">
                    <div data-whatsapp-modal-status="not-active" data-whatsapp-modal="https://wa.me/+918130296386" className="whatsapp-modal hide-tablet">
                      <div className="whatsapp-modal__card">
                        <div data-whatsapp-modal-qr-canvas="" className="whatsapp-modal__qr-canvas" />
                        <div className="whatsapp-modal__text">
                          <h2 className="heading-style-h5">
                            WhatsApp us
                          </h2>
                          <p className="text-size-small text-color-secondary">
                            Scan the QR Code to chat with our staff via your smartphone.
                          </p>
                          <a data-whatsapp-modal-link="" href="#" className="whatsapp-modal__btn w-inline-block">
                            <span className="whatsapp-modal__btn-span">
                              or chat via desktop
                            </span>
                          </a>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
        <div className="u-embed-js w-embed w-script" />
      </dialog>
      <dialog data-wf--modal--variant="brochure" data-modal-target="modal-brochure" data-show-in-designer="false" className="modal_dialog">
        <div className="u-embed-css w-embed" />
        <div className="modal_inner">
          <div data-modal-close="" className="modal_backdrop" />
          <div className="modal_content">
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
            <div data-lenis-prevent=" " data-modal-scroll="" className="modal_scroll w-variant-8ad9cd30-6ff7-33bd-583d-513f968ef84b">
              <div className="modal_slot">
                <div className="brochure-form">
                  <div className="padding-global">
                    <div data-wf--spacer--variant="1-5" className="spacer w-variant-33a18272-097b-715b-10c3-07a83b9e8dfb" />
                    <div className="text-align-center">
                      <h2 className="heading-style-h4">
                        Download brochure
                      </h2>
                    </div>
                  </div>
                  <div className="form_brochure form-class otp-form-wrapper w-form">
                    <form id="wf-form-BitScholar-Brochure-Form" name="wf-form-BitScholar-Brochure-Form" data-name="BitScholar Brochure Form" data-redirect="#" method="get" className="form_form" data-wf-page-id="697c1ba50a3d9d8d84842e95" data-wf-element-id="4836adf3-3a03-5d29-4d37-136717b1cf64" aria-label="BitScholar Brochure Form" {...{ "redirect": "#" }}>
                      <div className="form_field-wrapper">
                        <label htmlFor="Name" className="form_label">
                          Full Name
                        </label>
                        <input className="form_input first-name w-input" maxLength={256} name="Full-Name" data-name="Full Name" placeholder="Elon Musk" type="text" id="Name" required />
                      </div>
                      <div className="form_field-wrapper">
                        <label htmlFor="Email-Address" className="form_label">
                          Email
                        </label>
                        <input className="form_input email-address w-input" maxLength={256} name="Email" data-name="Email" placeholder="elon@spacex.com" type="email" id="Email-Address" required />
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
                        <label htmlFor="Phone" className="form_label">
                          Phone Number
                        </label>
                        <div className="flex-horizontal">
                          <input className="form_input phone-number phone-input w-input" maxLength={10} name="Phone-Number" data-name="Phone Number" pattern={"[0-9]{10}"} placeholder="6789123450" type="tel" id="Phone" required />
                          <a href="#" className="button-otp send-otp-btn-final w-button">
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
                        <input className="form_input otp w-input" maxLength={256} name="otp-input" data-name="otp-input" placeholder="000000" type="text" id="otp-input" required />
                        <p className="otp-error-msg">
                          * Verify your phone number before submitting. Click on 'Send OTP' button and Verify first.
                        </p>
                        <input type="button" data-wait="Please wait..." id="verify-btn" className="button is-form-submit w-button" defaultValue="Verify OTP" />
                        <div className="spacer-xsmall" />
                        <a id="resend-btn" href="#">
                          Resend OTP
                        </a>
                        <div id="status-message" />
                      </div>
                      <input type="submit" data-wait="Please wait..." className="button is-form-submit is-disabled submit-btn w-button" defaultValue="Download" />
                      <p className="submit-form-otp-message">
                        * Verify your phone number before submitting. Click on 'Send OTP' button and Verify first.
                      </p>
                    </form>
                    <div className="form_message-success w-form-done" tabIndex={-1} role="region" aria-label="BitScholar Brochure Form success">
                      <div>
                        Thank you! Your submission has been received!
                      </div>
                    </div>
                    <div className="form_message-error w-form-fail" tabIndex={-1} role="region" aria-label="BitScholar Brochure Form failure">
                      <div>
                        Oops! Something went wrong while submitting the form.
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
        <div className="u-embed-js w-embed w-script" />
      </dialog>
      <dialog data-wf--modal--variant="video" data-modal-target="modal-aim-report" data-show-in-designer="false" className="modal_dialog">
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
                <div className="report-popup_wrap">
                  <div className="report_img_wrap">
                    <img alt="" src="/assets/images/6ab140ab11c42f2a1c5f573a_ChatGPT Image Sep 21, 2026, 08_01_12 PM 1.avif" loading="lazy" className="report-img" />
                  </div>
                  <div className="report_wrap_popup">
                    <div id="otp-form-wrapper" className="header_form-wrapper w-node-_6f1488bd-e70d-ff61-5b8f-ea4d2cbb240d-2cbb240a">
                      <div className="heading_content">
                        <h2 className="heading-style-h4 text-color-alternate">
                          Download AFE jobs report
                        </h2>
                        <div className="spacer-small" />
                      </div>
                      <div id="otp-form" className="form_fde form-class otp-form-wrapper aim-report w-form">
                        <form id="wf-form-AIM-Report-Form" name="wf-form-AIM-Report-Form" data-name="AIM Report Form" data-redirect="#" method="get" className="form_form" data-wf-page-id="697c1ba50a3d9d8d84842e95" data-wf-element-id="6f1488bd-e70d-ff61-5b8f-ea4d2cbb2413" aria-label="AIM Report Form" {...{ "redirect": "#" }}>
                          <div className="form_field-wrapper">
                            <label htmlFor="name" className="form_label">
                              Full Name
                            </label>
                            <input className="form_input first-name w-input" maxLength={256} name="Full-Name" data-name="Full Name" placeholder="John Doe" type="text" id="name" required />
                          </div>
                          <div className="form_field-wrapper">
                            <label htmlFor="email" className="form_label">
                              Email
                            </label>
                            <input className="form_input email-address w-input" maxLength={256} name="Email" data-name="Email" placeholder="john@gmail.com" type="email" id="email" required />
                          </div>
                          <div className="form_field-wrapper">
                            <label htmlFor="company-name" className="form_label">
                              Company Name
                            </label>
                            <input className="form_input company-name w-input" maxLength={256} name="Company-Name" data-name="Company Name" placeholder="Amazon" type="text" id="company-name" required />
                          </div>
                          <div className="form_field-wrapper">
                            <label htmlFor="phone" className="form_label">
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
                          <input type="submit" data-wait="Please wait..." className="button is-form-submit is-disabled submit-btn w-button" defaultValue="Download the report" />
                          <p className="submit-form-otp-message">
                            * Verify your phone number before submitting. Click on 'Send OTP' button and Verify first.
                          </p>
                        </form>
                        <div className="form_message-success w-form-done" tabIndex={-1} role="region" aria-label="AIM Report Form success">
                          <div>
                            Thank you! Your submission has been received!
                          </div>
                        </div>
                        <div className="form_message-error w-form-fail" tabIndex={-1} role="region" aria-label="AIM Report Form failure">
                          <div>
                            Oops! Something went wrong while submitting the form.
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
        <div className="u-embed-js w-embed w-script" />
      </dialog>
    </>
  );
}