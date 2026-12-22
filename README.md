# SubTrack — Subscription Tracker

**▶ Live demo: https://neivxd.github.io/subscription-tracker/**

A privacy-friendly web app for students who juggle multiple subscriptions
and free trials. It runs entirely in your browser — no account, no bank
linking, no tracking — and helps you spot overlapping plans before they
quietly drain your wallet.

New here? Open the demo, replace the sample plans with your own, and
install it to your home screen. Found a bug or have an idea?
[Open an issue](https://github.com/neivxd/subscription-tracker/issues) —
contributions are welcome, see [CONTRIBUTING.md](CONTRIBUTING.md).

## Features

- **Dashboard** — monthly and yearly spend, amount due in the next 7 days,
  and potential savings from overlapping plans
- **Upcoming renewals** — next charges sorted by date, with free-trial
  conversion warnings
- **Smart insights** — detects duplicate categories (e.g. two music plans),
  flags expiring trials, and shows spend by category
- **Full management** — add, edit, pause, resume and delete subscriptions;
  monthly, yearly and weekly billing cycles are normalised automatically
- **Search, filter and sort** by category, cost, name or renewal date
- **Monthly budget** with a progress bar and over-budget warnings
- **Next-30-days timeline** of every charge coming up, plus a category
  donut chart
- **Renewal reminders** via browser notifications for charges and trial
  endings due within two days
- **Light / dark theme** and a currency selector (INR, USD, EUR, GBP, AED, SGD, AUD).
  Your browser remembers the selection. Switching currency changes the displayed
  prefix without converting subscription costs or your budget.
- **Installable PWA** — add it to your home screen and use it offline
- **Import / export** your data as JSON, with undo for accidental deletes
- **Local-first** — everything is stored in your browser's `localStorage`
- Keyboard shortcuts: `N` to add a subscription, `/` to search

## Run the web app

Open `index.html` in any modern browser, or serve the folder:

```bash
python3 -m http.server 8000
# then visit http://localhost:8000
```

Demo data is loaded on first visit so you can explore immediately.
Replace it with your own subscriptions using **+ Add subscription**.

## Command-line version

A tiny Python version is included too:

```bash
python3 tracker.py
```

Edit the `PLANS` list in `tracker.py` with your own subscriptions:
name, monthly cost, next charge date, and a short note (for example,
when a free trial needs to be cancelled by).

## Tech

Vanilla HTML, CSS and JavaScript — no build step, no dependencies.
The Python CLI uses only the standard library.

## Ideas to extend it

- Browser notifications two days before each charge
- Multi-currency support
- A shared family plan view
