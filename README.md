This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

## Gmail OTP email setup

To send login codes through Gmail, configure these server-side environment variables:

```env
SMTP_HOST=smtp.gmail.com
SMTP_PORT=465
SMTP_USER=your-account@gmail.com
SMTP_PASS=your-16-character-google-app-password
SMTP_FROM=your-account@gmail.com
```

Enable 2-Step Verification on the Google account and use a Google App Password for `SMTP_PASS`; a regular Gmail password will not work. `SMTP_FROM` is optional and defaults to `SMTP_USER`. Keep these values private and restart the app after changing them.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## SEO

The public site URL is controlled by `NEXT_PUBLIC_SITE_URL` and defaults to
`https://digisalamat.life` in production.

SEO endpoints are implemented as Next.js metadata routes:

- `/robots.txt` — `src/app/robots.ts`
- `/sitemap.xml` — `src/app/sitemap.ts` (products, collections, articles and legal pages, revalidated hourly)
- `/manifest.webmanifest` — `src/app/manifest.ts`
- Open Graph / Twitter metadata — `src/lib/seo.ts` and each route's `layout.tsx`
- Structured data (Organization, WebSite, Product, Article, FAQ, Breadcrumb) — `src/components/seo/JsonLd.tsx`

Environment variables:

```env
NEXT_PUBLIC_SITE_URL=https://digisalamat.life
# Optional: paste only the content value of the verification meta tag
NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION=
NEXT_PUBLIC_BING_SITE_VERIFICATION=
```

The default social image lives at `public/og/og-image.png` and can be regenerated
from the logo with `npm run og:image`.

After deploying the domain:

1. Set `NEXT_PUBLIC_SITE_URL` in the hosting provider's environment variables.
2. Verify `https://digisalamat.life/robots.txt` and `https://digisalamat.life/sitemap.xml`.
3. Add the domain to Google Search Console and Bing Webmaster Tools (use the verification variables above), then submit the sitemap.
4. Make sure alternate hosts (`www`, the Vercel preview domain) redirect with a permanent (301) redirect to `https://digisalamat.life`.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
