import { useState } from "react";
import { AddressField } from "./address-field";

export function DesignSystemDemo() {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState<Record<string, FormDataEntryValue> | null>(null);
  const clearError = (field: string) =>
    setErrors((current) => {
      const next = { ...current };
      delete next[field];
      return next;
    });

  return (
    <form
      className="not-prose flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        const data = Object.fromEntries(new FormData(event.currentTarget));
        const next: Record<string, string> = {};
        if (!data.deliveryId) next.delivery = "Pick an address from the list.";
        if (!data.billingId) next.billing = "Pick an address from the list.";
        setErrors(next);
        setSubmitted(Object.keys(next).length === 0 ? data : null);
      }}
    >
      <AddressField
        label="Delivery address"
        description="Start with the street name."
        placeholder="Vesterbrogade 28, st. 1"
        name="delivery"
        idName="deliveryId"
        error={errors.delivery}
        onSelect={() => clearError("delivery")}
      />
      <AddressField
        label="Billing address"
        description="Prefilled from a stored id."
        name="billing"
        idName="billingId"
        defaultAddressId="0a3f50a1-919f-32b8-e044-0003ba298018"
        error={errors.billing}
        onSelect={() => clearError("billing")}
      />
      <button
        type="submit"
        className="self-start rounded-lg bg-fd-primary px-3 py-1.5 text-sm font-medium text-fd-primary-foreground"
      >
        Save
      </button>
      {submitted && (
        <pre className="rounded-lg border bg-fd-muted p-3 text-xs">
          {JSON.stringify(submitted, null, 2)}
        </pre>
      )}
    </form>
  );
}
