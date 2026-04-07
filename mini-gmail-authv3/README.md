# Mini Gmail Auth Fixed

## What is fixed
- Sign Up and Login tabs now switch correctly
- Form submit handlers are attached after DOM is ready
- Clear status messages for signup and login
- Better Supabase auth flow checks
- Safer profile creation after signup
- Session restore on reload

## Before running
1. In Supabase, create a project
2. Create the `profiles` table and policies
3. Put your real Supabase URL and Publishable key in `public/app.js`
4. Add Gmail environment variables for Netlify Functions

## Run locally
```bash
npm install
netlify dev
```

## Important
Use your Supabase Publishable key, not the Secret key.
