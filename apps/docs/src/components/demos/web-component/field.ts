import "@dk-address/web";

// The parts every demo on the page shares. The text inside them is the page's own.
export const parts = `
  <dk-address-label>Adresse</dk-address-label>
  <dk-address-control>
    <dk-address-input><input placeholder="Prøv Vesterbrog" /></dk-address-input>
    <dk-address-clear><button type="button" aria-label="Ryd">×</button></dk-address-clear>
  </dk-address-control>
  <dk-address-popup hidden>
    <dk-address-status class="visually-hidden"></dk-address-status>
    <dk-address-empty>Ingen adresser fundet.</dk-address-empty>
    <dk-address-list></dk-address-list>
  </dk-address-popup>
`;

export function mount(root: HTMLElement) {
  root.innerHTML = `
    <dk-address>${parts}</dk-address>
    <p>Valgt: <output>ingen</output></p>
  `;
  const field = root.querySelector("dk-address")!;
  const status = root.querySelector("dk-address-status")!;
  const output = root.querySelector("output")!;

  field.addEventListener("statechange", (event) => {
    const { status: search, suggestions } = event.detail;
    status.textContent = search === "loading" ? "Søger…" : `${suggestions.length} forslag`;
  });
  field.addEventListener("addressselect", (event) => {
    output.textContent = event.detail.details?.label ?? event.detail.suggestion.label;
  });
}
