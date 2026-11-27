import { Button, ConfigProvider, Form, theme } from "antd";
import { useEffect, useState } from "react";
import { AddressAutoComplete } from "./address-auto-complete";

const required = [{ required: true, message: "Pick an address from the list" }];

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
        label="Delivery address"
        name="deliveryAddressId"
        rules={required}
        extra="Start with the street name."
      >
        <AddressAutoComplete placeholder="Vesterbrogade 28, st. 1" />
      </Form.Item>
      <Form.Item
        label="Billing address"
        name="billingAddressId"
        rules={required}
        extra="Prefilled from initialValues."
      >
        <AddressAutoComplete />
      </Form.Item>
      <Button type="primary" htmlType="submit">
        Save
      </Button>
      {submitted && <pre style={{ fontSize: 12 }}>{JSON.stringify(submitted, null, 2)}</pre>}
    </Form>
  );
}

/** The docs embed this page in an iframe: `?theme=dark` follows their theme, and the height is posted up. */
export function Demo() {
  const dark = new URLSearchParams(location.search).get("theme") === "dark";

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
      <div style={{ padding: "16px 16px 320px" }}>
        <DemoForm />
      </div>
    </ConfigProvider>
  );
}
