/* Social networks need the full address of the share image.
   Vercel gives the domain on its own; elsewhere, build with SITE_URL=https://my-domain.com */
const { SITE_URL, VERCEL_PROJECT_PRODUCTION_URL: vercel } = process.env
const site = (SITE_URL || (vercel ? `https://${vercel}` : '')).replace(/\/$/, '')

export default {
  plugins: [{ name: 'site-url', transformIndexHtml: html => html.replaceAll('%SITE%', site) }],
}
