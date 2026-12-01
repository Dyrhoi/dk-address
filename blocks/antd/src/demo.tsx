import { Button, ConfigProvider, Form, theme } from "antd";
import { useEffect, useState } from "react";
import { AddressAutoComplete } from "./address-auto-complete";
import { DeliveryAddressForm, type DeliveryAddress } from "./delivery-address-form";

const required = [{ required: true, message: "Vælg en adresse fra listen" }];

function DemoForm() {
  const [submitted, setSubmitted] = useState<Record<string, unknown> | null>(null);
  return (
    <Form
      layout="vertical"
      initialValues={{ billingAddressId: "0a3f50a1-919f-32b8-e044-0003ba298018" }}
      onFinish={setSubmitted}
      onFinishFailed={() => setSubmitted(null)}
      style={{ maxWidth: 520 }}
    >
      <Form.Item
        label="Leveringsadresse"
        name="deliveryAddressId"
        rules={required}
        extra="Start med vejnavnet."
      >
        <AddressAutoComplete placeholder="Vesterbrogade 28, st. 1" />
      </Form.Item>
      <Form.Item
        label="Faktureringsadresse"
        name="billingAddressId"
        rules={required}
        extra="Udfyldt fra initialValues."
      >
        <AddressAutoComplete />
      </Form.Item>
      <Button type="primary" htmlType="submit">
        Gem
      </Button>
      {submitted && <pre style={{ fontSize: 12 }}>{JSON.stringify(submitted, null, 2)}</pre>}
    </Form>
  );
}

function FieldsDemo() {
  const [submitted, setSubmitted] = useState<DeliveryAddress | null>(null);
  return (
    <>
      <DeliveryAddressForm onFinish={setSubmitted} />
      {submitted && <pre style={{ fontSize: 12 }}>{JSON.stringify(submitted, null, 2)}</pre>}
    </>
  );
}

/**
 * The docs embed this page in an iframe: `?theme=dark` follows their theme, `?demo=fields` shows
 * the address split into fields, and the height is posted up.
 */
export function Demo() {
  const params = new URLSearchParams(location.search);
  const dark = params.get("theme") === "dark";
  const fields = params.get("demo") === "fields";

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
    <ConfigProvider
      theme={{ algorithm: dark ? theme.darkAlgorithm : theme.defaultAlgorithm }}
      // antd's Select (and so AutoComplete) defaults to autocomplete="new-password", which
      // makes password managers offer to generate a password for the address field.
      select={{ autoComplete: "off" }}
    >
      {/* Room below the form for the suggestions popup, which can't leave the iframe. */}
      <div style={{ padding: "16px 16px 320px" }}>{fields ? <FieldsDemo /> : <DemoForm />}</div>
    </ConfigProvider>
  );
}
