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

## Student workspace

The guarded student workspace is available at `/student`, with course,
attendance-history, progress, and privacy/device pages under `/student/*`.
Student dashboard course and attendance data are currently demo fixtures in
`src/features/student/data/demo-data.ts`; attendance codes, corrections, and
projections are UI previews and do not create or update server records. The
privacy page uses the existing student-consent API for withdrawing optional
face consent.

## Lecturer workspace

The guarded lecturer workspace is available at `/lecturer`, with course,
session, review, early-warning, assistant, and reporting views under
`/lecturer/*`. These screens currently use synthetic demo data; session
controls, review decisions, messages, and exports are not connected to APIs
and do not change server records.

## Admin workspace

The guarded admin workspace is available at `/admin`, with academic setup,
course offerings, lecturer assignments, registration-import review, users and
roles, attendance policies, model governance, audit, privacy, and system
health views under `/admin/*`. These screens use synthetic demo data. File
uploads, imports, policy updates, role changes, model releases, and operational
actions are not connected to APIs and cannot change server records.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
