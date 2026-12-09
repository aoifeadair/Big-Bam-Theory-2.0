X'S & O'S — LINKED PROJECT (DECEMBER 2026)
===========================================

WHAT WAS CHANGED
- Standardized navigation links across every working page:
  Home, Discover, My Matches, Messages, Games, My Profile, About Us,
  Contact, Log In, Sign Up, Log Out.
- Home's Play X's & O's button opens tic-tac-toe.html.
- About Us no longer links to non-existent login.html / index.html paths.
- Messaging now loads the provided messaging.js (instead of missing script.js).
- Messaging remains a LOCAL BROWSER DEMO. Its fake example chats are not
  real student matches or messages, and no messages are sent to other students.
- Contact page combines the uploaded contact-team cards and contact form
  into a complete, usable page. Clicking Send opens your email app.
- My Matches uses the real Supabase get_my_matches() page instead of the
  accidentally uploaded old homepage code.
- Home's copy link button has a working shared function. Localhost links
  are not shareable; publish online first.
- Kept the original block-button UI demo, but label it clearly as a demo:
  it DOES NOT block or report a real student.
- index.html goes to homepage.html, suitable for basic static hosting.
- Copies of unusual/incomplete original uploads are in reference-originals/.

HOW TO USE IN VS CODE
1. BACK UP your current XOs-Working folder.
2. Copy the files in this folder (excluding reference-originals if desired)
   into C:\Users\Marve\Downloads\XOs-Working, replacing matching files.
   DO NOT copy or overwrite a .git folder. DO NOT copy .env/private keys.
3. In VS Code, choose File -> Open Folder -> XOs-Working.
4. Open homepage.html with Live Server (or open index.html).
5. Test Home -> About Us -> Contact -> Messages -> Games ->
   Tic Tac Toe -> back, then sign-up/login/profile/discover/matches.

SUPABASE
- app.js has your project's existing PUBLIC publishable key and URL.
- Live login, registration, Discover and mutual matching need Supabase,
  a network connection, correct Auth site/redirect URLs, database tables,
  policies, and two test accounts for end-to-end testing.
- A prior browser "Failed to fetch" error is NOT fixed simply by linking pages.
  If it recurs, inspect Chrome DevTools Network/Console and the browser URL.
- The homepage queries student_profiles.is_visible. If that field/policies
  do not exist yet, use the included enable_multi_student.sql in Supabase
  SQL Editor *only after reviewing and backing up the current policies/data*.
  It is an OPTIONAL SCHEMA MIGRATION, not run automatically by these files.
- The Create Profile page now has an OPT-IN checkbox for whether students
  want their profile visible in Discover. The migration must be run BEFORE
  saving/loading profiles with this new checkbox (it adds is_visible).
- Until the database migration is applied, the profile form may show a
  setup error instead of loading. Back up the DB and review SQL first.
- Student email format checks are NOT proof of age or active enrolment.

IMPORTANT PRIVACY NOTES
- Contact page displays the team members' student email addresses as in
  the uploaded code. Get each person's consent before publishing publicly.
- Messaging is a prototype. Do not promise actual private messaging,
  blocking, or live multi-user games to classmates yet.
- Keep Supabase service_role/secret keys, passwords and .env files out
  of this public static site and Git repository.

GIT — ONLY AFTER CHECKING YOUR CHANGES
  git branch --show-current
  git status
  git add app.js styles.css homepage.html xs\&os.html signup.html create-profile.html discover.html matches.html about.html about.css contact.html contactpage.html contactpage.css contactpage.js messaging.html messaging.css messaging.js tic-tac-toe.html block-button-demo.html index.html enable_multi_student.sql
  git commit -m "Link Xs and Os pages and fix navigation"
  git push origin feature/marvie-frontend

If `git add` with an escaped filename is awkward in PowerShell, use
`git add .` after reviewing git status to ensure only intended files.
Your existing Pull Request #6 should automatically show the new commit.
