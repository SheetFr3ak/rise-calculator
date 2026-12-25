<!-- R.I.S.E. ReadMe (admin guide). Made By Project Sheet/Fr3aks, KS ID Number: 58403730 -->

# R.I.S.E. — Admin Guide

## The files

```
rise-calculator/
├── public/
│   ├── index.html      the page players see
│   └── logo.png        your logo
├── src/
│   └── worker.js       Load and Save
├── schema.sql          makes the database table (run once)
├── wrangler.jsonc      Cloudflare settings
├── Guide.md            user guide
├── ReadMe.md           this file
└── ChangeLog.md        version history
```

## Part 1: GitHub

1. Go to github.com and sign in.
2. Press **+** (top right), then **New repository**.
3. Name it `rise-calculator`. Choose **Private**.
4. Leave "Add a README" **off**. Press **Create repository**.
5. Keep that page open. You need the address ending in `.git`.

## Part 2: VS Code

1. Make a folder on your computer named `rise-calculator`.
2. In VS Code choose **File → Open Folder** and pick it.
3. Put the files in, matching the layout above. Make the `public` and `src` folders with the **New Folder** button.
4. Open **Terminal → New Terminal**.

## Part 3: Database (do this before the first push)

1. In the Cloudflare dashboard open **Storage & Databases → D1 SQLite Database**.
2. Press **Create Database**, name it `rise-db`, and create it.
3. Copy the **Database ID**.
4. In VS Code open `wrangler.jsonc` and replace `PASTE-YOUR-DATABASE-ID-HERE` with it. Keep the quotes. Save.
5. Back on the database page open **Console**, paste the `CREATE TABLE` line from `schema.sql`, and run it.

## Part 4: First push

Paste these into the VS Code terminal one line at a time. Change the address to yours.

```
git init
git add .
git commit -m "v.1.0.0 Phoenix"
git branch -M main
git remote add origin https://github.com/SheetFr3ak/rise-calculator.git
git push -u origin main
```

## Part 5: Cloudflare

1. Open **Workers & Pages**, then **Create application**.
2. Next to **Import a repository**, press **Get started**.
3. Pick your GitHub account and `rise-calculator`. If it is not listed, give Cloudflare's GitHub app access to that repository.
4. Project name must be exactly `rise-calculator`.
5. Leave the build command empty. Leave the deploy command as it is (`npx wrangler deploy`).
6. Press **Save and Deploy**, then open the `workers.dev` address it gives you.

## Updating later

Replace the changed files, then:

```
git add .
git commit -m "describe the change"
git push
```

Cloudflare publishes it by itself.

## Test after installing

1. Enter your KS ID, march size 181610, 6 marches. Lean total should read **2,070,354**.
2. Press **Save**. Refresh the page, enter your ID, press **Load**.

## Database jobs (D1 Console)

See how many players have saved:
```sql
SELECT COUNT(*) FROM profiles;
```
See one player's save (change the number):
```sql
SELECT * FROM profiles WHERE ks_id = '58403730';
```
Delete one player's save. This cannot be undone:
```sql
DELETE FROM profiles WHERE ks_id = '58403730';
```

## Checking for abuse (D1 Console)

Lists anyone who went over the limit in the last 30 days, with the last KS ID they tried. No rows means nobody has. This table appears after the first save.
```sql
SELECT * FROM save_limits
WHERE (length(period) = 13 AND count > 20) OR (length(period) = 10 AND count > 60)
ORDER BY period DESC;
```
The `who` column is a scrambled internet address, not a name.

## Unlocking TG9, TG10 and T12

In `public/index.html`, find **Settings you can change**. TG9 and TG10 open by themselves on `TG_9_10_OPENS`. For T12, type its date into `T12_OPENS` as year-month-day when you know it.

## Changing the preset ratios

In `public/index.html`, find **Settings you can change** and edit `BEAR` or `OTHER`. Each line must add to 100.

## Good to know

- No password: anyone who knows a KS ID can load or replace that save.
- There is no list or search of IDs on the site.
- Each visitor can save 20 times an hour and 60 times a day. The day resets at 00:00 UTC. To change this, edit `SAVES_PER_HOUR` and `SAVES_PER_DAY` in `src/worker.js`.
- To show the guide on the portal card, add `Guide.md` where your other guides live, under the name `guide-rise.md`.
