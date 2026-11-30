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
        if (!data.deliveryId) next.delivery = "Vælg en adresse fra listen.";
        if (!data.billingId) next.billing = "Vælg en adresse fra listen.";
        setErrors(next);
        setSubmitted(Object.keys(next).length === 0 ? data : null);
      }}
    >
      <AddressField
        label="Leveringsadresse"
        description="Start med vejnavnet."
        placeholder="Vesterbrogade 28, st. 1"
        name="delivery"
        idName="deliveryId"
        error={errors.delivery}
        onSelect={() => clearError("delivery")}
      />
      <AddressField
        label="Faktureringsadresse"
        description="Udfyldt fra et gemt id."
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
        Gem
      </button>
      {submitted && (
        <pre className="rounded-lg border bg-fd-muted p-3 text-xs">
          {JSON.stringify(submitted, null, 2)}
        </pre>
      )}
    </form>
  );
}
