import { createRoot } from "react-dom/client";
import { Demo } from "./demo";

// Match the embedding page's color scheme, or browsers paint an opaque iframe background.
const dark = new URLSearchParams(location.search).get("theme") === "dark";
document.documentElement.style.colorScheme = dark ? "dark" : "light";

createRoot(document.getElementById("root")!).render(<Demo />);
