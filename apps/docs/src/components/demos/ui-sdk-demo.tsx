import {
  AddressAutocomplete,
  type AutosuggestState,
  type SearchKind,
} from "@repo/adressevaelger/ui-sdk";
import { useState } from "react";
import { KindToggle, StateInspector } from "./state-inspector";

export function UiSdkDemo() {
  const [kind, setKind] = useState<SearchKind>("address");
  const [state, setState] = useState<AutosuggestState | null>(null);

  return (
    <div className="not-prose flex flex-col gap-4">
      <KindToggle value={kind} onChange={setKind} />
      <AddressAutocomplete
        label="Address"
        placeholder="Try Vesterbrog"
        kind={kind}
        onStateChange={setState}
      />
      {state && <StateInspector state={state} />}
    </div>
  );
}
