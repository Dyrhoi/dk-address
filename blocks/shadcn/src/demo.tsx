import type { Selection } from "@repo/adressevaelger/react";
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

/** The docs embed this page in an iframe and size it from the height posted here. */
export function Demo() {
  const [selection, setSelection] = useState<Selection | null>(null);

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
    <div className="p-4 pb-80">
      <div className="grid max-w-md gap-2">
        <AddressInput onSelect={setSelection}>
          <AddressInputLabel>Delivery address</AddressInputLabel>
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
          <pre className="bg-muted text-muted-foreground mt-2 overflow-x-auto rounded-md p-3 text-xs">
            {JSON.stringify({ id: selection.details.id, label: selection.details.label }, null, 2)}
          </pre>
        )}
      </div>
    </div>
  );
}
