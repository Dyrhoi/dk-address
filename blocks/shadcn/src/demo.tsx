import type { Selection } from "@dk-address/react";
import { MapPinIcon } from "lucide-react";
import { useEffect, useState } from "react";
import {
  AddressInput,
  AddressInputClear,
  AddressInputContent,
  AddressInputControl,
  AddressInputEmpty,
  AddressInputHint,
  AddressInputInput,
  AddressInputLabel,
  AddressInputList,
  AddressInputStatus,
} from "@/components/ui/address-input";
import { DeliveryAddress } from "./delivery-address";

const output = "bg-muted text-muted-foreground mt-2 overflow-x-auto rounded-md p-3 text-xs";

function SingleField() {
  const [selection, setSelection] = useState<Selection | null>(null);
  return (
    <div className="grid max-w-md gap-2">
      <AddressInput onSelect={setSelection}>
        <AddressInputLabel>Leveringsadresse</AddressInputLabel>
        <AddressInputControl>
          <MapPinIcon />
          <AddressInputInput placeholder="Vesterbrogade 28, st. 1" />
          <AddressInputClear />
        </AddressInputControl>
        <AddressInputHint />
        <AddressInputContent>
          <AddressInputStatus />
          <AddressInputEmpty />
          <AddressInputList />
        </AddressInputContent>
      </AddressInput>
      {selection?.details && (
        <pre className={output}>
          {JSON.stringify({ id: selection.details.id, label: selection.details.label }, null, 2)}
        </pre>
      )}
    </div>
  );
}

function SplitFields() {
  const [submitted, setSubmitted] = useState<Record<string, FormDataEntryValue> | null>(null);
  return (
    <form
      className="grid max-w-xl gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        setSubmitted(Object.fromEntries(new FormData(event.currentTarget)));
      }}
    >
      <DeliveryAddress />
      <button
        type="submit"
        className="bg-primary text-primary-foreground hover:bg-primary/90 h-9 w-fit rounded-md px-4 text-sm font-medium"
      >
        Gem
      </button>
      {submitted && <pre className={output}>{JSON.stringify(submitted, null, 2)}</pre>}
    </form>
  );
}

/**
 * The docs embed this page in an iframe and size it from the height posted here.
 * `?demo=fields` shows the address split into fields.
 */
export function Demo() {
  const fields = new URLSearchParams(location.search).get("demo") === "fields";

  useEffect(() => {
    const post = () =>
      window.parent.postMessage(
        { type: "kds-block-height", height: document.documentElement.scrollHeight },
        "*",
      );
    const observer = new ResizeObserver(post);
    observer.observe(document.body);
    post();
    return () => observer.disconnect();
  }, []);

  return (
    // Room below the form for the suggestions popup, which can't leave the iframe.
    <div className="p-4 pb-80">{fields ? <SplitFields /> : <SingleField />}</div>
  );
}
