"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ArrowRightLeft,
  Boxes,
  ClipboardList,
  Filter,
  PackageCheck,
  Plus,
  Search,
  ShieldAlert,
  Truck,
  Warehouse,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { AppShell } from "@/components/app/app-shell";
import { AppEmptyState, AppNotice } from "@/components/app/app-state";
import { useConfirmationDialog } from "@/components/app/confirmation-dialog";
import { MetricSymbol } from "@/components/app/metric-symbol";
import { WorkspaceLoadingState } from "@/components/app/loading-state";
import { useWorkflowRefresh } from "@/components/app/workflow-refresh";
import { OperationFeedback } from "@/components/app/operation-feedback";
import {
  ApiError,
  CurrentUserContext,
  InventoryAvailabilityRow,
  InventoryReservation,
  InventoryStockCount,
  InventoryTransfer,
  MasterDataProduct,
  TenantStructure,
  ordraApi,
} from "@/lib/api";
import { readSession } from "@/lib/session";

const displayFont =
  "font-['Segoe_UI_Variable_Display','Aptos_Display','Segoe_UI',system-ui,sans-serif]";

type InventoryData = {
  availability: InventoryAvailabilityRow[];
  context: CurrentUserContext;
  counts: InventoryStockCount[];
  products: MasterDataProduct[];
  reservations: InventoryReservation[];
  structure: TenantStructure;
  transfers: InventoryTransfer[];
};

type StockFilter = "all" | "low" | "reserved";

type AdjustmentForm = {
  productId: string;
  quantityDelta: string;
  reason: string;
  warehouseId: string;
};

type TransferForm = {
  destinationWarehouseId: string;
  note: string;
  productId: string;
  quantity: string;
  reference: string;
  sourceWarehouseId: string;
};

type StockCountForm = {
  lineId: string;
  physicalQty: string;
  productId: string;
  reason: string;
  reference: string;
  warehouseId: string;
};

type QuarantineForm = {
  productId: string;
  quantity: string;
  reason: string;
  warehouseId: string;
};

export default function InventoryPage() {
  const { confirm, confirmationDialog } = useConfirmationDialog();
  const workflow = useWorkflowRefresh();
  const [data, setData] = useState<InventoryData | null>(null);
  const [adjustmentForm, setAdjustmentForm] = useState<AdjustmentForm>({
    productId: "",
    quantityDelta: "",
    reason: "",
    warehouseId: "",
  });
  const [formState, setFormState] = useState<
    | "creating-transfer"
    | "dispatching-transfer"
    | "idle"
    | "posting-adjustment"
    | "posting-count"
    | "posting-quarantine"
    | "recording-count"
    | "releasing-quarantine"
    | "receiving-transfer"
    | "starting-count"
    | "submitting-count"
  >("idle");
  const [loadState, setLoadState] = useState<
    "loading" | "ready" | "signed-out" | "error"
  >("loading");
  const [message, setMessage] = useState("");
  const [quarantineForm, setQuarantineForm] = useState<QuarantineForm>({
    productId: "",
    quantity: "1",
    reason: "",
    warehouseId: "",
  });
  const [stockFilter, setStockFilter] = useState<StockFilter>("all");
  const [stockCountForm, setStockCountForm] = useState<StockCountForm>({
    lineId: "",
    physicalQty: "",
    productId: "",
    reason: "",
    reference: suggestedCountReference(),
    warehouseId: "",
  });
  const [stockSearch, setStockSearch] = useState("");
  const [transferForm, setTransferForm] = useState<TransferForm>({
    destinationWarehouseId: "",
    note: "",
    productId: "",
    quantity: "1",
    reference: suggestedTransferReference(),
    sourceWarehouseId: "",
  });

  useEffect(() => {
    let isMounted = true;
    const session = readSession();

    if (!session) {
      Promise.resolve().then(() => {
        if (isMounted) {
          setLoadState("signed-out");
        }
      });
      return;
    }

    Promise.all([
      ordraApi.me(session.accessToken),
      ordraApi.inventoryAvailability(session.accessToken),
      ordraApi.inventoryReservations(session.accessToken),
      ordraApi.inventoryTransfers(session.accessToken),
      ordraApi.inventoryCounts(session.accessToken),
      ordraApi.masterDataProducts(session.accessToken),
      ordraApi.tenantStructure(session.accessToken),
    ])
      .then(
        ([
          context,
          availability,
          reservations,
          transfers,
          counts,
          products,
          structure,
        ]) => {
          if (!isMounted) {
            return;
          }

          setData({
            availability,
            context,
            counts,
            products,
            reservations,
            structure,
            transfers,
          });
          setAdjustmentForm((current) => ({
            ...current,
            productId:
              current.productId ||
              products.find((product) => product.isActive)?.id ||
              "",
            warehouseId:
              current.warehouseId ||
              structure.warehouses.find((warehouse) => warehouse.isActive)
                ?.id ||
              "",
          }));
          setQuarantineForm((current) => ({
            ...current,
            productId:
              current.productId ||
              products.find((product) => product.isActive)?.id ||
              "",
            warehouseId:
              current.warehouseId ||
              structure.warehouses.find((warehouse) => warehouse.isActive)
                ?.id ||
              "",
          }));
          setStockCountForm((current) => ({
            ...current,
            lineId: current.lineId || firstOpenCountLine(counts)?.value || "",
            productId:
              current.productId ||
              products.find((product) => product.isActive)?.id ||
              "",
            warehouseId:
              current.warehouseId ||
              structure.warehouses.find((warehouse) => warehouse.isActive)
                ?.id ||
              "",
          }));
          setTransferForm((current) => ({
            ...current,
            destinationWarehouseId:
              current.destinationWarehouseId ||
              structure.warehouses.filter((warehouse) => warehouse.isActive)[1]
                ?.id ||
              "",
            productId:
              current.productId ||
              products.find((product) => product.isActive)?.id ||
              "",
            sourceWarehouseId:
              current.sourceWarehouseId ||
              structure.warehouses.find((warehouse) => warehouse.isActive)
                ?.id ||
              "",
          }));
          setLoadState("ready");
        },
      )
      .catch(() => {
        if (isMounted) {
          setLoadState("error");
        }
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const view = useMemo(
    () => buildInventoryView(data, stockSearch, stockFilter),
    [data, stockFilter, stockSearch],
  );

  async function refreshInventory(accessToken: string) {
    const [context, availability, reservations, transfers, counts, products, structure] =
      await Promise.all([
        ordraApi.me(accessToken),
        ordraApi.inventoryAvailability(accessToken),
        ordraApi.inventoryReservations(accessToken),
        ordraApi.inventoryTransfers(accessToken),
        ordraApi.inventoryCounts(accessToken),
        ordraApi.masterDataProducts(accessToken),
        ordraApi.tenantStructure(accessToken),
      ]);

    setData({
      availability,
      context,
      counts,
      products,
      reservations,
      structure,
      transfers,
    });
    setLoadState("ready");
  }

  async function postAdjustment() {
    const session = readSession();

    if (!session) {
      setLoadState("signed-out");
      return;
    }

    if (!canManageInventory(data)) {
      setMessage("You need inventory permission to post stock adjustments.");
      return;
    }

    if (
      !(await confirm({
        confirmLabel: "Post adjustment",
        description:
          "Inventory balances will change immediately after this adjustment is posted.",
        title: "Post stock adjustment",
      }))
    ) {
      return;
    }

    if (!workflow.begin()) return;
    setFormState("posting-adjustment");
    setMessage("");

    try {
      await ordraApi.postStockAdjustment(session.accessToken, {
        movementType: "ADJUSTMENT",
        productId: adjustmentForm.productId,
        quantityDelta: Number(adjustmentForm.quantityDelta),
        reason: adjustmentForm.reason.trim() || undefined,
        sourceType: "manual_adjustment",
        warehouseId: adjustmentForm.warehouseId,
      });
      await workflow.refresh(() => refreshInventory(session.accessToken));
      setAdjustmentForm((current) => ({
        ...current,
        quantityDelta: "",
        reason: "",
      }));
      setMessage("Stock adjustment posted.");
    } catch (error) {
      setMessage(errorMessage(error, "Stock adjustment could not be posted."));
    } finally {
      workflow.finish();
      setFormState("idle");
    }
  }

  async function createTransfer() {
    const session = readSession();

    if (!session) {
      setLoadState("signed-out");
      return;
    }

    if (!canManageInventory(data)) {
      setMessage("You need inventory permission to create stock transfers.");
      return;
    }

    if (!workflow.begin()) return;
    setFormState("creating-transfer");
    setMessage("");

    try {
      await ordraApi.createStockTransfer(session.accessToken, {
        destinationWarehouseId: transferForm.destinationWarehouseId,
        lines: [
          {
            productId: transferForm.productId,
            requestedQty: Number(transferForm.quantity),
          },
        ],
        note: transferForm.note.trim() || undefined,
        reference: transferForm.reference.trim().toUpperCase(),
        sourceWarehouseId: transferForm.sourceWarehouseId,
      });
      await workflow.refresh(() => refreshInventory(session.accessToken));
      setTransferForm((current) => ({
        ...current,
        note: "",
        quantity: "1",
        reference: suggestedTransferReference(),
      }));
      setMessage("Stock transfer created.");
    } catch (error) {
      setMessage(errorMessage(error, "Stock transfer could not be created."));
    } finally {
      workflow.finish();
      setFormState("idle");
    }
  }

  async function runTransferAction(
    transferId: string,
    action: "dispatch" | "receive",
  ) {
    const session = readSession();

    if (!session) {
      setLoadState("signed-out");
      return;
    }

    if (!canManageInventory(data)) {
      setMessage("You need inventory permission to dispatch or receive transfers.");
      return;
    }

    if (
      !(await confirm({
        confirmLabel: action === "dispatch" ? "Dispatch" : "Receive",
        description:
          action === "dispatch"
            ? "Stock will leave the source warehouse and wait for receiving."
            : "Stock will enter the destination warehouse and update availability.",
        title:
          action === "dispatch" ? "Dispatch stock transfer" : "Receive stock transfer",
      }))
    ) {
      return;
    }

    if (!workflow.begin()) return;
    setFormState(
      action === "dispatch" ? "dispatching-transfer" : "receiving-transfer",
    );
    setMessage("");

    try {
      if (action === "dispatch") {
        await ordraApi.dispatchStockTransfer(session.accessToken, transferId);
      } else {
        await ordraApi.receiveStockTransfer(session.accessToken, transferId);
      }
      await workflow.refresh(() => refreshInventory(session.accessToken));
      setMessage(
        action === "dispatch" ? "Transfer dispatched." : "Transfer received.",
      );
    } catch (error) {
      setMessage(
        errorMessage(error, "Transfer action could not be completed."),
      );
    } finally {
      workflow.finish();
      setFormState("idle");
    }
  }

  async function createStockCount() {
    const session = readSession();

    if (!session) {
      setLoadState("signed-out");
      return;
    }

    if (!canManageInventory(data)) {
      setMessage("You need inventory permission to open stock counts.");
      return;
    }

    if (!workflow.begin()) return;
    setFormState("starting-count");
    setMessage("");

    try {
      const count = await ordraApi.createStockCount(session.accessToken, {
        productIds: [stockCountForm.productId],
        reference: stockCountForm.reference.trim().toUpperCase(),
        warehouseId: stockCountForm.warehouseId,
      });
      await workflow.refresh(() => refreshInventory(session.accessToken));
      setStockCountForm((current) => ({
        ...current,
        lineId: count.lines[0]?.id ?? current.lineId,
        physicalQty: "",
        reason: "",
        reference: suggestedCountReference(),
      }));
      setMessage("Stock count opened.");
    } catch (error) {
      setMessage(errorMessage(error, "Stock count could not be opened."));
    } finally {
      workflow.finish();
      setFormState("idle");
    }
  }

  async function recordCountLine() {
    const session = readSession();
    const selectedLine = view.countLineOptions.find(
      (option) => option.value === stockCountForm.lineId,
    );

    if (!session) {
      setLoadState("signed-out");
      return;
    }

    if (!selectedLine || !("countId" in selectedLine)) {
      setMessage("Choose an open count line before recording quantity.");
      return;
    }

    if (!canManageInventory(data)) {
      setMessage("You need inventory permission to record count lines.");
      return;
    }

    if (!workflow.begin()) return;
    setFormState("recording-count");
    setMessage("");

    try {
      await ordraApi.recordStockCountLine(
        session.accessToken,
        selectedLine.countId,
        stockCountForm.lineId,
        {
          physicalQty: Number(stockCountForm.physicalQty),
          reason: stockCountForm.reason.trim() || undefined,
        },
      );
      await workflow.refresh(() => refreshInventory(session.accessToken));
      setStockCountForm((current) => ({
        ...current,
        lineId: "",
        physicalQty: "",
        reason: "",
      }));
      setMessage("Physical quantity recorded.");
    } catch (error) {
      setMessage(errorMessage(error, "Count line could not be recorded."));
    } finally {
      workflow.finish();
      setFormState("idle");
    }
  }

  async function runCountAction(countId: string, action: "post" | "submit") {
    const session = readSession();

    if (!session) {
      setLoadState("signed-out");
      return;
    }

    if (!canManageInventory(data)) {
      setMessage("You need inventory permission to submit or post stock counts.");
      return;
    }

    if (
      !(await confirm({
        confirmLabel: action === "submit" ? "Submit count" : "Post count",
        description:
          action === "submit"
            ? "The count will move to review before final posting."
            : "Count variances will update inventory balances.",
        title: action === "submit" ? "Submit stock count" : "Post stock count",
      }))
    ) {
      return;
    }

    if (!workflow.begin()) return;
    setFormState(action === "submit" ? "submitting-count" : "posting-count");
    setMessage("");

    try {
      if (action === "submit") {
        await ordraApi.submitStockCount(session.accessToken, countId);
      } else {
        await ordraApi.postStockCount(session.accessToken, countId);
      }
      await workflow.refresh(() => refreshInventory(session.accessToken));
      setMessage(
        action === "submit" ? "Stock count submitted." : "Stock count posted.",
      );
    } catch (error) {
      setMessage(
        errorMessage(error, "Stock count action could not be completed."),
      );
    } finally {
      workflow.finish();
      setFormState("idle");
    }
  }

  async function runQuarantineAction(action: "quarantine" | "release") {
    const session = readSession();

    if (!session) {
      setLoadState("signed-out");
      return;
    }

    if (!canManageInventory(data)) {
      setMessage("You need inventory permission to manage quarantine stock.");
      return;
    }

    if (
      !(await confirm({
        confirmLabel: action === "quarantine" ? "Quarantine" : "Release",
        description:
          action === "quarantine"
            ? "This quantity will no longer be available to sell."
            : "This quantity will return to available stock.",
        title:
          action === "quarantine"
            ? "Move stock into quarantine"
            : "Release quarantined stock",
      }))
    ) {
      return;
    }

    if (!workflow.begin()) return;
    setFormState(
      action === "quarantine" ? "posting-quarantine" : "releasing-quarantine",
    );
    setMessage("");

    try {
      const body = {
        productId: quarantineForm.productId,
        quantity: Number(quarantineForm.quantity),
        reason: quarantineForm.reason.trim() || undefined,
        sourceType: "manual_quarantine",
        warehouseId: quarantineForm.warehouseId,
      };

      if (action === "quarantine") {
        await ordraApi.quarantineStock(session.accessToken, body);
      } else {
        await ordraApi.releaseQuarantinedStock(session.accessToken, body);
      }
      await workflow.refresh(() => refreshInventory(session.accessToken));
      setQuarantineForm((current) => ({
        ...current,
        quantity: "1",
        reason: "",
      }));
      setMessage(
        action === "quarantine"
          ? "Stock moved into quarantine."
          : "Stock released from quarantine.",
      );
    } catch (error) {
      setMessage(
        errorMessage(error, "Quarantine action could not be completed."),
      );
    } finally {
      workflow.finish();
      setFormState("idle");
    }
  }

  if (loadState === "loading") {
    return (
      <AppShell active="inventory">
        {confirmationDialog}
        <WorkspaceLoadingState label="Loading inventory controls" />
      </AppShell>
    );
  }

  return (
    <AppShell active="inventory">
      {confirmationDialog}
      {loadState === "error" ? (
        <Notice message="Inventory data could not be loaded from the backend." />
      ) : null}

      {loadState === "signed-out" ? (
        <Notice message="Sign in to load warehouse availability and stock controls." />
      ) : null}

      {message ? <OperationFeedback message={message} /> : null}
      {workflow.notice}

      <section className="grid gap-4 rounded-[14px] border border-[rgb(16_20_15_/_9%)] bg-[#fffaf1] p-5 shadow-[0_12px_35px_rgb(37_32_20_/_5%)]">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-5 max-[860px]:grid-cols-1">
          <div>
            <p className="m-0 text-[0.75rem] font-black uppercase tracking-[0.12em] text-[var(--muted)]">
              Warehouse desk
            </p>
            <h1
              className={`${displayFont} mt-3 mb-0 max-w-[920px] text-[2.75rem] font-[390] leading-[1.06] tracking-0 max-[760px]:text-[2.15rem]`}
            >
              Know what is free, promised, counted, and moving across every
              location.
            </h1>
          </div>
          <span className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md border border-[rgb(16_20_15_/_9%)] bg-[#fffdf7] px-4 text-sm font-semibold text-[var(--muted)]">
            Live warehouse data
          </span>
        </div>

        <div className="grid grid-cols-4 gap-3 max-[1080px]:grid-cols-2 max-[620px]:grid-cols-1">
          {view.metrics.map(({ danger, Icon, label, note, value }) => (
            <article
              className={`min-h-[118px] rounded-[12px] border p-4 ${
                danger
                  ? "border-[rgb(185_108_0_/_16%)] bg-[#f4ead8]"
                  : "border-[rgb(16_20_15_/_8%)] bg-[#fffdf7]"
              }`}
              key={label}
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="m-0 text-sm font-semibold text-[var(--muted)]">
                    {label}
                  </p>
                  <strong className="mt-2 block text-[1.85rem] leading-none">
                    {value}
                  </strong>
                </div>
                <MetricSymbol danger={danger} Icon={Icon} />
              </div>
              <p
                className={`mt-3 mb-0 text-sm font-semibold ${
                  danger ? "text-[var(--amber)]" : "text-[#15934a]"
                }`}
              >
                {note}
              </p>
            </article>
          ))}
        </div>
      </section>

      <section className="grid grid-cols-4 gap-4 max-[1280px]:grid-cols-2 max-[720px]:grid-cols-1">
        {view.lanes.map((lane) => (
          <Lane key={lane.title} lane={lane} />
        ))}
      </section>

      <section className="grid grid-cols-[minmax(0,0.47fr)_minmax(0,0.53fr)] gap-4 max-[1120px]:grid-cols-1">
        <article className="rounded-[14px] border border-[rgb(16_20_15_/_9%)] bg-[#fffaf1] p-5 shadow-[0_12px_35px_rgb(37_32_20_/_5%)]">
          <div className="mb-4 grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3 max-[760px]:grid-cols-1">
            <div>
              <h2 className={`${displayFont} m-0 text-[1.14rem] font-[520]`}>
                Stock adjustment
              </h2>
              <p className="mt-1 mb-0 text-sm text-[var(--muted)]">
                Post found stock, write-offs, and correction movements.
              </p>
            </div>
            <button
              className="inline-flex min-h-10 cursor-pointer items-center justify-center gap-2 rounded-md bg-[var(--green-dark)] px-4 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
              disabled={
                (workflow.blocked || formState !== "idle") ||
                !view.canManageInventory ||
                !adjustmentForm.productId ||
                !adjustmentForm.warehouseId ||
                !adjustmentForm.quantityDelta ||
                Number(adjustmentForm.quantityDelta) === 0
              }
              onClick={postAdjustment}
              type="button"
            >
              <Plus size={16} aria-hidden="true" />
              {formState === "posting-adjustment"
                ? "Posting"
                : "Post adjustment"}
            </button>
          </div>
          <div className="grid grid-cols-1 gap-3">
            <FormSelect
              label="Product"
              onChange={(value) =>
                setAdjustmentForm((current) => ({
                  ...current,
                  productId: value,
                }))
              }
              options={view.productOptions}
              value={adjustmentForm.productId}
            />
            <FormSelect
              label="Warehouse"
              onChange={(value) =>
                setAdjustmentForm((current) => ({
                  ...current,
                  warehouseId: value,
                }))
              }
              options={view.warehouseOptions}
              value={adjustmentForm.warehouseId}
            />
            <FormField
              label="Qty delta"
              onChange={(value) =>
                setAdjustmentForm((current) => ({
                  ...current,
                  quantityDelta: value,
                }))
              }
              type="number"
              value={adjustmentForm.quantityDelta}
            />
            <FormField
              label="Reason"
              onChange={(value) =>
                setAdjustmentForm((current) => ({
                  ...current,
                  reason: value,
                }))
              }
              value={adjustmentForm.reason}
            />
          </div>
        </article>

        <article className="rounded-[14px] border border-[rgb(16_20_15_/_9%)] bg-[#fffaf1] p-5 shadow-[0_12px_35px_rgb(37_32_20_/_5%)]">
          <div className="mb-4 grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3 max-[760px]:grid-cols-1">
            <div>
              <h2 className={`${displayFont} m-0 text-[1.14rem] font-[520]`}>
                Stock transfer
              </h2>
              <p className="mt-1 mb-0 text-sm text-[var(--muted)]">
                Create a warehouse-to-warehouse transfer request.
              </p>
            </div>
            <button
              className="inline-flex min-h-10 cursor-pointer items-center justify-center gap-2 rounded-md bg-[var(--green-dark)] px-4 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
              disabled={
                (workflow.blocked || formState !== "idle") ||
                !view.canManageInventory ||
                !transferForm.reference.trim() ||
                !transferForm.productId ||
                !transferForm.sourceWarehouseId ||
                !transferForm.destinationWarehouseId ||
                transferForm.sourceWarehouseId ===
                  transferForm.destinationWarehouseId ||
                Number(transferForm.quantity) <= 0
              }
              onClick={createTransfer}
              type="button"
            >
              <ArrowRightLeft size={16} aria-hidden="true" />
              {formState === "creating-transfer"
                ? "Creating"
                : "Create transfer"}
            </button>
          </div>
          <div className="grid grid-cols-2 gap-3 max-[640px]:grid-cols-1">
            <FormField
              label="Reference"
              onChange={(value) =>
                setTransferForm((current) => ({ ...current, reference: value }))
              }
              value={transferForm.reference}
            />
            <FormSelect
              label="Product"
              onChange={(value) =>
                setTransferForm((current) => ({ ...current, productId: value }))
              }
              options={view.productOptions}
              value={transferForm.productId}
            />
            <FormField
              label="Qty"
              onChange={(value) =>
                setTransferForm((current) => ({ ...current, quantity: value }))
              }
              type="number"
              value={transferForm.quantity}
            />
            <FormSelect
              label="From"
              onChange={(value) =>
                setTransferForm((current) => ({
                  ...current,
                  sourceWarehouseId: value,
                }))
              }
              options={view.warehouseOptions}
              value={transferForm.sourceWarehouseId}
            />
            <FormSelect
              label="To"
              onChange={(value) =>
                setTransferForm((current) => ({
                  ...current,
                  destinationWarehouseId: value,
                }))
              }
              options={view.warehouseOptions}
              value={transferForm.destinationWarehouseId}
            />
            <FormField
              label="Note"
              onChange={(value) =>
                setTransferForm((current) => ({ ...current, note: value }))
              }
              value={transferForm.note}
            />
          </div>
        </article>
      </section>

      <section className="grid grid-cols-[minmax(0,0.56fr)_minmax(0,0.44fr)] gap-4 max-[1120px]:grid-cols-1">
        <article className="rounded-[14px] border border-[rgb(16_20_15_/_9%)] bg-[#fffaf1] p-5 shadow-[0_12px_35px_rgb(37_32_20_/_5%)]">
          <div className="mb-4 grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3 max-[760px]:grid-cols-1">
            <div>
              <h2 className={`${displayFont} m-0 text-[1.14rem] font-[520]`}>
                Stock count
              </h2>
              <p className="mt-1 mb-0 text-sm text-[var(--muted)]">
                Open a count, record physical quantity, then submit for posting.
              </p>
            </div>
            <button
              className="inline-flex min-h-10 cursor-pointer items-center justify-center gap-2 rounded-md bg-[var(--green-dark)] px-4 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
              disabled={
                (workflow.blocked || formState !== "idle") ||
                !view.canManageInventory ||
                !stockCountForm.reference.trim() ||
                !stockCountForm.productId ||
                !stockCountForm.warehouseId
              }
              onClick={createStockCount}
              type="button"
            >
              <ClipboardList size={16} aria-hidden="true" />
              {formState === "starting-count" ? "Opening" : "Open count"}
            </button>
          </div>
          <div className="grid grid-cols-2 gap-3 max-[760px]:grid-cols-1">
            <FormField
              label="Reference"
              onChange={(value) =>
                setStockCountForm((current) => ({
                  ...current,
                  reference: value,
                }))
              }
              value={stockCountForm.reference}
            />
            <FormSelect
              label="Product"
              onChange={(value) =>
                setStockCountForm((current) => ({
                  ...current,
                  productId: value,
                }))
              }
              options={view.productOptions}
              value={stockCountForm.productId}
            />
            <FormSelect
              label="Warehouse"
              onChange={(value) =>
                setStockCountForm((current) => ({
                  ...current,
                  warehouseId: value,
                }))
              }
              options={view.warehouseOptions}
              value={stockCountForm.warehouseId}
            />
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3 max-[980px]:grid-cols-1">
            <FormSelect
              label="Open count line"
              onChange={(value) =>
                setStockCountForm((current) => ({
                  ...current,
                  lineId: value,
                }))
              }
              options={view.countLineOptions}
              value={stockCountForm.lineId}
            />
            <FormField
              label="Physical qty"
              onChange={(value) =>
                setStockCountForm((current) => ({
                  ...current,
                  physicalQty: value,
                }))
              }
              type="number"
              value={stockCountForm.physicalQty}
            />
            <FormField
              label="Reason"
              onChange={(value) =>
                setStockCountForm((current) => ({
                  ...current,
                  reason: value,
                }))
              }
              value={stockCountForm.reason}
            />
            <button
              className="mt-[1.4rem] inline-flex min-h-10 cursor-pointer items-center justify-center rounded-md border border-[rgb(16_20_15_/_10%)] bg-[#fffdf7] px-4 text-sm font-bold text-[var(--green-dark)] disabled:cursor-not-allowed disabled:opacity-60 max-[980px]:mt-0"
              disabled={
                (workflow.blocked || formState !== "idle") ||
                !view.canManageInventory ||
                !stockCountForm.lineId ||
                stockCountForm.physicalQty === "" ||
                Number(stockCountForm.physicalQty) < 0
              }
              onClick={recordCountLine}
              type="button"
            >
              {formState === "recording-count" ? "Recording" : "Record"}
            </button>
          </div>
        </article>

        <article className="rounded-[14px] border border-[rgb(16_20_15_/_9%)] bg-[#fffaf1] p-5 shadow-[0_12px_35px_rgb(37_32_20_/_5%)]">
          <div className="mb-4">
            <h2 className={`${displayFont} m-0 text-[1.14rem] font-[520]`}>
              Quarantine control
            </h2>
            <p className="mt-1 mb-0 text-sm text-[var(--muted)]">
              Hold damaged, disputed, or inspection stock outside availability.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-3 max-[640px]:grid-cols-1">
            <FormSelect
              label="Product"
              onChange={(value) =>
                setQuarantineForm((current) => ({
                  ...current,
                  productId: value,
                }))
              }
              options={view.productOptions}
              value={quarantineForm.productId}
            />
            <FormSelect
              label="Warehouse"
              onChange={(value) =>
                setQuarantineForm((current) => ({
                  ...current,
                  warehouseId: value,
                }))
              }
              options={view.warehouseOptions}
              value={quarantineForm.warehouseId}
            />
            <FormField
              label="Qty"
              onChange={(value) =>
                setQuarantineForm((current) => ({
                  ...current,
                  quantity: value,
                }))
              }
              type="number"
              value={quarantineForm.quantity}
            />
            <FormField
              label="Reason"
              onChange={(value) =>
                setQuarantineForm((current) => ({
                  ...current,
                  reason: value,
                }))
              }
              value={quarantineForm.reason}
            />
          </div>
          <div className="mt-4 flex flex-wrap gap-3">
            <button
              className="inline-flex min-h-10 cursor-pointer items-center justify-center rounded-md bg-[var(--green-dark)] px-4 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
              disabled={
                (workflow.blocked || formState !== "idle") ||
                !view.canManageInventory ||
                !quarantineForm.productId ||
                !quarantineForm.warehouseId ||
                Number(quarantineForm.quantity) <= 0
              }
              onClick={() => runQuarantineAction("quarantine")}
              type="button"
            >
              {formState === "posting-quarantine" ? "Holding" : "Quarantine"}
            </button>
            <button
              className="inline-flex min-h-10 cursor-pointer items-center justify-center rounded-md border border-[rgb(16_20_15_/_10%)] bg-[#fffdf7] px-4 text-sm font-bold text-[var(--green-dark)] disabled:cursor-not-allowed disabled:opacity-60"
              disabled={
                (workflow.blocked || formState !== "idle") ||
                !view.canManageInventory ||
                !quarantineForm.productId ||
                !quarantineForm.warehouseId ||
                Number(quarantineForm.quantity) <= 0
              }
              onClick={() => runQuarantineAction("release")}
              type="button"
            >
              {formState === "releasing-quarantine" ? "Releasing" : "Release"}
            </button>
          </div>
        </article>
      </section>

      <section className="grid grid-cols-[minmax(330px,0.38fr)_minmax(0,0.62fr)] gap-4 max-[1120px]:grid-cols-1">
        <article className="rounded-[14px] border border-[rgb(16_20_15_/_9%)] bg-[#fffaf1] p-5 shadow-[0_12px_35px_rgb(37_32_20_/_5%)]">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className={`${displayFont} m-0 text-[1.14rem] font-[520]`}>
              Warehouse signal
            </h2>
            <span className="rounded-full bg-[rgb(0_123_95_/_8%)] px-3 py-1 text-xs font-bold text-[var(--green-dark)]">
              {view.warehouseMeta}
            </span>
          </div>

          {view.warehouses.length > 0 ? (
            <div className="grid gap-3">
              {view.warehouses.map((warehouse) => (
                <div
                  className="rounded-[12px] border border-[rgb(16_20_15_/_8%)] bg-[#fffdf7] p-4"
                  key={warehouse.id}
                >
                  <div className="mb-3 flex items-start justify-between gap-3">
                    <div>
                      <strong className="block text-sm">
                        {warehouse.name}
                      </strong>
                      <span className="text-sm text-[var(--muted)]">
                        {warehouse.code}
                      </span>
                    </div>
                    <StatusPill state={warehouse.state} />
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-sm">
                    <MiniStat label="On hand" value={warehouse.onHand} />
                    <MiniStat label="Reserved" value={warehouse.reserved} />
                    <MiniStat label="Low rows" value={warehouse.lowRows} />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState message="Warehouse balances will appear after stock is posted." />
          )}
        </article>

        <article className="rounded-[14px] border border-[rgb(16_20_15_/_9%)] bg-[#fffaf1] p-5 shadow-[0_12px_35px_rgb(37_32_20_/_5%)]">
          <div className="mb-4 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 max-[760px]:grid-cols-1">
            <div>
              <h2 className={`${displayFont} m-0 text-[1.14rem] font-[520]`}>
                Stock ledger
              </h2>
              <p className="mt-1 mb-0 text-sm text-[var(--muted)]">
                {view.stockMeta}
              </p>
            </div>
            <div className="flex flex-wrap justify-end gap-2 max-[760px]:justify-start">
              <label className="inline-flex min-h-10 items-center gap-2 rounded-full border border-[rgb(16_20_15_/_10%)] bg-[#fffaf0] px-4 text-sm font-bold text-[var(--muted)]">
                <Search size={16} aria-hidden="true" />
                <input
                  className="w-[150px] border-0 bg-transparent p-0 text-sm font-bold text-[var(--ink)] outline-none placeholder:text-[var(--muted)]"
                  onChange={(event) => setStockSearch(event.target.value)}
                  placeholder="Search SKU"
                  value={stockSearch}
                />
              </label>
              <span className="inline-flex min-h-10 items-center gap-2 rounded-full border border-[rgb(16_20_15_/_10%)] bg-[#fffaf0] px-3 text-sm font-bold text-[var(--muted)]">
                <Filter size={16} aria-hidden="true" />
                {(["all", "low", "reserved"] as const).map((filter) => (
                  <button
                    className={`rounded-full px-3 py-1 text-xs font-black capitalize ${
                      stockFilter === filter
                        ? "bg-[rgb(0_123_95_/_10%)] text-[var(--green-dark)]"
                        : "text-[var(--muted)]"
                    }`}
                    key={filter}
                    onClick={() => setStockFilter(filter)}
                    type="button"
                  >
                    {filter}
                  </button>
                ))}
              </span>
            </div>
          </div>

          {view.stockRows.length > 0 ? (
            <div className="grid gap-2">
              {view.stockRows.map((row) => (
                <div
                  className="grid grid-cols-[minmax(180px,1.2fr)_0.85fr_repeat(3,minmax(76px,0.35fr))_auto] items-center gap-3 rounded-[12px] border border-[rgb(16_20_15_/_8%)] bg-[#fffdf7] px-4 py-3 text-sm max-[980px]:grid-cols-2 max-[560px]:grid-cols-1"
                  key={row.id}
                >
                  <div>
                    <strong className="block text-[var(--ink)]">
                      {row.name}
                    </strong>
                    <span className="text-[var(--muted)]">{row.sku}</span>
                  </div>
                  <span className="text-[var(--muted)]">{row.location}</span>
                  <MiniStat label="On hand" value={row.onHand} />
                  <MiniStat label="Reserved" value={row.reserved} />
                  <MiniStat label="Available" value={row.available} />
                  <StatusPill state={row.state} />
                </div>
              ))}
            </div>
          ) : (
            <EmptyState message="No stock balances have been posted yet." />
          )}
        </article>
      </section>

      <section className="grid grid-cols-[minmax(0,0.58fr)_minmax(320px,0.42fr)] gap-4 pb-4 max-[1080px]:grid-cols-1">
        <MovementPanel
          empty="Reservations, transfers, and stock counts will appear here."
          items={view.movements}
          meta="Backend lists"
          onTransferAction={runTransferAction}
          running={(workflow.blocked || formState !== "idle") || !view.canManageInventory}
          title="Movement records"
        />
        <MovementPanel
          empty="Open counts will appear when warehouse teams start counting."
          items={view.countItems}
          meta={view.countMeta}
          onCountAction={runCountAction}
          running={(workflow.blocked || formState !== "idle") || !view.canManageInventory}
          title="Count control"
          warm
        />
      </section>
    </AppShell>
  );
}

type LaneView = {
  count: string;
  empty: string;
  Icon: LucideIcon;
  items: Array<{
    detail: string;
    id: string;
    meta: string;
    title: string;
    tone: "good" | "neutral" | "warning";
  }>;
  title: string;
};

function Lane({ lane }: { lane: LaneView }) {
  const Icon = lane.Icon;

  return (
    <article className="grid min-h-[320px] grid-rows-[auto_1fr] rounded-[14px] border border-[rgb(16_20_15_/_9%)] bg-[#fffaf1] shadow-[0_12px_35px_rgb(37_32_20_/_5%)]">
      <header className="flex items-center justify-between gap-3 border-b border-[rgb(16_20_15_/_8%)] px-4 py-4">
        <div className="flex items-center gap-3">
          <span className="inline-flex size-10 items-center justify-center rounded-[12px] bg-[rgb(0_123_95_/_8%)] text-[var(--green)]">
            <Icon size={19} aria-hidden="true" />
          </span>
          <h2 className="m-0 text-sm font-black uppercase tracking-[0.08em]">
            {lane.title}
          </h2>
        </div>
        <span className="rounded-full bg-[#fffdf7] px-3 py-1 text-xs font-black text-[var(--green-dark)]">
          {lane.count}
        </span>
      </header>

      {lane.items.length > 0 ? (
        <div className="grid content-start gap-3 p-3">
          {lane.items.map((item) => (
            <div
              className="rounded-[12px] border border-[rgb(16_20_15_/_8%)] bg-[#fffdf7] p-4 transition hover:border-[rgb(0_123_95_/_24%)] hover:shadow-[0_10px_26px_rgb(37_32_20_/_6%)]"
              key={item.id}
            >
              <div className="flex items-start justify-between gap-3">
                <strong className="text-sm">{item.title}</strong>
                <StatusPill state={item.tone} text={item.meta} />
              </div>
              <p className="mt-2 mb-0 text-sm leading-[1.45] text-[var(--muted)]">
                {item.detail}
              </p>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid place-items-center p-5 text-center text-sm text-[var(--muted)]">
          {lane.empty}
        </div>
      )}
    </article>
  );
}

function MovementPanel({
  empty,
  items,
  meta,
  onCountAction,
  onTransferAction,
  running = false,
  title,
  warm = false,
}: {
  empty: string;
  items: Array<{
    action?: "dispatch" | "receive";
    detail: string;
    id: string;
    meta: string;
    title: string;
    countAction?: "post" | "submit";
    countId?: string;
    transferId?: string;
  }>;
  meta: string;
  onCountAction?: (countId: string, action: "post" | "submit") => void;
  onTransferAction?: (
    transferId: string,
    action: "dispatch" | "receive",
  ) => void;
  running?: boolean;
  title: string;
  warm?: boolean;
}) {
  return (
    <article
      className={`rounded-[14px] border p-5 shadow-[0_12px_35px_rgb(37_32_20_/_5%)] ${
        warm
          ? "border-[rgb(81_61_30_/_12%)] bg-[#f4ead8]"
          : "border-[rgb(16_20_15_/_9%)] bg-[#fffaf1]"
      }`}
    >
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className={`${displayFont} m-0 text-[1.14rem] font-[520]`}>
          {title}
        </h2>
        <span className="rounded-full bg-[rgb(0_123_95_/_8%)] px-3 py-1 text-xs font-bold text-[var(--green-dark)]">
          {meta}
        </span>
      </div>

      {items.length > 0 ? (
        <div tabIndex={0} role="region" aria-label={title} className="grid max-h-[640px] gap-4 overflow-y-auto p-1 focus-visible:outline-2">
          {items.map(
            ({
              action,
              detail,
              id,
              meta: itemMeta,
              title: itemTitle,
              countAction,
              countId,
              transferId,
            }) => (
              <div className="grid grid-cols-[12px_1fr] gap-3" key={id}>
                <span className="mt-2 size-2.5 rounded-full bg-[var(--green)]" />
                <div>
                  <div className="flex items-start justify-between gap-3 max-[620px]:flex-col">
                    <strong className="text-sm">{itemTitle}</strong>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-black text-[var(--green)]">
                        {itemMeta}
                      </span>
                      {action && transferId && onTransferAction ? (
                        <button
                          className="min-h-8 cursor-pointer rounded-md border border-[rgb(16_20_15_/_10%)] bg-[#fffdf7] px-3 text-xs font-bold text-[var(--green-dark)] disabled:cursor-not-allowed disabled:opacity-55"
                          disabled={running}
                          onClick={() => onTransferAction(transferId, action)}
                          type="button"
                        >
                          {action === "dispatch" ? "Dispatch" : "Receive"}
                        </button>
                      ) : null}
                      {countAction && countId && onCountAction ? (
                        <button
                          className="min-h-8 cursor-pointer rounded-md border border-[rgb(16_20_15_/_10%)] bg-[#fffdf7] px-3 text-xs font-bold text-[var(--green-dark)] disabled:cursor-not-allowed disabled:opacity-55"
                          disabled={running}
                          onClick={() => onCountAction(countId, countAction)}
                          type="button"
                        >
                          {countAction === "submit" ? "Submit" : "Post"}
                        </button>
                      ) : null}
                    </div>
                  </div>
                  <p className="mt-1 mb-0 text-sm leading-[1.45] text-[var(--muted)]">
                    {detail}
                  </p>
                </div>
              </div>
            ),
          )}
        </div>
      ) : (
        <EmptyState message={empty} />
      )}
    </article>
  );
}

function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <span>
      <span className="block text-[0.68rem] font-black uppercase tracking-[0.08em] text-[var(--muted)]">
        {label}
      </span>
      <strong className="mt-1 block text-sm">{value}</strong>
    </span>
  );
}

function Notice({ message }: { message: string }) {
  return <AppNotice message={message} />;
}

function EmptyState({ message }: { message: string }) {
  return <AppEmptyState message={message} />;
}

function FormField({
  label,
  onChange,
  type = "text",
  value,
}: {
  label: string;
  onChange: (value: string) => void;
  type?: "number" | "text";
  value: string;
}) {
  return (
    <label className="grid gap-1 text-sm">
      <span className="font-semibold text-[var(--muted)]">{label}</span>
      <input
        className="min-h-10 rounded-[10px] border border-[rgb(16_20_15_/_10%)] bg-[#fffaf0] px-3 font-semibold text-[var(--ink)] outline-none transition focus:border-[rgb(0_123_95_/_42%)]"
        onChange={(event) => onChange(event.target.value)}
        step={type === "number" ? "0.01" : undefined}
        type={type}
        value={value}
      />
    </label>
  );
}

function FormSelect({
  label,
  onChange,
  options,
  value,
}: {
  label: string;
  onChange: (value: string) => void;
  options: Array<{ label: string; value: string }>;
  value: string;
}) {
  return (
    <label className="grid gap-1 text-sm">
      <span className="font-semibold text-[var(--muted)]">{label}</span>
      <select
        className="min-h-10 rounded-[10px] border border-[rgb(16_20_15_/_10%)] bg-[#fffaf0] px-3 font-semibold text-[var(--ink)] outline-none transition focus:border-[rgb(0_123_95_/_42%)]"
        onChange={(event) => onChange(event.target.value)}
        value={value}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

function StatusPill({
  state,
  text,
}: {
  state: "good" | "neutral" | "warning";
  text?: string;
}) {
  const classes = {
    good: "bg-[rgb(0_123_95_/_9%)] text-[var(--green)]",
    neutral: "bg-[rgb(216_255_82_/_26%)] text-[var(--green-dark)]",
    warning: "bg-[rgb(185_108_0_/_12%)] text-[var(--amber)]",
  }[state];

  return (
    <span className={`rounded-full px-3 py-1 text-xs font-black ${classes}`}>
      {text ?? labelForState(state)}
    </span>
  );
}

function buildInventoryView(
  data: InventoryData | null,
  searchQuery: string,
  filter: StockFilter,
) {
  const permissions = data?.context.permissions ?? [];
  const canManageInventory = hasPermission(permissions, "inventory.manage");
  const availability = data?.availability ?? [];
  const reservations = data?.reservations ?? [];
  const transfers = data?.transfers ?? [];
  const counts = data?.counts ?? [];
  const activeReservations = reservations.filter((reservation) =>
    ["ACTIVE", "PARTIALLY_RELEASED"].includes(reservation.status),
  );
  const openTransfers = transfers.filter((transfer) =>
    ["REQUESTED", "DISPATCHED", "PARTIALLY_RECEIVED"].includes(transfer.status),
  );
  const activeCounts = counts.filter((count) =>
    ["DRAFT", "COUNTING", "SUBMITTED"].includes(count.status),
  );
  const reservedUnits = activeReservations.reduce(
    (total, reservation) => total + remainingReservationQty(reservation),
    0,
  );
  const lowRows = availability.filter((row) => stockState(row) === "warning");
  const watchRows = availability.filter((row) => stockState(row) === "neutral");
  const visibleStockRows = filterStockRows(availability, searchQuery, filter);
  const stockProductCount = new Set(availability.map((row) => row.productId))
    .size;

  return {
    canManageInventory,
    countLineOptions: [
      { label: "Choose count line", value: "" },
      ...activeCounts
        .filter((count) => ["DRAFT", "COUNTING"].includes(count.status))
        .flatMap((count) =>
          count.lines.map((line) => ({
            countId: count.id,
            label: `${count.reference} - ${line.product.sku} (${count.warehouse.code})`,
            value: line.id,
          })),
        ),
    ],
    countItems: activeCounts.map((count) => ({
      countAction:
        count.status === "SUBMITTED"
          ? ("post" as const)
          : ["DRAFT", "COUNTING"].includes(count.status) &&
              count.lines.length > 0 &&
              count.lines.every((line) => line.physicalQty !== null && line.physicalQty !== undefined)
            ? ("submit" as const)
            : undefined,
      countId: count.id,
      detail: `${count.warehouse.code} - ${count.lines.length} lines`,
      id: `count-${count.id}`,
      meta: count.reference,
      title: `Count ${humanize(count.status)}`,
    })),
    countMeta:
      activeCounts.length > 0 ? `${activeCounts.length} open` : "Clear",
    lanes: [
      {
        count: formatCount(lowRows.length),
        empty: "No products are below reorder level.",
        Icon: ShieldAlert,
        items: lowRows.slice(0, 4).map((row) => ({
          detail: `${row.warehouse.name} - available ${formatQuantity(row.availableQty)}`,
          id: `low-${row.id}`,
          meta: "Low",
          title: row.product.sku,
          tone: "warning" as const,
        })),
        title: "Low stock",
      },
      {
        count: formatCount(activeReservations.length),
        empty: "No active reservations are holding stock.",
        Icon: PackageCheck,
        items: activeReservations.slice(0, 4).map((reservation) => ({
          detail: `${reservation.product.sku} at ${reservation.warehouse.code}`,
          id: `reservation-${reservation.id}`,
          meta: formatQuantity(remainingReservationQty(reservation)),
          title: humanize(reservation.status),
          tone: "neutral" as const,
        })),
        title: "Reserved",
      },
      {
        count: formatCount(openTransfers.length),
        empty: "No transfers are currently moving.",
        Icon: Truck,
        items: openTransfers.slice(0, 4).map((transfer) => ({
          detail: `${transfer.sourceWarehouse.code} to ${transfer.destinationWarehouse.code}`,
          id: `transfer-${transfer.id}`,
          meta: transfer.reference,
          title: humanize(transfer.status),
          tone: "neutral" as const,
        })),
        title: "Transfers",
      },
      {
        count: formatCount(activeCounts.length),
        empty: "No counts are waiting for completion.",
        Icon: ClipboardList,
        items: activeCounts.slice(0, 4).map((count) => ({
          detail: `${count.warehouse.code} - ${count.lines.length} counted lines`,
          id: `count-lane-${count.id}`,
          meta: count.reference,
          title: humanize(count.status),
          tone: "warning" as const,
        })),
        title: "Counts",
      },
    ] satisfies LaneView[],
    metrics: [
      {
        danger: false,
        Icon: Boxes,
        label: "Balance rows",
        note: `${stockProductCount} stocked products`,
        value: formatCount(availability.length),
      },
      {
        danger: false,
        Icon: Warehouse,
        label: "Warehouse locations",
        note: "With posted stock balances",
        value: formatCount(warehouseCount(availability)),
      },
      {
        danger: lowRows.length > 0,
        Icon: ShieldAlert,
        label: "Low-stock rows",
        note:
          lowRows.length > 0
            ? "Needs replenishment review"
            : "Above reorder levels",
        value: formatCount(lowRows.length),
      },
      {
        danger: false,
        Icon: PackageCheck,
        label: "Reserved units",
        note: `${activeReservations.length} active reservations`,
        value: formatCount(reservedUnits),
      },
    ],
    movements: buildMovements(activeReservations, openTransfers, activeCounts),
    productOptions: [
      { label: "Choose product", value: "" },
      ...(data?.products ?? [])
        .filter((product) => product.isActive)
        .map((product) => ({
          label: `${product.sku} - ${product.name}`,
          value: product.id,
        })),
    ],
    stockMeta:
      data === null
        ? "Waiting for data"
        : `${visibleStockRows.length} of ${availability.length} balances`,
    stockRows: visibleStockRows.map((row) => ({
      available: formatQuantity(row.availableQty),
      id: row.id,
      location: `${row.warehouse.name} (${row.warehouse.code})`,
      name: row.product.name,
      onHand: formatQuantity(row.onHandQty),
      reserved: formatQuantity(row.reservedQty),
      sku: row.product.sku,
      state: stockState(row),
    })),
    warehouseMeta:
      availability.length > 0
        ? `${warehouseCount(availability)} locations`
        : "No balances",
    warehouseOptions: [
      { label: "Choose warehouse", value: "" },
      ...(data?.structure.warehouses ?? [])
        .filter((warehouse) => warehouse.isActive)
        .map((warehouse) => ({
          label: `${warehouse.code} - ${warehouse.name}`,
          value: warehouse.id,
        })),
    ],
    warehouses: buildWarehouseCards(availability, lowRows, watchRows),
  };
}

function canManageInventory(data: InventoryData | null) {
  return hasPermission(data?.context.permissions ?? [], "inventory.manage");
}

function hasPermission(permissions: string[], permission: string) {
  return permissions.includes(permission);
}

function filterStockRows(
  rows: InventoryAvailabilityRow[],
  searchQuery: string,
  filter: StockFilter,
) {
  const query = searchQuery.trim().toLowerCase();

  return rows.filter((row) => {
    const matchesQuery =
      query.length === 0 ||
      row.product.sku.toLowerCase().includes(query) ||
      row.product.name.toLowerCase().includes(query) ||
      row.warehouse.name.toLowerCase().includes(query) ||
      row.warehouse.code.toLowerCase().includes(query);
    const matchesFilter =
      filter === "all" ||
      (filter === "low" && stockState(row) === "warning") ||
      (filter === "reserved" && toNumber(row.reservedQty) > 0);

    return matchesQuery && matchesFilter;
  });
}

function buildWarehouseCards(
  availability: InventoryAvailabilityRow[],
  lowRows: InventoryAvailabilityRow[],
  watchRows: InventoryAvailabilityRow[],
) {
  const grouped = new Map<
    string,
    {
      code: string;
      id: string;
      lowRows: number;
      name: string;
      onHand: number;
      reserved: number;
      watchRows: number;
    }
  >();

  availability.forEach((row) => {
    const existing = grouped.get(row.warehouseId) ?? {
      code: row.warehouse.code,
      id: row.warehouseId,
      lowRows: 0,
      name: row.warehouse.name,
      onHand: 0,
      reserved: 0,
      watchRows: 0,
    };

    existing.onHand += toNumber(row.onHandQty);
    existing.reserved += toNumber(row.reservedQty);
    existing.lowRows += lowRows.some((lowRow) => lowRow.id === row.id) ? 1 : 0;
    existing.watchRows += watchRows.some((watchRow) => watchRow.id === row.id)
      ? 1
      : 0;
    grouped.set(row.warehouseId, existing);
  });

  return Array.from(grouped.values())
    .slice(0, 5)
    .map((warehouse) => ({
      ...warehouse,
      lowRows: formatCount(warehouse.lowRows),
      onHand: formatCount(warehouse.onHand),
      reserved: formatCount(warehouse.reserved),
      state:
        warehouse.lowRows > 0
          ? ("warning" as const)
          : warehouse.watchRows > 0
            ? ("neutral" as const)
            : ("good" as const),
    }));
}

function buildMovements(
  reservations: InventoryReservation[],
  transfers: InventoryTransfer[],
  counts: InventoryStockCount[],
) {
  const reservationItems = reservations.map((reservation) => ({
    detail: `${reservation.product.sku} at ${reservation.warehouse.code}`,
    id: `reservation-${reservation.id}`,
    meta: formatQuantity(remainingReservationQty(reservation)),
    title: `Reservation ${humanize(reservation.status)}`,
  }));
  const transferItems = transfers.map((transfer) => ({
    action:
      transfer.status === "REQUESTED"
        ? ("dispatch" as const)
        : ["DISPATCHED", "PARTIALLY_RECEIVED"].includes(transfer.status)
          ? ("receive" as const)
          : undefined,
    detail: `${transfer.sourceWarehouse.code} to ${transfer.destinationWarehouse.code}`,
    id: `transfer-${transfer.id}`,
    meta: transfer.reference,
    title: `Transfer ${humanize(transfer.status)}`,
    transferId: transfer.id,
  }));
  const countItems = counts.map((count) => ({
    countAction:
      count.status === "SUBMITTED"
        ? ("post" as const)
        : ["DRAFT", "COUNTING"].includes(count.status) &&
            count.lines.length > 0 &&
            count.lines.every((line) => line.physicalQty !== null && line.physicalQty !== undefined)
          ? ("submit" as const)
          : undefined,
    countId: count.id,
    detail: `${count.warehouse.code} - ${count.lines.length} lines`,
    id: `count-${count.id}`,
    meta: count.reference,
    title: `Count ${humanize(count.status)}`,
  }));

  return [...transferItems, ...countItems, ...reservationItems];
}

function stockState(
  row: InventoryAvailabilityRow,
): "good" | "neutral" | "warning" {
  const available = toNumber(row.availableQty);
  const reorderLevel = toNumber(row.product.reorderLevel);
  const reserved = toNumber(row.reservedQty);

  if (reorderLevel > 0 && available <= reorderLevel) {
    return "warning";
  }

  if (reserved > 0 || toNumber(row.quarantinedQty) > 0) {
    return "neutral";
  }

  return "good";
}

function remainingReservationQty(reservation: InventoryReservation) {
  return Math.max(
    0,
    toNumber(reservation.quantity) -
      toNumber(reservation.releasedQty) -
      toNumber(reservation.consumedQty),
  );
}

function warehouseCount(rows: InventoryAvailabilityRow[]) {
  return new Set(rows.map((row) => row.warehouseId)).size;
}

function labelForState(state: "good" | "neutral" | "warning") {
  return {
    good: "Healthy",
    neutral: "Watch",
    warning: "Low",
  }[state];
}

function humanize(value: string) {
  return value
    .toLowerCase()
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function toNumber(value: number | string | null | undefined) {
  return Number(value ?? 0);
}

function formatQuantity(value: number | string | null | undefined) {
  return new Intl.NumberFormat("en", {
    maximumFractionDigits: 2,
  }).format(toNumber(value));
}

function formatCount(value: number | undefined) {
  return new Intl.NumberFormat("en", {
    maximumFractionDigits: 0,
  }).format(value ?? 0);
}

function suggestedTransferReference() {
  const stamp = new Date();
  const date = stamp.toISOString().slice(2, 10).replaceAll("-", "");
  const time =
    String(stamp.getHours()).padStart(2, "0") +
    String(stamp.getMinutes()).padStart(2, "0");
  return `TRF-${date}-${time}`;
}

function suggestedCountReference() {
  const stamp = new Date();
  const date = stamp.toISOString().slice(2, 10).replaceAll("-", "");
  const time =
    String(stamp.getHours()).padStart(2, "0") +
    String(stamp.getMinutes()).padStart(2, "0");
  return `CNT-${date}-${time}`;
}

function firstOpenCountLine(counts: InventoryStockCount[]) {
  return counts
    .filter((count) => ["DRAFT", "COUNTING"].includes(count.status))
    .flatMap((count) =>
      count.lines.map((line) => ({
        countId: count.id,
        label: `${count.reference} - ${line.product.sku}`,
        value: line.id,
      })),
    )[0];
}

function errorMessage(error: unknown, fallback: string) {
  if (error instanceof ApiError) {
    return error.message;
  }

  return fallback;
}
