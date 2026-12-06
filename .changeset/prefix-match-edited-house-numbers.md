---
"@dk-address/core": patch
---

Match house numbers by prefix again when the house number of a picked address is edited. Changing `28` to `2` in `Vesterbrogade 28, st. 1, 1620 København V` used to find nothing, since KDS only matches whole house numbers; now the field lists the street's house numbers from `2A`, as it does after a street is picked. The same goes for an address filled in with `selectById()`, and for the search field after a pick splits the address into `fields`. `state.slot` describes the house number while it's edited. Also update ui-sdk, which `@dk-address/react` and `@dk-address/web` are built on, to 0.1.0-beta.24.
