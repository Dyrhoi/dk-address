// The demo page the docs embed: the block's three files in a form, loaded from the workspace
// instead of a CDN. `?theme=dark` follows the docs' theme, and the height is posted up.
import "@dk-address/web";
import "./address-field.css";
import "./address-field.js";
import field from "./address-field.html" with { type: "text" };

const form = document.querySelector("form")!;
const submitted = form.querySelector("pre")!;
// Bun types .html imports as server bundles; with type "text" it is the file's text.
form.insertAdjacentHTML("afterbegin", field as unknown as string);

form.addEventListener("submit", (event) => {
  event.preventDefault();
  submitted.textContent = JSON.stringify(Object.fromEntries(new FormData(form)), null, 2);
  submitted.hidden = false;
});
form.addEventListener("reset", () => {
  submitted.hidden = true;
});

const post = () =>
  window.parent.postMessage(
    { type: "kds-block-height", height: document.documentElement.scrollHeight },
    "*",
  );
new ResizeObserver(post).observe(document.body);
post();
