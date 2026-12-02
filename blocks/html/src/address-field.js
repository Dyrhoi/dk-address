// The text for every .address-field on the page, including ones added later. `statechange`
// doesn't bubble, so the document listens in the capture phase.
document.addEventListener(
  "statechange",
  (event) => {
    const field = event.target;
    if (!(field instanceof Element) || !field.matches(".address-field")) return;
    const { status, suggestions, slot } = event.detail;

    const announce = field.querySelector(".address-field-status");
    if (announce) {
      announce.textContent =
        status === "loading"
          ? "Søger…"
          : status === "success"
            ? `${suggestions.length} forslag`
            : "";
    }

    const hint = field.querySelector(".address-field-hint");
    if (hint) {
      hint.textContent =
        status === "error"
          ? "Adressesøgningen svarer ikke lige nu. Du kan stadig skrive adressen selv."
          : slot?.kind === "houseNumber"
            ? "Skriv husnummeret."
            : slot?.kind === "unit"
              ? "Skriv etage og dør, eller vælg en."
              : "";
    }
  },
  { capture: true },
);
