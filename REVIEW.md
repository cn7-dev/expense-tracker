# Expense Tracker review

[Entry form](entry.png) · [Transactions and charts](overview.png) · [Categories](categories.png) · [CSV sample](sample.csv)

## Reproducible build prompts

These are reconstructed from the brief and implementation, not a transcript of a peer session.

1. Build a React expense tracker shell with a title, an Add expense button, and an empty state. Keep styles in a CSS file. This establishes the empty month view.
2. Add a modal form for a positive rupee amount, a required category, today's date and a note up to 120 characters. Check validity before saving.
3. Sort rows newest first and label categories by colour. Confirm before removing a transaction.
4. Seed six categories and allow adding, renaming and recolouring. Reference categories by ID and block removal when used.
5. Load expenses and categories from localStorage. Debounce JSON writes and flush on page exit.
6. Calculate the selected month's spending and compare it with the previous month. Avoid dividing by zero.
7. Use Chart.js for the category doughnut and six monthly totals. Make the selected month the last bar.
8. Export every expense to CSV with headings and quoted text. Protect spreadsheet cells from formula interpretation.

## Review notes

Saving category IDs kept earlier expenses connected when a category changed name.
The first month needed an explicit comparison state because a percentage against zero is undefined.
Rendering the charts took longer than loading the table, so screenshots needed to wait for the animation.
A browser reload verified that the three sample transactions were still present.
The next useful improvement would be a CSV import to move expenses between devices.

