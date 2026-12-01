import { useAddressInput } from "@dk-address/react";
import { StateInspector } from "../state-inspector";
import { DemoField } from "./demo-field";

/** Any component inside `AddressInput` can read its state. */
function Inspector() {
  const { state } = useAddressInput();
  return <StateInspector state={state} />;
}

export function StateDemo() {
  return (
    <div className="not-prose flex flex-col gap-4">
      {/* DemoField is AddressInput with the parts from the first demo. */}
      <DemoField>
        <Inspector />
      </DemoField>
    </div>
  );
}
