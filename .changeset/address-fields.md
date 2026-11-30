---
"@dk-address/core": patch
---

Add `addressFields()`, which splits a picked address into the fields your form has. Each field holds an unbroken stretch of street, house number, floor, door, supplementary town name, postal code and city, and TypeScript rejects a definition that breaks that order.
