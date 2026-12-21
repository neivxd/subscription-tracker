# Subscription Tracker

A tiny, privacy-friendly Python tool for students who juggle multiple
subscriptions and free trials. It runs locally — no account, no bank linking,
no API key — and shows:

- each plan's next charge date and how many days away it is
- the total monthly and yearly cost if every plan keeps running
- how much you would save by keeping only the cheapest plan

## Run it

```bash
python3 tracker.py
```

## Make it yours

Edit the `PLANS` list in `tracker.py` with your own subscriptions:
name, monthly cost, next charge date, and a short note (for example,
when a free trial needs to be cancelled by).

## Ideas to extend it

- Add college fees and other renewals to `PLANS`
- Send yourself a reminder two days before each charge
- Build a simple web page version with the same data
