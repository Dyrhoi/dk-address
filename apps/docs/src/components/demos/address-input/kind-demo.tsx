import type { SearchKind } from "@dk-address/react";
import { useState } from "react";
import { KindToggle } from "../state-inspector";
import { DemoField } from "./demo-field";

export function KindDemo() {
  const [kind, setKind] = useState<SearchKind>("address");

  return (
    <div className="not-prose flex flex-col gap-4">
      <KindToggle value={kind} onChange={setKind} />
      {/* DemoField is AddressInput with the parts from the first demo. */}
      <DemoField kind={kind} />
    </div>
  );
}
