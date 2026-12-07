# Supabase & OAuth Setup Guide

This guide explains how to configure the PostgreSQL database, Row Level Security (RLS), and **Google** & **Facebook** OAuth login for MedCompare ZA.

## 1. Create a Supabase Project & Configure Environment Variables

1. Create a new project in the [Supabase Dashboard](https://supabase.com/dashboard).
2. Go to **Project Settings → API** and copy:
   - **Project URL** (`https://<your-project-ref>.supabase.co`)
   - **anon / public key**
3. Copy `.env.example` to `.env.local` in the project root:
   ```bash
   cp .env.example .env.local
   ```
4. Fill in `.env.local`:
   ```env
   VITE_SUPABASE_URL=https://<your-project-ref>.supabase.co
   VITE_SUPABASE_ANON_KEY=<your-anon-key>
   ```
5. Restart `npm run dev` if it is already running.

## 2. Create Database Tables, RLS Policies & Functions

1. Open **SQL Editor** in your Supabase Dashboard.
2. Paste the contents of [`supabase/schema.sql`](supabase/schema.sql) and run it.
3. This creates:
   - `public.profiles` — Public display names and avatars synced from `auth.users`
   - `public.plan_votes` — Per-user like (`1`) / dislike (`-1`) votes with owner-only RLS
   - `public.plan_comments` — Publicly readable comments with authenticated write/edit/delete RLS
   - `public.get_plan_social_stats` — Public aggregate counts RPC (likes, dislikes, comments per plan)

## 3. Configure Supabase Auth Redirect URLs

1. In Supabase Dashboard, open **Authentication → URL Configuration**.
2. Set **Site URL** to your app URL (for local development: `http://localhost:5173`).
3. Under **Redirect URLs**, add:
   - `http://localhost:5173/**`
   - Your production deployment URL (e.g., `https://your-domain.com/**`)

## 4. Enable Google OAuth

1. Open [Google Cloud Console](https://console.cloud.google.com/) → **APIs & Services → Credentials**.
2. Configure the **OAuth consent screen** if you haven't already.
3. Click **Create Credentials → OAuth client ID** and choose **Web application**.
4. Under **Authorized redirect URIs**, add your Supabase callback URL:
   ```text
   https://<your-project-ref>.supabase.co/auth/v1/callback
   ```
5. Copy the **Client ID** and **Client Secret**.
6. In Supabase Dashboard, go to **Authentication → Providers → Google**, toggle it **Enabled**, and paste your Client ID and Client Secret.

## 5. Enable Facebook OAuth

1. Open [Meta for Developers](https://developers.facebook.com/) and create or select an app (Consumer / Authenticate and request data from users with Facebook Login).
2. Add the **Facebook Login** product.
3. Go to **Facebook Login → Settings** and add your Supabase callback URL under **Valid OAuth Redirect URIs**:
   ```text
   https://<your-project-ref>.supabase.co/auth/v1/callback
   ```
4. Ensure `public_profile` and `email` permissions are active in **App Review → Permissions and Features**.
5. Copy your **App ID** and **App Secret** from **App Settings → Basic**.
6. In Supabase Dashboard, go to **Authentication → Providers → Facebook**, toggle it **Enabled**, and paste your App ID (Client ID) and App Secret (Client Secret).
