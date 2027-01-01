# Keyboard and contrast regression checklist

Serve the project root with `python3 -m http.server 8000` and open
`http://localhost:8000` in a fresh browser profile. Use demo data or a
synthetic fixture only.

1. Tab through Currency, theme, Reminders and Export. The next focused
   control should be Import, with an obvious outline. Press Enter to open
   the native file picker. Cancel it or import a synthetic JSON backup.
2. Open Add subscription. The browser's accessibility tree should expose a
   dialog named "Add subscription", with initial focus on Name. Save a
   synthetic subscription. Search for it and verify its Edit, Pause and
   Delete buttons include the subscription name in their accessible names.
3. Open Edit using Enter; check the dialog name and edit a field. On save,
   focus returns to the same card's Edit button, including after renaming.
4. Activate Pause with Space. The replacement Resume button should be
   focused. Activate Resume with Space and check focus returns to Pause.
5. Activate Delete using Space; focus moves to Undo. Wait at least six
   seconds; Undo remains available until another notification. Activate it
   with Enter. The card is restored and its Delete button is focused; the
   dismissed Undo must no longer be focusable.
6. Search and export the synthetic data. Toggle the theme. Repeat basic
   dialog navigation (including Escape) at a phone-sized viewport.
7. In both light and dark themes, check the dashboard with an accessibility
   inspector for WCAG AA text contrast. In particular, check paused cards
   (including buttons), potential savings, due amounts, pills, trial/soon
   badges and the primary buttons. Focus indicators should be visible in
   both themes.

An automated accessibility audit supplements these checks; it does not
replace manual assistive-technology testing.
