import { parts } from "./field";

export function mount(root: HTMLElement) {
  root.innerHTML = `
    <form>
      <dk-address
        name="adresse"
        id-name="adresse_id"
        default-address-id="0a3f50a1-919f-32b8-e044-0003ba298018"
        required
      >
        ${parts}
      </dk-address>
      <div>
        <button type="submit">Gem</button>
        <button type="reset">Nulstil</button>
      </div>
      <pre hidden></pre>
    </form>
  `;
  const form = root.querySelector("form")!;
  const submitted = root.querySelector("pre")!;

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    submitted.textContent = JSON.stringify(Object.fromEntries(new FormData(form)), null, 2);
    submitted.hidden = false;
  });
  form.addEventListener("reset", () => {
    submitted.hidden = true;
  });
}
