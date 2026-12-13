# Data Science and Analytics Portal (DeKUT)

Live Portal & App: **https://dekut-data-science-portal.franklynmuyeku.workers.dev/**  
Download Android APK: **https://dekut-data-science-portal.franklynmuyeku.workers.dev/download**  
Direct APK File: **https://dekut-data-science-portal.franklynmuyeku.workers.dev/downloads/dsa-portal.apk**

React + Vite + Supabase portal for DeKUT Data Science students (`C041-01-XXXX/YYYY`) with:
- Restricted registration & login (`@students.dkut.ac.ke` email + `C041-01-XXXX/YYYY` Data Science admission number for any year + admin-approved allowlist)
- Password reset flow (`/reset-password`)
- Administrator dashboard to publish & delete lessons, upload/delete learning materials, post/delete announcements, and manage approved students (single or bulk)
- Lesson timetable (`Upcoming` and `All lessons` views)
- Private learning-material storage with search, unit filter, and signed download links

## 1. Install dependencies

```bash
npm install
```

## 2. Create the Supabase backend

1. Go to https://supabase.com/ and create a project.
2. Open **SQL Editor** in your Supabase dashboard, paste the contents of `database/schema.sql`, and run it.
3. In **Authentication > Providers > Email**, keep **Confirm email** enabled so only real owners of `@students.dkut.ac.ke` addresses can activate accounts.
4. In **Project Settings > API**, copy the **Project URL** and **Publishable / anon key**.
5. Copy `.env.example` to `.env` and fill in your values:

```env
VITE_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR-PUBLISHABLE-OR-ANON-KEY
```

Do not put a Supabase `service_role` or secret key in `.env` or frontend code.

## 3. Bootstrap the first administrator account

1. In Supabase **SQL Editor**, insert your own `@students.dkut.ac.ke` email and `C041-01-XXXX/YYYY` admission number into `approved_students`:

```sql
insert into public.approved_students (email, admission_number)
values ('your.name@students.dkut.ac.ke', 'C041-01-0123/2026');
```

2. Run `npm run dev`, open the local URL, register with those exact details, and click the verification email link.
3. In Supabase **SQL Editor**, promote your account to admin:

```sql
update public.profiles
set role = 'admin'
where email = 'your.name@students.dkut.ac.ke';
```

4. Sign out and sign back in. The **Admin** link will appear in the navigation bar, where you can add more students individually or in bulk on **Manage approved students**.

## 4. Run locally

```bash
npm run dev
```

## 5. Deploy free on Cloudflare Pages

1. Push this repository to GitHub (`.env` is gitignored).
2. In Cloudflare, go to **Workers & Pages > Create > Pages > Connect to Git**.
3. Select the repository, set **Build command** to `npm run build`, and **Build output directory** to `dist`.
4. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in Cloudflare Pages **Settings > Environment variables**.
5. Deploy to get your free `*.pages.dev` URL.
6. In Supabase **Authentication > URL Configuration**, set **Site URL** to your `https://your-site.pages.dev` URL and add both `https://your-site.pages.dev/login` and `https://your-site.pages.dev/reset-password` to **Redirect URLs**.
