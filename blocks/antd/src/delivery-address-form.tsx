// An example built from the block: a pick fills the Form's other fields.
import { addressFields } from "@dk-address/react";
import { Button, Flex, Form, Input, type FormProps } from "antd";
import { AddressAutoComplete, type AddressAutoCompleteProps } from "./address-auto-complete";

const delivery = addressFields()
  .field("street", "street houseNumber")
  .field("floor", "floor")
  .field("door", "door")
  .field("postalCode", "postalCode")
  .field("city", "city");

export interface DeliveryAddress {
  street: string;
  floor?: string;
  door?: string;
  postalCode: string;
  city: string;
  /** Set while the fields hold the picked address. */
  addressId?: string;
}

export function DeliveryAddressForm({
  onFinish,
  ...options
}: Pick<FormProps<DeliveryAddress>, "onFinish"> &
  Omit<
    AddressAutoCompleteProps<"address", typeof delivery>,
    "kind" | "fields" | "searchField" | "onChange" | "onAddressIdChange"
  >) {
  const [form] = Form.useForm<DeliveryAddress>();
  return (
    <Form form={form} layout="vertical" onFinish={onFinish} style={{ maxWidth: 520 }}>
      <Form.Item
        label="Vej og husnummer"
        name="street"
        rules={[{ required: true, message: "Skriv vej og husnummer" }]}
      >
        <AddressAutoComplete
          fields={delivery}
          searchField="street"
          placeholder="Vesterbrogade 28"
          onAddressIdChange={(addressId) => form.setFieldValue("addressId", addressId || undefined)}
          {...options}
        />
      </Form.Item>
      <Flex gap={16}>
        <Form.Item label="Etage" name="floor" style={{ flex: 1 }}>
          <Input />
        </Form.Item>
        <Form.Item label="Dør" name="door" style={{ flex: 1 }}>
          <Input />
        </Form.Item>
      </Flex>
      <Flex gap={16}>
        <Form.Item
          label="Postnr."
          name="postalCode"
          rules={[{ required: true, message: "Skriv postnummeret" }]}
          style={{ width: 120 }}
        >
          <Input inputMode="numeric" />
        </Form.Item>
        <Form.Item
          label="By"
          name="city"
          rules={[{ required: true, message: "Skriv byen" }]}
          style={{ flex: 1 }}
        >
          <Input />
        </Form.Item>
      </Flex>
      <Form.Item name="addressId" hidden>
        <Input />
      </Form.Item>
      <Button type="primary" htmlType="submit">
        Gem
      </Button>
    </Form>
  );
}
