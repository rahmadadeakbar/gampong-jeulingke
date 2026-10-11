This is a Next.js application for public gampong information and resident services.

## Environment

Copy `.env.example` to `.env.local` for local development and set the three Supabase values. The service-role key is server-only and must never be exposed to browser code.

Before using the application, run `supabase-schema.sql` in the target Supabase project. The storage buckets referenced by the application must also exist and have policies appropriate for the intended document privacy.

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

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

1. Import this repository into Vercel.
2. Add `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` under the project Environment Variables for the required environments.
3. Keep the framework preset as Next.js and the build command as `npm run build`.
4. Deploy after applying `supabase-schema.sql` to the same Supabase project.

Validate locally with:

```bash
npm install
npx tsc --noEmit
npm run build
```
# gampong-jeulingke
