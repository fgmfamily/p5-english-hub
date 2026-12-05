# P5 English Practice Hub (version 1.0)

## 1. What each file is

| File | What it is for | Where it goes on GitHub |
|---|---|---|
| `index.html` | The hub: sign-in, dashboard, cloud saving, printing | Top level |
| `print_data.js` | Printable copy of all exercises | Top level |
| `supabase_setup.sql` | Creates the cloud table (run once in Supabase) | Top level (just a record) |
| `README.md` | This guide | Top level |
| `P5_English_Vocabulary_MCQ.html` | App | `apps` folder |
| `P5_VOCAB_CLOZE_DAILY.html` | App | `apps` folder |
| `P5_English_Grammar_MCQ.html` | App | `apps` folder |
| `P5_English_Grammar_Cloze.html` | App | `apps` folder |
| `P5_English_Editing.html` | App | `apps` folder |
| `P5_Comprehension_Cloze.html` | App | `apps` folder |
| `P5_COMPREHENSION_OPEN_ENDED.html` | App | `apps` folder |
| `P5_English_Synthesis_Transformation.html` | App | `apps` folder |
| `P5_VISUAL_TEXT_DAILY.html` | App (your updated version) | `apps` folder |

- The 9 apps are unchanged
- File names must stay exactly as above (capital letters matter)

## 2. Before you start: save the files

- On a computer, make a NEW folder called `P5 Hub`
- Inside it, make a folder called `apps` (all small letters)
- Download each file from the chat, one by one
- Put `index.html`, `print_data.js`, `supabase_setup.sql`, `README.md` into `P5 Hub`
- Put the 9 app files into `P5 Hub/apps`
- Your P6 hub has files with the same names (`index.html`, `print_data.js` ...)
  - Do not mix the two folders
  - If your computer saved `index (1).html`, move it into `P5 Hub` and remove ` (1)` so the name is `index.html` again

## 3. Supabase (the cloud)

### 3.1 The project
- Go to https://supabase.com/dashboard and sign in
- You already gave me a project address, so the project should exist
- Open it, click **Connect** (top bar) or **Project Settings > API Keys**
- Check that the address is `https://tozllwngwcbnxqprudvu.supabase.co`
- Check that the **publishable** key starts `sb_publishable_k1GuqMj`
- Make sure this is NOT your P6 project
- Never copy the **secret** key anywhere
- Only if the project does not exist:
  - Click **New project**
  - Choose your organisation
  - Name: `p5-english-hub`
  - Database password: click **Generate**, then save it in your password manager
  - Region: **Southeast Asia (Singapore)**
  - Plan: Free
  - Click **Create new project** and wait about 2 minutes
  - A new project has a new address and key: send me both, so I can put them in `index.html`

### 3.2 Create the table
- In the left menu, click **SQL Editor**
- Click **New query** (or the **+** button)
- On your computer, open `supabase_setup.sql` with Notepad (Windows) or TextEdit (Mac)
- Select all (Ctrl+A or Cmd+A), copy (Ctrl+C or Cmd+C)
- Click in the big box in Supabase and paste (Ctrl+V or Cmd+V)
- Click **Run** (bottom right)
- Supabase may warn about a "destructive operation"
  - This is because the script replaces its own rules
  - In a new P5 project it is safe: click **Run this query**
- You should see **Success. No rows returned**
- Check: left menu **Table Editor** shows a table called `progress`
- Check: it does not show a red "RLS disabled" or "Unrestricted" label

### 3.3 Switch off public sign-ups
- Left menu: **Authentication**
- Click **Sign In / Providers**
- Find **Allow new users to sign up** and switch it **OFF**
- Make sure **Allow anonymous sign-ins** is **OFF**
- Click **Save changes**
- Under the provider list, **Email** must stay **Enabled**

### 3.4 Create your child's sign-in
- Left menu: **Authentication > Users**
- Click **Add user > Create new user**
- Email: an email address that you control
- Password: at least 12 characters, not used anywhere else
- Tick **Auto Confirm User**
- Click **Create user**
- Write the email and password in your password manager

## 4. GitHub (the website)

### 4.1 Create the repository
- Go to https://github.com and sign in
- Click **+** (top right) > **New repository**
- Repository name: `p5-english-hub`
- Choose **Public** (free GitHub Pages needs a public repository)
- Tick **Add a README file**
- Click **Create repository**
- Do NOT use your P6 repository

### 4.2 Upload the top-level files
- On the repository page, click **Add file > Upload files**
- Drag in `index.html`, `print_data.js`, `supabase_setup.sql`, `README.md`
  - This replaces the empty README: that is correct
- Wait until all 4 names appear
- Click **Commit changes** (green button)

### 4.3 Upload the apps folder
- Click **Add file > Upload files** again
- From `P5 Hub`, drag the whole `apps` FOLDER (not the files one by one) onto the page
- Wait: the Visual Text file is about 5 MB
- Check every name starts with `apps/` and there are 9
- Click **Commit changes**
- Check: the repository shows a folder `apps` with 9 files inside

### 4.4 Switch on GitHub Pages
- In the repository, click **Settings** (top bar)
- Left menu: **Pages**
- Under **Build and deployment**, Source: **Deploy from a branch**
- Branch: **main**, folder: **/ (root)**
- Click **Save**
- Wait 2 to 10 minutes, then refresh the page
- Your address appears at the top, like `https://YOURNAME.github.io/p5-english-hub/`
- Save that address

## 5. Open it on your child's devices

- Open the address in Chrome, Safari or Edge (normal window, not private)
- Sign in with the email and password from step 3.4 (once per device)
- iPhone or iPad (Safari): **Share** button > **Add to Home Screen** > **Add**
  - Open it from the new icon and sign in once more there
- Android (Chrome): **⋮** menu > **Add to Home screen**
- Computer: bookmark the page

### 5.1 Check it works (do this once)
- [ ] Sign in works
- [ ] All 9 tiles open an app, and **← Home** returns
- [ ] Do one exercise, wait 10 seconds, the chip says **Saved**
- [ ] Sign in on a second device: the same progress appears
- [ ] Visual Text opens and asks for the parent PIN `1234` in its Parent area: change it
- [ ] Print tab: set the parent PIN, print 1 worksheet
- [ ] Parent tab: tap **Back up everything**

## 6. Everyday use

### Printing
- **Print** tab > choose app > from and to exercise > **Worksheet** or **Answers**
- Press **Print**. Paper A4, Scale 100%, Margins Default, "Headers and footers" OFF
- One exercise per A4 page
- Exception: Comprehension Open-Ended is 2 pages (passage, then questions)
- To save a PDF instead: choose **Save as PDF** as the printer
- Visual Text prints in colour; switch on "Background graphics" if colours are missing

### Backup (weekly)
- **Parent** tab > **Back up everything**
- Keep the file in Google Drive, iCloud or email it to yourself
- A red dot on **Parent** means a backup is 7 days old or missing

### Restore
- **Parent** tab > **Restore everything from a backup file** > choose the file
- Type `RESTORE` in capital letters
- This replaces progress on the device and in the cloud for the apps in the file
- Damaged parts are skipped and named

## 7. Updating an app later
- Send me the new app file (same name)
- I send back: the app, a new `index.html` (higher `v` number) and a new `print_data.js`
- On GitHub: upload the app inside the `apps` folder, upload the other two at top level, **Commit changes**
- Back up first

## 8. Test copy and live copy
- Live = `p5-english-hub`. Do not experiment there
- Warning: all sites under your `YOURNAME.github.io` share browser storage
  - A test copy opened in your child's normal browser would change the REAL progress
- For a test copy:
  - Make a second repository, for example `p5-english-hub-test`
  - In its `index.html`, set `SB_URL=''` and `SB_KEY=''`
  - Open it only in a private/incognito window, or on a device your child does not use

## 9. Risks, stated plainly

### 9.1 Bugs and edge cases
- Vocabulary Cloze records dates in UTC: practice before 8 a.m. Singapore time counts as the day before (a fault inside the app file; not changed)
- Two devices with different progress: the one with MORE progress wins
  - The other is kept as one hidden safety copy per app on that device (a newer conflict replaces it)
  - There is no button to open it: ask for help before clearing the browser
- "Reset progress" inside an app also reaches the cloud. Only a backup file brings it back
- While an app is open, the hub will not replace its progress. The chip may say **Go Home to finish saving**
- Offline work uploads only when the hub is opened with internet again
- Rushed / Away show **–** where the app does not record it
- Skill breakdown is not available for Vocabulary MCQ, Vocabulary Cloze and Comprehension Cloze
- Grammar Cloze keeps only its current streak dates, so the 14-day chart can miss older days for it
- "To revise" means different things per app: waiting mistakes, or revisions due today
- Wrong device date or time = wrong streak and due counts
- Private/incognito windows lose everything when closed
- Safari can clear storage of sites not used for a while: sign in again to reload from the cloud
- Open-ended answer keys are model answers: a parent must judge other wording

### 9.2 Security
- The GitHub repository and website are PUBLIC. Anyone with the link can see:
  - all questions, and all answers (some are in plain text, others only lightly scrambled)
  - your child's first name "Ammar" (hub text), and "Adam" in the Open-Ended app
  - the Supabase address and publishable key (normal and expected)
- What protects the data:
  - public sign-ups OFF (step 3.3)
  - row-level security: a signed-in user sees only their own rows
  - your child's password
- Never put a secret key, database password or personal details into GitHub
- Parent PINs only stop casual peeking. A determined child can get around them
- Turn on two-step verification for GitHub, Supabase and the email account
- Wrong-password flooding is limited by Supabase's own rate limits; there is nothing extra

### 9.3 PINs inside the app files (listed, not changed)
| App | PIN |
|---|---|
| Visual Text | **Hard-coded default `1234`** when no PIN is set. Change it in its Parent area |
| All other 8 apps | No hard-coded PIN found. Chosen on first use |
- Grammar MCQ and Open-Ended save their PIN as readable text inside the progress (also in the cloud and backup file)
- The others save it in a weakly scrambled form
- Do not reuse a bank, phone or card PIN
- The hub's print PIN is separate and stays on that device only

### 9.4 Where your child's data goes
- On each device: in the browser's storage
- In the cloud: your P5 Supabase project (scores, answers typed in apps, dates, app PINs, sign-in email)
- In backup files you download
- GitHub stores only the website files, not progress. GitHub does log visitor IP addresses
- No adverts or analytics were added
- Singapore PDPA: this is your own family use. If other families ever use it, get advice first
- To delete everything: delete the Supabase project, clear the browser's site data, delete backup files

### 9.5 When something breaks
| What you see | What to do |
|---|---|
| Page shows 404 | Wait 10 minutes. Check Pages settings and that `index.html` is at top level |
| One app is blank or "not found" | Check its name inside `apps` matches the table in section 1 exactly |
| "Wrong email or password" | Reset it in Supabase > Authentication > Users |
| "Offline" although internet works | Supabase project may be paused: open the dashboard and click **Resume project** |
| "Cloud save failed (401/403/404)" | Run `supabase_setup.sql` again; check the key |
| "Cloud save failed (400)" | The save may be too big, or a new app key is missing from the SQL list. Back up, then ask for help |
| App "Needs restore" | Restore the latest backup file |
| Print says it cannot load | Check `print_data.js` is at top level |
| A bad update broke the site | On GitHub open the file > **History**, download the older version, upload it again |

- Without internet or Supabase, practice still works on a device that is already signed in, if the page is already open
- The site itself needs internet to load

### 9.6 Backups
- Cloud copy is NOT a backup: a reset or mistake is copied to it
- The Supabase free plan should not be relied on for backups
- Weekly backup file = your real backup
- Keep a second copy of the `P5 Hub` folder

### 9.7 Ownership and leaving
- All files are yours; no developer or paid library is needed
- Leave Supabase: back up, set `SB_URL=''` and `SB_KEY=''` in `index.html`, delete the project
- Leave GitHub: upload the same folder to any static web host. Back up first and restore there (a new address starts with empty storage)
- Give a trusted adult a way to get in (password manager emergency access)
- No outside code libraries are loaded, so there are no packages to update

### 9.8 Cost
- GitHub Pages: free for a public repository
- Supabase Free: $0, but projects pause after about 1 week of low activity, and only 2 active free projects are allowed
- Supabase Pro: from US$25 a month (only if you want no pausing)
- Prices can change: check the websites

### 9.9 Alerts, support, second look
- There is no automatic error alert. Look at the chip and the Parent tab weekly
- Keep Supabase emails switched on (it warns before pausing)
- Built for one child. It has not been designed for many users
- A second person who can read code should review it before any wider use

## 10. What was tested, and what was not
- Tested in an automated Chromium browser with a PRETEND cloud:
  - sign-in, wrong password, upload, second device, saving from inside an app
  - conflicts, offline then reconnect, sign-out, other account, no-cloud mode
  - backup, restore, damaged saves
  - all 9 apps load inside the hub and keep their progress
- Printing: PDFs of all 450 exercises (worksheets and answers); page counts checked, sample pages checked by eye
- NOT tested:
  - your real Supabase project and the SQL on it (do section 5.1)
  - a real iPhone, iPad or Safari
  - a real printer
  - every question's correctness: the content comes from your app files as they are

## 11. Answer papers online (added 5 Dec 2026)

| File | What it is for | Where it goes |
|---|---|---|
| `index.html` | Same hub, plus 2 small changes that load the add-on | GitHub, top level |
| `online.js` | The online answering screen | GitHub, top level |
| `P5_online_pack_1.json` to `_3.json` | Questions and answers for the 56 papers | NOT GitHub. Add inside the hub |

- Needs `supabase_papers.sql` to have been run (safe to run again)
- Add packs: hub > Answer papers online > Add pack files
- Other devices: sign in > Answer papers online > Get packs from my cloud
- Parent PIN: same as the Print tab, set on EVERY device before the child uses it
- Packs and online answers are stored in the private bucket `p5-papers`, folder `<user id>/online`
- "Back up everything" includes finished paper totals, NOT the packs or the individual online answers: keep the 3 pack files
- "Remove all PDFs" does not remove packs
- Undo: upload the previous `index.html` again (GitHub > file > History)
- Not tested: real Supabase upload and download, real iPhone or iPad
