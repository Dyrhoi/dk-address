---
"@dk-address/react": patch
---

Tapping a suggestion whose label is already the text in the field, like `Vesterbrogade 28, 1620 København V` after typing 28, now picks it. On touch screens nothing is highlighted before a tap, so the pick was lost and the list stayed open.
