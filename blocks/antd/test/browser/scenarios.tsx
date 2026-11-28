/**
 * Scenarios for `test/address-auto-complete.test.ts`, mounted in real Chrome one per page load.
 * Each puts the block in a `Form.Item` and exposes the form on `window.__form` for assertions.
 */
import { createClient } from "@repo/adressevaelger/client";
import { mountScenarios } from "@repo/browser-test/page";
import { Form, type FormInstance } from "antd";
import { useEffect } from "react";
// The library's recorded KDS responses, so tests never hit the real API.
import type { FixtureName } from "../../../../packages/adressevaelger/test/fixtures.ts";
import { fixtureFetch } from "../../../../packages/adressevaelger/test/helpers.ts";
import {
  AddressAutoComplete,
  type AddressAutoCompleteProps,
} from "../../src/address-auto-complete.tsx";

declare global {
  interface Window {
    __form?: FormInstance;
  }
}

const prefilledId = "0a3f50a1-919f-32b8-e044-0003ba298018";

function InForm({
  fixtures,
  initialValues,
  ...props
}: Omit<AddressAutoCompleteProps, "client"> & { fixtures: FixtureName[]; initialValues?: object }) {
  const [form] = Form.useForm();
  useEffect(() => {
    window.__form = form;
  }, [form]);
  return (
    <Form form={form} initialValues={initialValues} style={{ maxWidth: 520, padding: 16 }}>
      <Form.Item label="Address" name="addressId">
        <AddressAutoComplete
          client={createClient({ fetch: fixtureFetch(...fixtures) })}
          debounceMs={0}
          {...props}
        />
      </Form.Item>
    </Form>
  );
}

mountScenarios({
  street: () => (
    <InForm
      fixtures={["search-vesterbrog", "search-vesterbrogade-street", "street-house-numbers"]}
    />
  ),
  "access-address": () => (
    <InForm kind="accessAddress" fixtures={["search-access-vesterbrogade-28", "access-address"]} />
  ),
  prefilled: () => <InForm fixtures={["address"]} initialValues={{ addressId: prefilledId }} />,
});
