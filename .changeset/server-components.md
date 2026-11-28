---
"@dk-address/react": patch
---

Render `AddressInput` and its parts from a React Server Component, like a page in the Next.js App Router. The modules that use React state now start with `"use client"`, so importing the package from the server no longer fails with `createContext is not a function`, and `<AddressInput.Label>` and the other parts work through the dot there too. Functions such as `onSelect` still can't be passed from a Server Component: put those fields in your own client component.
