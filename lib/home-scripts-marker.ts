/**
 * The homepage is server-rendered HTML with inline scripts. On a full page load the browser runs
 * those scripts itself while parsing; after client-side navigation it runs none, and
 * HomePageClient has to. This marker is the first script in the HTML: when the browser runs it, it
 * tags itself, and HomePageClient skips its own run, so every script runs exactly once.
 *
 * Kept in its own module so the client component doesn't import the (large) homepage template.
 */
export const HOME_SCRIPTS_RAN_ATTR = 'data-home-scripts-ran';

export const HOME_SCRIPTS_RAN_MARKER = `<script data-home-marker>document.currentScript&&document.currentScript.setAttribute('${HOME_SCRIPTS_RAN_ATTR}','1')</script>`;
