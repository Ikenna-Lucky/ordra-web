"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ClipboardCheck,
  FileCheck2,
  PackageCheck,
  RotateCcw,
} from "lucide-react";
import { AppShell } from "@/components/app/app-shell";
import { AppEmptyState, AppNotice } from "@/components/app/app-state";
import { useConfirmationDialog } from "@/components/app/confirmation-dialog";
import { MetricSymbol } from "@/components/app/metric-symbol";
import { WorkspaceLoadingState } from "@/components/app/loading-state";
import { useWorkflowRefresh } from "@/components/app/workflow-refresh";
import {
  CreditNote,
  CurrentUserContext,
  SalesInvoice,
  SalesOrder,
  SalesReturn,
  ordraApi,
} from "@/lib/api";
import { readSession } from "@/lib/session";
import {
  errorFeedback,
  failureFeedback,
  successFeedback,
  warningFeedback,
  type Feedback,
} from "@/lib/feedback";

const displayFont =
  "font-['Segoe_UI_Variable_Display','Aptos_Display','Segoe_UI',system-ui,sans-serif]";

type ReturnsData = {
  context: CurrentUserContext;
  creditNotes: CreditNote[];
  invoices: SalesInvoice[];
  orders: SalesOrder[];
  returns: SalesReturn[];
};

type ReturnForm = {
  dispatchLineKey: string;
  quantity: string;
  reason: string;
  reference: string;
};

type ReceiveReturnForm = {
  note: string;
  restockQty: string;
  returnLineId: string;
  writeOffQty: string;
};

type CreditNoteForm = {
  creditNoteDate: string;
  invoiceId: string;
  reason: string;
  reference: string;
  returnId: string;
};

export default function ReturnsPage() {
  const { confirm, confirmationDialog } = useConfirmationDialog();
  const workflow = useWorkflowRefresh();
  const [data, setData] = useState<ReturnsData | null>(null);
  const [formState, setFormState] = useState<
    | "creating-credit-note"
    | "creating-return"
    | "idle"
    | "posting-credit-note"
    | "receiving-return"
  >("idle");
  const [loadState, setLoadState] = useState<
    "error" | "loading" | "ready" | "signed-out"
  >("loading");
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [creditNoteForm, setCreditNoteForm] = useState<CreditNoteForm>({
    creditNoteDate: new Date().toISOString().slice(0, 10),
    invoiceId: "",
    reason: "",
    reference: suggestedCreditNoteReference(),
    returnId: "",
  });
  const [receiveReturnForm, setReceiveReturnForm] = useState<ReceiveReturnForm>(
    {
      note: "",
      restockQty: "",
      returnLineId: "",
      writeOffQty: "0",
    },
  );
  const [returnForm, setReturnForm] = useState<ReturnForm>({
    dispatchLineKey: "",
    quantity: "",
    reason: "",
    reference: suggestedReturnReference(),
  });

  function applyReturnsData(nextData: ReturnsData) {
    setData(nextData);
    const viewData = buildReturnsView(nextData);
    setReturnForm((current) => ({
      ...current,
      dispatchLineKey:
        current.dispatchLineKey || viewData.dispatchLineOptions[0]?.value || "",
    }));
    setReceiveReturnForm((current) => ({
      ...current,
      returnLineId:
        current.returnLineId || viewData.receiveLineOptions[0]?.value || "",
    }));
    setCreditNoteForm((current) => ({
      ...current,
      ...(() => {
        const availableReturnIds = new Set(
          viewData.creditReturnOptions
            .map((option) => option.value)
            .filter(Boolean),
        );
        const returnId = availableReturnIds.has(current.returnId)
          ? current.returnId
          : (viewData.creditReturnOptions[1]?.value ?? "");
        const invoices = eligibleInvoiceOptions(nextData, returnId);
        const invoiceId = invoices.some(
          (option) => option.value === current.invoiceId,
        )
          ? current.invoiceId
          : (invoices[0]?.value ?? "");
        return { invoiceId, returnId };
      })(),
    }));
  }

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

    loadReturnsData(session.accessToken)
      .then((nextData) => {
        if (!isMounted) {
          return;
        }

        applyReturnsData(nextData);
        setLoadState("ready");
      })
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
    () => buildReturnsView(data, creditNoteForm.returnId),
    [creditNoteForm.returnId, data],
  );

  async function refreshReturns(accessToken: string) {
    const nextData = await loadReturnsData(accessToken);
    applyReturnsData(nextData);
    setLoadState("ready");
  }

  async function createReturn() {
    const session = readSession();

    if (!session) {
      setLoadState("signed-out");
      return;
    }

    const selectedLine = view.dispatchLinesByKey.get(
      returnForm.dispatchLineKey,
    );

    if (!canManageSalesReturns(data)) {
      setFeedback(
        errorFeedback(
          "You need sales order permission to create customer returns.",
        ),
      );
      return;
    }

    if (!selectedLine) {
      setFeedback(
        warningFeedback(
          "Choose a posted dispatch line before creating a return.",
        ),
      );
      return;
    }

    const requestedQty = Number(returnForm.quantity);
    if (
      !Number.isFinite(requestedQty) ||
      requestedQty <= 0 ||
      requestedQty > selectedLine.remainingQty
    ) {
      setFeedback(
        warningFeedback(
          `Enter a return quantity up to ${formatQty(selectedLine.remainingQty)} for this dispatch line.`,
        ),
      );
      return;
    }

    if (
      !(await confirm({
        confirmLabel: "Create return",
        description: `This starts customer return workflow ${returnForm.reference.trim().toUpperCase()}.`,
        title: "Create customer return",
      }))
    ) {
      return;
    }

    if (!workflow.begin()) return;
    setFormState("creating-return");
    setFeedback(null);

    try {
      await ordraApi.createCustomerReturn(session.accessToken, {
        dispatchId: selectedLine.dispatchId,
        lines: [
          {
            dispatchLineId: selectedLine.lineId,
            requestedQty,
          },
        ],
        reason: returnForm.reason.trim() || undefined,
        reference: returnForm.reference.trim().toUpperCase(),
      });
      await workflow.refresh(() => refreshReturns(session.accessToken));
      setReturnForm((current) => ({
        ...current,
        quantity: "",
        reason: "",
        reference: suggestedReturnReference(),
      }));
      setFeedback(successFeedback("Customer return created."));
    } catch (error) {
      setFeedback(
        failureFeedback(error, "Customer return could not be created."),
      );
    } finally {
      workflow.finish();
      setFormState("idle");
    }
  }

  async function receiveReturn() {
    const session = readSession();

    if (!session) {
      setLoadState("signed-out");
      return;
    }

    const selectedLine = view.returnLinesById.get(
      receiveReturnForm.returnLineId,
    );

    if (!canManageInventory(data)) {
      setFeedback(
        errorFeedback(
          "You need inventory permission to receive returned stock.",
        ),
      );
      return;
    }

    if (!selectedLine) {
      setFeedback(
        warningFeedback("Choose a return line before receiving stock."),
      );
      return;
    }

    const restockQty = Number(receiveReturnForm.restockQty);
    const writeOffQty = Number(receiveReturnForm.writeOffQty || 0);
    const receivedQty = restockQty + writeOffQty;

    if (
      !Number.isFinite(receivedQty) ||
      restockQty < 0 ||
      writeOffQty < 0 ||
      receivedQty <= 0 ||
      receivedQty > selectedLine.remainingQty
    ) {
      setFeedback(
        warningFeedback(
          `Restock and write-off must total no more than ${formatQty(selectedLine.remainingQty)} for this return line.`,
        ),
      );
      return;
    }

    if (
      !(await confirm({
        confirmLabel: "Receive return",
        description:
          "Restocked quantity will re-enter inventory. Write-offs will stay out of available stock.",
        title: "Receive returned goods",
      }))
    ) {
      return;
    }

    if (!workflow.begin()) return;
    setFormState("receiving-return");
    setFeedback(null);

    try {
      await ordraApi.receiveCustomerReturn(
        session.accessToken,
        selectedLine.returnId,
        {
          lines: [
            {
              receivedQty,
              restockQty,
              returnLineId: selectedLine.lineId,
              writeOffQty,
            },
          ],
          note: receiveReturnForm.note.trim() || undefined,
        },
      );
      await workflow.refresh(() => refreshReturns(session.accessToken));
      setReceiveReturnForm((current) => ({
        ...current,
        note: "",
        restockQty: "",
        writeOffQty: "0",
      }));
      setFeedback(successFeedback("Return received."));
    } catch (error) {
      setFeedback(failureFeedback(error, "Return could not be received."));
    } finally {
      workflow.finish();
      setFormState("idle");
    }
  }

  async function createCreditNote() {
    const session = readSession();

    if (!session) {
      setLoadState("signed-out");
      return;
    }

    if (!canManageFinance(data)) {
      setFeedback(
        errorFeedback(
          "You need finance ledger permission to generate credit notes.",
        ),
      );
      return;
    }

    const eligibleInvoiceIds = new Set(
      eligibleInvoiceOptions(data, creditNoteForm.returnId).map(
        (option) => option.value,
      ),
    );
    if (
      !creditNoteForm.returnId ||
      !eligibleInvoiceIds.has(creditNoteForm.invoiceId)
    ) {
      setFeedback(
        warningFeedback(
          "Choose an inspected return and its linked invoice before generating credit.",
        ),
      );
      return;
    }

    if (
      !(await confirm({
        confirmLabel: "Generate credit note",
        description: `Finance will own posting for ${creditNoteForm.reference.trim().toUpperCase()} after this.`,
        title: "Generate credit note",
      }))
    ) {
      return;
    }

    if (!workflow.begin()) return;
    setFormState("creating-credit-note");
    setFeedback(null);

    try {
      await ordraApi.generateCreditNoteFromReturn(
        session.accessToken,
        creditNoteForm.returnId,
        {
          creditNoteDate: creditNoteForm.creditNoteDate || undefined,
          invoiceId: creditNoteForm.invoiceId,
          reason: creditNoteForm.reason.trim() || undefined,
          reference: creditNoteForm.reference.trim().toUpperCase(),
        },
      );
      await workflow.refresh(() => refreshReturns(session.accessToken));
      setCreditNoteForm((current) => ({
        ...current,
        reason: "",
        reference: suggestedCreditNoteReference(),
      }));
      setFeedback(successFeedback("Credit note generated."));
    } catch (error) {
      setFeedback(
        failureFeedback(error, "Credit note could not be generated."),
      );
    } finally {
      workflow.finish();
      setFormState("idle");
    }
  }

  async function postCreditNote(creditNoteId: string) {
    const session = readSession();

    if (!session) {
      setLoadState("signed-out");
      return;
    }

    if (!canManageFinance(data)) {
      setFeedback(
        errorFeedback(
          "You need finance ledger permission to post credit notes.",
        ),
      );
      return;
    }

    if (
      !data?.creditNotes.some(
        (note) => note.id === creditNoteId && note.status === "DRAFT",
      )
    ) {
      setFeedback(
        warningFeedback(
          "Only draft credit notes can be posted. Refresh the return records before continuing.",
        ),
      );
      return;
    }

    if (
      !(await confirm({
        confirmLabel: "Post credit note",
        description:
          "The credit will affect customer balance and ledger reporting.",
        title: "Post credit note",
      }))
    ) {
      return;
    }

    if (!workflow.begin()) return;
    setFormState("posting-credit-note");
    setFeedback(null);

    try {
      await ordraApi.postCreditNote(session.accessToken, creditNoteId);
      await workflow.refresh(() => refreshReturns(session.accessToken));
      setFeedback(successFeedback("Credit note posted."));
    } catch (error) {
      setFeedback(failureFeedback(error, "Credit note could not be posted."));
    } finally {
      workflow.finish();
      setFormState("idle");
    }
  }

  if (loadState === "loading") {
    return (
      <AppShell active="returns">
        {confirmationDialog}
        <WorkspaceLoadingState label="Loading returns control" />
      </AppShell>
    );
  }

  return (
    <AppShell active="returns">
      {confirmationDialog}
      {loadState === "error" ? (
        <Notice message="We couldn’t load your returns. Please refresh the page to try again." />
      ) : null}

      {feedback ? <AppNotice {...feedback} /> : null}
      {workflow.notice}

      <section className="grid gap-4 rounded-[14px] border border-[rgb(16_20_15_/_9%)] bg-[#fffaf1] p-5 shadow-[0_12px_35px_rgb(37_32_20_/_5%)]">
        <div>
          <p className="m-0 text-[0.75rem] font-black uppercase tracking-[0.12em] text-[var(--muted)]">
            Sales
          </p>
          <h1
            className={`${displayFont} mt-3 mb-0 max-w-[860px] text-[2.65rem] font-[390] leading-[1.06] tracking-0 max-[760px]:text-[2.1rem]`}
          >
            Returns and credits
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[var(--muted)]">
            Review returned goods, record inspections and manage customer
            credits.
          </p>
        </div>

        <div className="grid grid-cols-4 gap-3 max-[1080px]:grid-cols-2 max-[620px]:grid-cols-1">
          {view.metrics.map(({ danger, Icon, label, note, value }) => (
            <article
              className={`min-h-[112px] rounded-[12px] border px-4 py-3 ${
                danger
                  ? "border-[rgb(185_108_0_/_16%)] bg-[#f4ead8]"
                  : "border-[rgb(16_20_15_/_8%)] bg-[#fffdf7]"
              }`}
              key={label}
            >
              <div className="flex items-start justify-between gap-3">
                <p className="m-0 text-sm font-semibold text-[var(--muted)]">
                  {label}
                </p>
                <MetricSymbol danger={danger} Icon={Icon} />
              </div>
              <strong className="mt-2 block min-w-0 max-w-full break-all text-[1.85rem] leading-tight tabular-nums">
                {data ? value : "—"}
              </strong>
              <p
                className={`mt-2 mb-0 text-sm font-semibold ${
                  !data
                    ? "text-[var(--muted)]"
                    : danger
                      ? "text-[var(--amber)]"
                      : "text-[#15934a]"
                }`}
              >
                {data ? note : "Available when your workspace is connected"}
              </p>
            </article>
          ))}
        </div>
      </section>

      <section className="grid grid-cols-[minmax(0,0.52fr)_minmax(0,0.48fr)] gap-4 max-[1120px]:grid-cols-1">
        <article className="rounded-[14px] border border-[rgb(16_20_15_/_9%)] bg-[#fffaf1] p-5 shadow-[0_12px_35px_rgb(37_32_20_/_5%)]">
          <h2 className={`${displayFont} m-0 mb-1 text-[1.14rem] font-[520]`}>
            Customer returns
          </h2>
          <p className="mt-0 mb-4 text-sm text-[var(--muted)]">
            Create a return request from a posted dispatch, then receive the
            returned quantity.
          </p>

          <div className="grid gap-4">
            <div className="grid gap-3 rounded-[12px] border border-[rgb(16_20_15_/_8%)] bg-[#fffdf7] p-4">
              <strong className="block">Create return request</strong>
              <div className="grid grid-cols-[minmax(0,1fr)_0.55fr] gap-3 max-[760px]:grid-cols-1">
                <FormSelect
                  label="Dispatched product"
                  onChange={(value) =>
                    setReturnForm((current) => ({
                      ...current,
                      dispatchLineKey: value,
                    }))
                  }
                  options={view.dispatchLineOptions}
                  value={returnForm.dispatchLineKey}
                />
                <FormField
                  label="Quantity"
                  onChange={(value) =>
                    setReturnForm((current) => ({
                      ...current,
                      quantity: value,
                    }))
                  }
                  type="number"
                  value={returnForm.quantity}
                />
                <FormField
                  label="Reference"
                  onChange={(value) =>
                    setReturnForm((current) => ({
                      ...current,
                      reference: value,
                    }))
                  }
                  value={returnForm.reference}
                />
                <FormField
                  label="Reason"
                  onChange={(value) =>
                    setReturnForm((current) => ({ ...current, reason: value }))
                  }
                  value={returnForm.reason}
                />
              </div>
              <button
                className="min-h-10 cursor-pointer rounded-md bg-[var(--green-dark)] px-4 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
                disabled={
                  workflow.blocked ||
                  formState !== "idle" ||
                  !view.canManageSalesReturns ||
                  !returnForm.dispatchLineKey ||
                  !returnForm.reference.trim() ||
                  Number(returnForm.quantity) <= 0
                }
                onClick={createReturn}
                type="button"
              >
                {formState === "creating-return" ? "Creating" : "Create return"}
              </button>
            </div>

            <div className="grid gap-3 rounded-[12px] border border-[rgb(16_20_15_/_8%)] bg-[#fffdf7] p-4">
              <strong className="block">Receive return</strong>
              <p className="m-0 text-sm text-[var(--muted)]">
                Restock items that can be sold again. Write off items that
                cannot be sold, such as damaged goods.
              </p>
              <div className="grid grid-cols-[minmax(0,1fr)_0.5fr_0.5fr] gap-3 max-[860px]:grid-cols-1">
                <FormSelect
                  label="Returned product"
                  onChange={(value) =>
                    setReceiveReturnForm((current) => ({
                      ...current,
                      returnLineId: value,
                    }))
                  }
                  options={view.receiveLineOptions}
                  value={receiveReturnForm.returnLineId}
                />
                <FormField
                  label="Quantity to restock"
                  onChange={(value) =>
                    setReceiveReturnForm((current) => ({
                      ...current,
                      restockQty: value,
                    }))
                  }
                  type="number"
                  value={receiveReturnForm.restockQty}
                />
                <FormField
                  label="Quantity to write off"
                  onChange={(value) =>
                    setReceiveReturnForm((current) => ({
                      ...current,
                      writeOffQty: value,
                    }))
                  }
                  type="number"
                  value={receiveReturnForm.writeOffQty}
                />
                <div className="col-span-3 max-[860px]:col-span-1">
                  <FormField
                    label="Note"
                    onChange={(value) =>
                      setReceiveReturnForm((current) => ({
                        ...current,
                        note: value,
                      }))
                    }
                    value={receiveReturnForm.note}
                  />
                </div>
              </div>
              <button
                className="min-h-10 cursor-pointer rounded-md bg-[var(--green-dark)] px-4 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
                disabled={
                  workflow.blocked ||
                  formState !== "idle" ||
                  !view.canManageInventory ||
                  !receiveReturnForm.returnLineId ||
                  Number(receiveReturnForm.restockQty) +
                    Number(receiveReturnForm.writeOffQty || 0) <=
                    0
                }
                onClick={receiveReturn}
                type="button"
              >
                {formState === "receiving-return"
                  ? "Receiving"
                  : "Receive return"}
              </button>
            </div>
          </div>
        </article>

        <article className="rounded-[14px] border border-[rgb(16_20_15_/_9%)] bg-[#fffaf1] p-5 shadow-[0_12px_35px_rgb(37_32_20_/_5%)]">
          <h2 className={`${displayFont} m-0 mb-1 text-[1.14rem] font-[520]`}>
            Customer credit notes
          </h2>
          <p className="mt-0 mb-4 text-sm text-[var(--muted)]">
            Generate and post customer credit notes after returned goods are
            received.
          </p>

          <div className="mb-4 grid gap-3 rounded-[12px] border border-[rgb(16_20_15_/_8%)] bg-[#fffdf7] p-4">
            <div className="grid grid-cols-2 gap-3 max-[760px]:grid-cols-1">
              <FormSelect
                label="Return"
                onChange={(value) => {
                  const invoiceId =
                    eligibleInvoiceOptions(data, value)[0]?.value ?? "";
                  setCreditNoteForm((current) => ({
                    ...current,
                    invoiceId,
                    returnId: value,
                  }));
                }}
                options={view.creditReturnOptions}
                value={creditNoteForm.returnId}
              />
              <FormSelect
                label="Invoice"
                onChange={(value) =>
                  setCreditNoteForm((current) => ({
                    ...current,
                    invoiceId: value,
                  }))
                }
                options={view.invoiceOptions}
                value={creditNoteForm.invoiceId}
              />
              <FormField
                label="Reference"
                onChange={(value) =>
                  setCreditNoteForm((current) => ({
                    ...current,
                    reference: value,
                  }))
                }
                value={creditNoteForm.reference}
              />
              <FormField
                label="Date"
                onChange={(value) =>
                  setCreditNoteForm((current) => ({
                    ...current,
                    creditNoteDate: value,
                  }))
                }
                type="date"
                value={creditNoteForm.creditNoteDate}
              />
              <div className="col-span-2 max-[760px]:col-span-1">
                <FormField
                  label="Reason"
                  onChange={(value) =>
                    setCreditNoteForm((current) => ({
                      ...current,
                      reason: value,
                    }))
                  }
                  value={creditNoteForm.reason}
                />
              </div>
            </div>
            <button
              className="min-h-10 cursor-pointer rounded-md bg-[var(--green-dark)] px-4 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
              disabled={
                workflow.blocked ||
                formState !== "idle" ||
                !view.canManageFinance ||
                !creditNoteForm.returnId ||
                !creditNoteForm.invoiceId ||
                !creditNoteForm.reference.trim()
              }
              onClick={createCreditNote}
              type="button"
            >
              {formState === "creating-credit-note"
                ? "Generating"
                : "Generate credit note"}
            </button>
          </div>

          {view.creditNoteRows.length > 0 ? (
            <div
              tabIndex={0}
              role="region"
              aria-label="Credit notes"
              className="grid max-h-[640px] gap-2 overflow-y-auto p-1 focus-visible:outline-2"
            >
              {view.creditNoteRows.map((note) => (
                <div
                  className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-[12px] border border-[rgb(16_20_15_/_8%)] bg-[#fffdf7] px-4 py-3 text-sm max-[620px]:grid-cols-1"
                  key={note.id}
                >
                  <div>
                    <strong className="block">{note.reference}</strong>
                    <span className="text-[var(--muted)]">{note.meta}</span>
                  </div>
                  <div className="flex items-center justify-end gap-2 max-[620px]:justify-start">
                    <strong>{note.amount}</strong>
                    {note.canPost ? (
                      <button
                        className="min-h-8 cursor-pointer rounded-md border border-[rgb(16_20_15_/_10%)] bg-[#fffaf0] px-3 text-xs font-bold text-[var(--green-dark)] disabled:cursor-not-allowed disabled:opacity-60"
                        disabled={
                          workflow.blocked ||
                          formState !== "idle" ||
                          !view.canManageFinance
                        }
                        onClick={() => postCreditNote(note.id)}
                        type="button"
                      >
                        Post
                      </button>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <AppEmptyState
              title={data ? "No records yet" : "Not available yet"}
              message={
                data
                  ? "No credit notes yet. Review a customer return to prepare a credit note."
                  : "Your records will appear here when your workspace is connected."
              }
            />
          )}
        </article>
      </section>
    </AppShell>
  );
}

function buildReturnsView(
  data: ReturnsData | null,
  selectedCreditReturnId = "",
) {
  const permissions = data?.context.permissions ?? [];
  const canManageFinance = hasPermission(permissions, "finance.ledger.manage");
  const canManageInventory = hasPermission(permissions, "inventory.manage");
  const canManageSalesReturns = hasPermission(
    permissions,
    "sales.orders.manage",
  );
  const requestedByDispatchLineId = new Map<string, number>();
  for (const item of data?.returns ?? []) {
    if (item.status === "CANCELLED") continue;
    for (const line of item.lines) {
      requestedByDispatchLineId.set(
        line.sourceLineId,
        (requestedByDispatchLineId.get(line.sourceLineId) ?? 0) +
          Number(line.requestedQty),
      );
    }
  }
  const dispatchLineOptions = (data?.orders ?? []).flatMap((order) =>
    (order.dispatches ?? [])
      .filter((dispatch) => dispatch.status === "POSTED")
      .flatMap((dispatch) =>
        dispatch.lines
          .map((line) => ({
            dispatchId: dispatch.id,
            line,
            remainingQty:
              Number(line.quantity) -
              (requestedByDispatchLineId.get(line.id) ?? 0),
          }))
          .filter((item) => item.remainingQty > 0)
          .map(({ dispatchId, line, remainingQty }) => ({
            dispatchId,
            label: `${dispatch.reference} - ${line.product.sku} (${formatQty(remainingQty)} returnable)`,
            lineId: line.id,
            remainingQty,
            value: `${dispatch.id}:${line.id}`,
          })),
      ),
  );
  const dispatchLinesByKey = new Map(
    dispatchLineOptions.map((line) => [line.value, line]),
  );
  const receiveLineOptions = (data?.returns ?? [])
    .filter((item) =>
      ["APPROVED", "RECEIVED", "REQUESTED"].includes(item.status),
    )
    .flatMap((item) =>
      item.lines
        .filter((line) => Number(line.receivedQty) < Number(line.requestedQty))
        .map((line) => ({
          label: `${item.reference} - ${line.product.sku} (${formatQty(Number(line.requestedQty) - Number(line.receivedQty))} remaining)`,
          lineId: line.id,
          remainingQty: Number(line.requestedQty) - Number(line.receivedQty),
          returnId: item.id,
          value: line.id,
        })),
    );
  const returnLinesById = new Map(
    receiveLineOptions.map((line) => [line.value, line]),
  );
  const creditReturnOptions = (data?.returns ?? [])
    .filter((item) => item.status === "INSPECTED" && !item.creditNote)
    .map((item) => ({
      label: `${item.reference} - ${item.partner.name}`,
      value: item.id,
    }));
  const invoiceOptions = eligibleInvoiceOptions(data, selectedCreditReturnId);

  return {
    canManageFinance,
    canManageInventory,
    canManageSalesReturns,
    creditNoteRows: (data?.creditNotes ?? []).map((note) => ({
      amount: formatMoney(note.grandTotalMinor, note.currencyCode),
      canPost: note.status === "DRAFT",
      id: note.id,
      meta: `${note.customer.name} - ${humanize(note.status)}`,
      reference: note.reference,
    })),
    creditReturnOptions: [
      { label: "Choose return", value: "" },
      ...creditReturnOptions,
    ],
    dispatchLineOptions: [
      { label: "Choose dispatch line", value: "" },
      ...dispatchLineOptions,
    ],
    dispatchLinesByKey,
    invoiceOptions: [{ label: "Choose invoice", value: "" }, ...invoiceOptions],
    metrics: [
      {
        Icon: RotateCcw,
        danger: false,
        label: "Return requests",
        note: `${receiveLineOptions.length} lines open`,
        value: String(data?.returns.length ?? 0),
      },
      {
        Icon: PackageCheck,
        danger: receiveLineOptions.length > 0,
        label: "Awaiting receipt",
        note: "Needs warehouse action",
        value: String(receiveLineOptions.length),
      },
      {
        Icon: FileCheck2,
        danger: creditReturnOptions.length > 0,
        label: "Awaiting credit",
        note: "Ready for credit note",
        value: String(creditReturnOptions.length),
      },
      {
        Icon: ClipboardCheck,
        danger: false,
        label: "Credit notes",
        note: `${data?.creditNotes.filter((note) => note.status === "DRAFT").length ?? 0} draft`,
        value: String(data?.creditNotes.length ?? 0),
      },
    ],
    receiveLineOptions: [
      { label: "Choose return line", value: "" },
      ...receiveLineOptions,
    ],
    returnLinesById,
  };
}

function eligibleInvoiceOptions(data: ReturnsData | null, returnId: string) {
  const selectedReturn = data?.returns.find((item) => item.id === returnId);
  if (!selectedReturn || selectedReturn.status !== "INSPECTED") return [];

  return (data?.invoices ?? [])
    .filter(
      (invoice) =>
        invoice.dispatch.id === selectedReturn.sourceId &&
        !["CANCELLED", "REVERSED"].includes(invoice.status),
    )
    .map((invoice) => ({
      label: `${invoice.reference} - ${invoice.customer.name}`,
      value: invoice.id,
    }));
}

async function loadReturnsData(accessToken: string): Promise<ReturnsData> {
  const [context, orders, invoices, returns, creditNotes] = await Promise.all([
    ordraApi.me(accessToken),
    ordraApi.salesOrders(accessToken),
    ordraApi.salesInvoices(accessToken),
    ordraApi.salesReturns(accessToken),
    ordraApi.salesCreditNotes(accessToken),
  ]);

  return { context, creditNotes, invoices, orders, returns };
}

function canManageFinance(data: ReturnsData | null) {
  return hasPermission(
    data?.context.permissions ?? [],
    "finance.ledger.manage",
  );
}

function canManageInventory(data: ReturnsData | null) {
  return hasPermission(data?.context.permissions ?? [], "inventory.manage");
}

function canManageSalesReturns(data: ReturnsData | null) {
  return hasPermission(data?.context.permissions ?? [], "sales.orders.manage");
}

function hasPermission(permissions: string[], permission: string) {
  return permissions.includes(permission);
}

function FormField({
  label,
  onChange,
  type = "text",
  value,
}: {
  label: string;
  onChange: (value: string) => void;
  type?: "date" | "number" | "text";
  value: string;
}) {
  return (
    <label className="grid min-w-0 gap-1 text-sm">
      <span className="font-semibold text-[var(--muted)]">{label}</span>
      <input
        className="min-h-10 w-full min-w-0 rounded-[10px] border border-[rgb(16_20_15_/_10%)] bg-[#fffaf0] px-3 font-semibold text-[var(--ink)] outline-none transition focus:border-[rgb(0_123_95_/_42%)]"
        min={type === "number" ? 0 : undefined}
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
    <label className="grid min-w-0 gap-1 text-sm">
      <span className="font-semibold text-[var(--muted)]">{label}</span>
      <select
        className="min-h-10 w-full min-w-0 truncate rounded-[10px] border border-[rgb(16_20_15_/_10%)] bg-[#fffaf0] px-3 font-semibold text-[var(--ink)] outline-none transition focus:border-[rgb(0_123_95_/_42%)]"
        onChange={(event) => onChange(event.target.value)}
        value={value}
      >
        {options.map((option) => (
          <option key={option.value || option.label} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

function Notice({ message }: { message: string }) {
  return <AppNotice message={message} tone="error" />;
}

function formatMoney(amountMinor: number, currency: string) {
  return new Intl.NumberFormat("en", {
    currency,
    maximumFractionDigits: 0,
    style: "currency",
  }).format(amountMinor / 100);
}

function formatQty(value: string | number) {
  return new Intl.NumberFormat("en", {
    maximumFractionDigits: 2,
  }).format(Number(value));
}

function humanize(value: string) {
  return value
    .toLowerCase()
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function suggestedReturnReference() {
  const stamp = new Date();
  const date = stamp.toISOString().slice(2, 10).replaceAll("-", "");
  const time =
    String(stamp.getHours()).padStart(2, "0") +
    String(stamp.getMinutes()).padStart(2, "0");
  return `RET-${date}-${time}`;
}

function suggestedCreditNoteReference() {
  const stamp = new Date();
  const date = stamp.toISOString().slice(2, 10).replaceAll("-", "");
  const time =
    String(stamp.getHours()).padStart(2, "0") +
    String(stamp.getMinutes()).padStart(2, "0");
  return `CN-${date}-${time}`;
}
