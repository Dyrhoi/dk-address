import { useState } from "react";
import { DemoField } from "./demo-field";

const savedId = "0a3f50a1-919f-32b8-e044-0003ba298018";

export function AddressIdDemo() {
  // Where a form library would keep the id.
  const [addressId, setAddressId] = useState("");

  return (
    <div className="not-prose flex flex-col gap-4">
      {/* DemoField is AddressInput with the parts from the first demo. */}
      <DemoField addressId={addressId} onAddressIdChange={setAddressId} />
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <button
          type="button"
          className="rounded-md border px-2 py-1 hover:bg-fd-accent"
          onClick={() => setAddressId(savedId)}
        >
          Load a saved id
        </button>
        <button
          type="button"
          className="rounded-md border px-2 py-1 hover:bg-fd-accent"
          onClick={() => setAddressId("")}
        >
          Set it to ""
        </button>
      </div>
      <pre className="rounded-lg border bg-fd-muted p-3 text-xs">
        {`addressId: ${JSON.stringify(addressId)}`}
      </pre>
    </div>
  );
}
