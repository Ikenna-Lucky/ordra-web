import type { MasterDataTaxCode } from "./api";

// Same rounding as the backend, so the form shows the tax that will be saved.
export function taxMinor(amountMinor: number, ratePercent: number | string) {
  const rate = Math.round(Number(ratePercent) * 1_000_000);
  if (!Number.isSafeInteger(amountMinor) || !Number.isSafeInteger(rate)) {
    return 0;
  }
  const whole = BigInt(200_000_000);
  return Number(
    (BigInt(Math.max(0, amountMinor)) * BigInt(rate) * BigInt(2) +
      whole / BigInt(2)) /
      whole,
  );
}

export function formatRate(ratePercent?: number | string | null) {
  return `${Number(ratePercent ?? 0)}%`;
}

export function taxOptionLabel(taxCode: MasterDataTaxCode) {
  return taxCode.taxType === "EXEMPT"
    ? `${taxCode.code} (exempt)`
    : `${taxCode.code} (${formatRate(taxCode.ratePercent)})`;
}

// Codes that can be used on this date. Ones already on the order stay in the list.
export function taxCodesFor(
  taxCodes: MasterDataTaxCode[],
  orderDate: string,
  selectedIds: string[],
) {
  const day = orderDate || new Date().toISOString().slice(0, 10);
  return taxCodes.filter(
    (taxCode) =>
      selectedIds.includes(taxCode.id) ||
      (taxCode.isActive &&
        taxCode.taxType !== "WITHHOLDING" &&
        (taxCode.taxType === "EXEMPT" || taxCode.ratePercent != null) &&
        taxCode.effectiveFrom.slice(0, 10) <= day &&
        (!taxCode.effectiveTo || taxCode.effectiveTo.slice(0, 10) >= day)),
  );
}
