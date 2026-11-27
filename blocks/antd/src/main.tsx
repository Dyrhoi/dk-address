import { createRoot } from "react-dom/client";
import { Demo } from "./demo";

// The theme (color-scheme) is set by an inline script in index.html, before first paint.
createRoot(document.getElementById("root")!).render(<Demo />);
