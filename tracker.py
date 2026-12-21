"""Subscription tracker - track renewals and spot overlapping plans.

Run: python3 tracker.py
Edit PLANS below with your own subscriptions. No API key needed.
"""
from datetime import date

# name, monthly cost in INR, next charge date, note
PLANS = [
    ("Music Student Plan", 69, date(2027, 1, 8), "example plan"),
    ("Video Streaming Trial", 155, date(2027, 1, 15), "free trial; cancel a day before to avoid the charge"),
    ("Cloud Storage", 130, date(2027, 1, 20), "example plan"),
]


def main():
    today = date.today()
    total = sum(cost for _, cost, _, _ in PLANS)
    print(f"Subscriptions ({today:%d %b %Y})\n")
    for name, cost, renews, note in sorted(PLANS, key=lambda p: p[2]):
        days = (renews - today).days
        print(f"- {name}: Rs.{cost}/month, next charge ~{renews:%d %b %Y} ({days} days) - {note}")
    print(f"\nTotal if all run: Rs.{total}/month = Rs.{total * 12}/year")
    cheapest = min(PLANS, key=lambda p: p[1])
    print(f"Keeping only {cheapest[0]} (Rs.{cheapest[1]}/month) would save Rs.{total - cheapest[1]}/month.")


if __name__ == "__main__":
    main()
