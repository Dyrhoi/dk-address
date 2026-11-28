/** Scenarios for `test/address-input.test.ts`, mounted in real Chrome one per page load. */
import { createClient } from "@repo/adressevaelger/client";
import { mountScenarios } from "@repo/browser-test/page";
// The library's recorded KDS responses, so tests never hit the real API.
import { fixtureFetch } from "../../../../packages/adressevaelger/test/helpers.ts";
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
} from "../../src/components/ui/address-input.tsx";

function Field({ inputClassName }: { inputClassName?: string }) {
  const client = createClient({
    fetch: fixtureFetch("search-vesterbrog", "search-vesterbrogade-street", "street-house-numbers"),
  });
  return (
    <div style={{ width: "24rem", padding: "1rem" }}>
      <AddressInput client={client} debounceMs={0}>
        <AddressInputLabel>Address</AddressInputLabel>
        <AddressInputControl data-testid="control">
          <AddressInputInput className={inputClassName} />
          <AddressInputClear />
        </AddressInputControl>
        <AddressInputHint />
        <AddressInputContent>
          <AddressInputEmpty />
          <AddressInputList />
        </AddressInputContent>
      </AddressInput>
    </div>
  );
}

mountScenarios({
  field: () => <Field />,
  "field-text-lg": () => <Field inputClassName="text-lg" />,
});
