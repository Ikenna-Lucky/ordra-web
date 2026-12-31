"use client";

import { useEffect, useMemo, useState } from "react";
import s from "./settings.module.css";
import {
  CheckCircle2,
  CreditCard,
  FileText,
  Globe2,
  HardDriveDownload,
  KeyRound,
  Landmark,
  ListChecks,
  MapPinned,
  Plus,
  ReceiptText,
  Save,
  ScrollText,
  SlidersHorizontal,
  UsersRound,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { Dispatch, FormEvent, ReactNode, SetStateAction } from "react";
import { useWorkflowRefresh } from "@/components/app/workflow-refresh";
import { AppShell } from "@/components/app/app-shell";
import { AppEmptyState, AppNotice } from "@/components/app/app-state";
import { useConfirmationDialog } from "@/components/app/confirmation-dialog";
import { WorkspaceLoadingState } from "@/components/app/loading-state";
import {
  ApiError,
  AccessPermission,
  AccessRole,
  CreditNote,
  CurrentUserContext,
  DocumentRender,
  DocumentSequence,
  DocumentTemplate,
  EmailDispatch,
  ExportJob,
  FileDownloadUrl,
  MasterDataBankAccount,
  MasterDataChartAccount,
  MasterDataTaxCode,
  IdentityMember,
  NotificationItem,
  NotificationPreference,
  PaginatedAuditEvents,
  PaginatedResponse,
  PlatformSubscriptionInvoice,
  PostingAccountReadiness,
  PurchaseOrder,
  RetentionPolicy,
  SalesInvoice,
  SalesOrder,
  SupportAccessGrant,
  TenantSubscription,
  TenantHealthSummary,
  TenantMarketSettings,
  TenantMarketProfile,
  TenantStructure,
  ordraApi,
} from "@/lib/api";
import { readSession } from "@/lib/session";
import { formatRate } from "@/lib/tax";
import {
  errorFeedback,
  failureFeedback,
  successFeedback,
  warningFeedback,
  type Feedback,
} from "@/lib/feedback";

const displayFont =
  "font-['Segoe_UI_Variable_Display','Aptos_Display','Segoe_UI',system-ui,sans-serif]";

type SettingsData = {
  context: CurrentUserContext;
  sectionErrors: Partial<Record<SettingsPanel, string>>;
  creditNotes: CreditNote[];
  documentRenders: DocumentRender[];
  documentSequences: DocumentSequence[];
  documentTemplates: DocumentTemplate[];
  emailDispatches: EmailDispatch[];
  exportJobs: ExportJob[];
  exportJobsPage: Pick<
    PaginatedResponse<ExportJob>,
    "page" | "pageSize" | "total" | "totalPages"
  >;
  health: TenantHealthSummary | null;
  bankAccounts: MasterDataBankAccount[];
  chartAccounts: MasterDataChartAccount[];
  postingAccountReadiness: PostingAccountReadiness[];
  currentSubscription: TenantSubscription | null;
  members: IdentityMember[];
  notifications: NotificationItem[];
  notificationPreferences: NotificationPreference[];
  unreadNotificationCount: number;
  market: TenantMarketSettings | null;
  marketProfiles: TenantMarketProfile[];
  permissions: AccessPermission[];
  roles: AccessRole[];
  structure: TenantStructure | null;
  supportAccessGrants: SupportAccessGrant[];
  retentionPolicies: RetentionPolicy[];
  taxCodes: MasterDataTaxCode[];
  platformInvoices: PlatformSubscriptionInvoice[];
  purchaseOrders: PurchaseOrder[];
  salesInvoices: SalesInvoice[];
  salesOrders: SalesOrder[];
};

type MarketForm = {
  baseCurrency: string;
  countryCode: string;
  enabledPaymentProviders: string[];
  locale: string;
  marketCode: string;
  taxLabel: string;
  timezone: string;
};

type NumberingForm = { prefix: string; padding: string; nextValue: string };

type StructureForm = {
  branchCode: string;
  branchName: string;
  warehouseBranchId: string;
  warehouseCode: string;
  warehouseName: string;
};

type EditingStructure =
  | { id: string; kind: "Branch" }
  | { id: string; kind: "Warehouse" }
  | null;

type InviteForm = {
  branchId: string;
  displayName: string;
  email: string;
  roleId: string;
  warehouseId: string;
};

type RoleAssignmentForm = {
  membershipId: string;
  roleId: string;
};

type RoleForm = {
  description: string;
  name: string;
  permissionKey: string;
};

type PermissionGrantForm = {
  permissionKey: string;
  roleId: string;
};

type FinanceSetupForm = {
  accountCode: string;
  accountName: string;
  accountType: string;
  bankAccountNumberMasked: string;
  bankCurrencyCode: string;
  bankLedgerAccountId: string;
  bankName: string;
  bankProviderName: string;
  taxCode: string;
  taxEffectiveFrom: string;
  taxName: string;
  taxRatePercent: string;
  taxType: string;
};

type DocumentTemplateForm = {
  contentTitle: string;
  documentType: string;
  isDefault: boolean;
  name: string;
  version: string;
};

type DocumentRenderForm = {
  entityId: string;
  entityType: string;
};

type TenantExportForm = {
  reason: string;
};

type SupportAccessForm = {
  expiresAt: string;
  reason: string;
  supportOperatorEmail: string;
};

type RetentionForm = {
  isEnabled: boolean;
  legalHold: boolean;
  notes: string;
  retainForDays: string;
  subject: string;
};

type EmailDispatchForm = {
  bodyText: string;
  entityId: string;
  entityType: string;
  recipientEmail: string;
  subject: string;
};

type NotificationPreferenceForm = {
  emailEnabled: boolean;
  inAppEnabled: boolean;
  notificationType: string;
};

type SettingsPanel =
  | "workspace"
  | "market"
  | "numbering"
  | "structure"
  | "finance"
  | "documents"
  | "operations"
  | "communications"
  | "billing"
  | "access"
  | "audit"
  | "health";

const emptyStructureForm: StructureForm = {
  branchCode: "",
  branchName: "",
  warehouseBranchId: "",
  warehouseCode: "",
  warehouseName: "",
};

const emptyInviteForm: InviteForm = {
  branchId: "",
  displayName: "",
  email: "",
  roleId: "",
  warehouseId: "",
};

const emptyFinanceSetupForm: FinanceSetupForm = {
  accountCode: "",
  accountName: "",
  accountType: "ASSET",
  bankAccountNumberMasked: "",
  bankCurrencyCode: "",
  bankLedgerAccountId: "",
  bankName: "",
  bankProviderName: "",
  taxCode: "",
  taxEffectiveFrom: new Date().toISOString().slice(0, 10),
  taxName: "",
  taxRatePercent: "",
  taxType: "SALES_TAX",
};

const emptyDocumentTemplateForm: DocumentTemplateForm = {
  contentTitle: "",
  documentType: "INVOICE",
  isDefault: false,
  name: "",
  version: "1",
};

const emptyDocumentRenderForm: DocumentRenderForm = {
  entityId: "",
  entityType: "INVOICE",
};

const emptyTenantExportForm: TenantExportForm = {
  reason: "",
};

const emptySupportAccessForm: SupportAccessForm = {
  expiresAt: "",
  reason: "",
  supportOperatorEmail: "",
};

const emptyRetentionForm: RetentionForm = {
  isEnabled: true,
  legalHold: false,
  notes: "",
  retainForDays: "365",
  subject: "AUDIT_EVENTS",
};

const emptyEmailDispatchForm: EmailDispatchForm = {
  bodyText: "",
  entityId: "",
  entityType: "",
  recipientEmail: "",
  subject: "",
};

const emptyNotificationPreferenceForm: NotificationPreferenceForm = {
  emailEnabled: false,
  inAppEnabled: true,
  notificationType: "APPROVAL_NEEDED",
};

const settingsPanels: Array<{
  detail: string;
  Icon: LucideIcon;
  key: SettingsPanel;
  label: string;
}> = [
  {
    detail: "Identity, tenant status, and setup signal",
    Icon: SlidersHorizontal,
    key: "workspace",
    label: "Workspace",
  },
  {
    detail: "Country, currency, tax, payment route",
    Icon: Globe2,
    key: "market",
    label: "Country & currency",
  },
  {
    detail: "Sales, purchasing, and invoice references",
    Icon: ListChecks,
    key: "numbering",
    label: "Numbering",
  },
  {
    detail: "Branches, warehouses, operating reach",
    Icon: MapPinned,
    key: "structure",
    label: "Locations",
  },
  {
    detail: "Accounts, tax codes, bank records",
    Icon: Landmark,
    key: "finance",
    label: "Finance setup",
  },
  {
    detail: "Templates, render jobs, document output",
    Icon: FileText,
    key: "documents",
    label: "Documents",
  },
  {
    detail: "Exports, support grants, retention",
    Icon: HardDriveDownload,
    key: "operations",
    label: "Data & support",
  },
  {
    detail: "Inbox, preferences, email jobs",
    Icon: ReceiptText,
    key: "communications",
    label: "Communications",
  },
  {
    detail: "Plan, invoices, payment status",
    Icon: CreditCard,
    key: "billing",
    label: "Billing",
  },
  {
    detail: "Roles, scopes, permissions, session",
    Icon: UsersRound,
    key: "access",
    label: "Team & permissions",
  },
  {
    detail: "Who changed what, and when",
    Icon: ScrollText,
    key: "audit",
    label: "Audit history",
  },
  {
    detail: "Jobs, queues, users, background work",
    Icon: ListChecks,
    key: "health",
    label: "System health",
  },
];

export default function SettingsPage() {
  const workflow = useWorkflowRefresh();
  const { confirm, confirmationDialog } = useConfirmationDialog();
  const [activePanel, setActivePanel] = useState<SettingsPanel>("workspace");
  const [data, setData] = useState<SettingsData | null>(null);
  const [loadState, setLoadState] = useState<
    "loading" | "ready" | "signed-out" | "error"
  >("loading");
  const [formState, setFormState] = useState<
    | "activating-member"
    | "assigning-role"
    | "creating-account"
    | "creating-bank-account"
    | "creating-role"
    | "creating-tax-code"
    | "updating-tax-code"
    | "creating-branch"
    | "creating-document-template"
    | "creating-warehouse"
    | "deactivating-branch"
    | "deactivating-warehouse"
    | "disabling-member"
    | "granting-permission"
    | "idle"
    | "inviting-member"
    | "archiving-document-template"
    | "requesting-tenant-export"
    | "requesting-document-render"
    | "creating-support-grant"
    | "revoking-support-grant"
    | "saving-retention-policy"
    | "marking-notification"
    | "adding-standard-accounts"
    | "mapping-posting-account"
    | "removing-member-role"
    | "revoking-role-permission"
    | "saving-notification-preference"
    | "requesting-email-dispatch"
    | "creating-payment-link"
    | "verifying-payment"
    | "saving-market"
    | "saving-numbering"
    | "updating-branch"
    | "updating-document-template"
    | "updating-warehouse"
  >("idle");
  const [documentRenderForm, setDocumentRenderForm] =
    useState<DocumentRenderForm>(emptyDocumentRenderForm);
  const [documentTemplateForm, setDocumentTemplateForm] =
    useState<DocumentTemplateForm>(emptyDocumentTemplateForm);
  const [editingTemplateId, setEditingTemplateId] = useState<string | null>(
    null,
  );
  const [tenantExportForm, setTenantExportForm] = useState<TenantExportForm>(
    emptyTenantExportForm,
  );
  const [exportLinks, setExportLinks] = useState<
    Record<string, FileDownloadUrl>
  >({});
  const [exportActionId, setExportActionId] = useState<string | null>(null);
  const [documentLinks, setDocumentLinks] = useState<
    Record<string, FileDownloadUrl>
  >({});
  const [documentActionId, setDocumentActionId] = useState<string | null>(null);
  useEffect(() => {
    const links = Object.values(documentLinks);
    if (!links.length) return;
    const timer = setTimeout(
      () => {
        setDocumentLinks((current) =>
          Object.fromEntries(
            Object.entries(current).filter(
              ([, link]) => Date.parse(link.expiresAt) > Date.now(),
            ),
          ),
        );
      },
      Math.max(
        0,
        Math.min(...links.map((link) => Date.parse(link.expiresAt))) -
          Date.now(),
      ),
    );
    return () => clearTimeout(timer);
  }, [documentLinks]);
  const [supportAccessForm, setSupportAccessForm] = useState<SupportAccessForm>(
    emptySupportAccessForm,
  );
  const [retentionForm, setRetentionForm] =
    useState<RetentionForm>(emptyRetentionForm);
  const [emailDispatchForm, setEmailDispatchForm] = useState<EmailDispatchForm>(
    emptyEmailDispatchForm,
  );
  const [notificationPreferenceForm, setNotificationPreferenceForm] =
    useState<NotificationPreferenceForm>(emptyNotificationPreferenceForm);
  const [inviteForm, setInviteForm] = useState<InviteForm>(emptyInviteForm);
  const [financeSetupForm, setFinanceSetupForm] = useState<FinanceSetupForm>(
    emptyFinanceSetupForm,
  );
  const [postingSelections, setPostingSelections] = useState<
    Record<string, string>
  >({});
  const [marketForm, setMarketForm] = useState<MarketForm>({
    baseCurrency: "",
    countryCode: "",
    enabledPaymentProviders: [],
    locale: "",
    marketCode: "",
    taxLabel: "",
    timezone: "",
  });
  const [numberingForms, setNumberingForms] = useState<
    Record<string, NumberingForm>
  >({});
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [retryingSection, setRetryingSection] = useState(false);
  const [editingStructure, setEditingStructure] =
    useState<EditingStructure>(null);
  const [structureForm, setStructureForm] =
    useState<StructureForm>(emptyStructureForm);
  const [roleAssignmentForm, setRoleAssignmentForm] =
    useState<RoleAssignmentForm>({
      membershipId: "",
      roleId: "",
    });
  const [roleForm, setRoleForm] = useState<RoleForm>({
    description: "",
    name: "",
    permissionKey: "",
  });
  const [permissionGrantForm, setPermissionGrantForm] =
    useState<PermissionGrantForm>({
      permissionKey: "",
      roleId: "",
    });

  function applyLoadedSettings(settings: SettingsData) {
    setData(settings);
    const requestedPanel = window.location.hash.slice(1);
    const destination = settingsPanels.find(
      (panel) => panel.key === requestedPanel,
    )?.key;
    setActivePanel((current) =>
      isSettingsPanelAvailable(
        settings.context.permissions,
        destination ?? current,
      )
        ? (destination ?? current)
        : "workspace",
    );
    setPostingSelections(
      Object.fromEntries(
        settings.postingAccountReadiness.map((entry) => [
          entry.role,
          entry.accountId ?? "",
        ]),
      ),
    );
    setMarketForm(marketFormFromSettings(settings));
    setNumberingForms(
      Object.fromEntries(
        settings.documentSequences.map((item) => [
          item.documentType,
          {
            prefix: item.prefix,
            padding: String(item.padding),
            nextValue: String(item.nextValue),
          },
        ]),
      ),
    );
    setStructureForm((current) => ({
      ...current,
      warehouseBranchId:
        current.warehouseBranchId || settings.structure?.branches[0]?.id || "",
    }));
    setInviteForm((current) => ({
      ...current,
      branchId: current.branchId || settings.structure?.branches[0]?.id || "",
      roleId: current.roleId,
      warehouseId:
        current.warehouseId || settings.structure?.warehouses[0]?.id || "",
    }));
    setRoleAssignmentForm((current) => ({
      membershipId: current.membershipId || settings.members[0]?.id || "",
      roleId: current.roleId || settings.roles[0]?.id || "",
    }));
    setRoleForm((current) => ({
      ...current,
      permissionKey:
        current.permissionKey || settings.permissions[0]?.key || "",
    }));
    setPermissionGrantForm((current) => ({
      permissionKey:
        current.permissionKey || settings.permissions[0]?.key || "",
      roleId: current.roleId || settings.roles[0]?.id || "",
    }));
    setFinanceSetupForm((current) => ({
      ...current,
      bankCurrencyCode:
        current.bankCurrencyCode ||
        settings.market?.baseCurrency ||
        settings.context.tenant.baseCurrency ||
        "",
      bankLedgerAccountId:
        current.bankLedgerAccountId ||
        settings.chartAccounts.find((account) => account.isPosting)?.id ||
        "",
    }));
    setNotificationPreferenceForm((current) => {
      const preference = settings.notificationPreferences.find(
        (item) => item.notificationType === current.notificationType,
      );

      return preference
        ? {
            ...current,
            emailEnabled: preference.emailEnabled,
            inAppEnabled: preference.inAppEnabled,
          }
        : current;
    });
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

    loadSettings(session.accessToken, false, true)
      .then((settings) => {
        if (!isMounted) {
          return;
        }

        applyLoadedSettings(settings);
        setLoadState("ready");
      })
      .catch((error) => {
        if (isMounted) {
          setLoadState(
            error instanceof ApiError && error.status === 401
              ? "signed-out"
              : "error",
          );
        }
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const view = useMemo(() => buildSettingsView(data), [data]);
  const waitingForDocuments = Boolean(
    data?.documentRenders.some((render) => render.status === "QUEUED"),
  );
  const waitingForEmails = Boolean(
    data?.emailDispatches.some(
      (email) => email.status === "QUEUED" || email.status === "SENDING",
    ),
  );
  useEffect(() => {
    const documents = activePanel === "documents" && waitingForDocuments;
    const emails = activePanel === "communications" && waitingForEmails;
    if (!documents && !emails) return;
    let mounted = true;
    let pending = false;
    const timer = setInterval(async () => {
      if (pending) return;
      const session = readSession();
      if (!session) return;
      pending = true;
      try {
        const [renders, dispatches] = await Promise.all([
          documents ? ordraApi.documentRenders(session.accessToken) : null,
          emails ? ordraApi.emailDispatches(session.accessToken) : null,
        ]);
        if (mounted)
          setData((current) =>
            current
              ? {
                  ...current,
                  documentRenders: renders ?? current.documentRenders,
                  emailDispatches: dispatches ?? current.emailDispatches,
                }
              : current,
          );
      } catch (error) {
        if (mounted)
          setFeedback(
            errorFeedback(
              errorMessage(
                error,
                "We couldn’t refresh the progress. Please check your connection and try again.",
              ),
            ),
          );
      } finally {
        pending = false;
      }
    }, 5000);
    return () => {
      mounted = false;
      clearInterval(timer);
    };
  }, [activePanel, waitingForDocuments, waitingForEmails]);

  function requirePermission(permission: string, message: string) {
    if (hasPermission(data?.context.permissions ?? [], permission)) {
      return true;
    }

    setFeedback(errorFeedback(message));
    return false;
  }

  async function refreshSettings(accessToken: string, requireBilling = false) {
    const settings = await loadSettings(accessToken, requireBilling, true);
    if (settings.sectionErrors[activePanel]) {
      throw new Error("The changed settings could not be refreshed.");
    }
    applyLoadedSettings(settings);
    setLoadState("ready");
  }

  async function retrySectionLoad() {
    const session = readSession();
    if (!session) {
      setLoadState("signed-out");
      return;
    }

    setRetryingSection(true);
    try {
      const settings = await loadSettings(session.accessToken, false, true);
      applyLoadedSettings(settings);
      setFeedback(null);
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        setLoadState("signed-out");
        setData(null);
      } else {
        setFeedback(
          errorFeedback(
            errorMessage(error, "Settings could not be refreshed."),
          ),
        );
      }
    } finally {
      setRetryingSection(false);
    }
  }

  async function saveMarketSettings() {
    const session = readSession();

    if (!session) {
      setLoadState("signed-out");
      return;
    }

    if (
      !requirePermission(
        "tenant.structure.manage",
        "You need tenant structure permission to save market settings.",
      )
    ) {
      return;
    }

    const profile = data?.marketProfiles.find(
      (item) => item.code === marketForm.marketCode,
    );
    if (!profile) {
      setFeedback(
        warningFeedback("Choose an active market profile before saving."),
      );
      return;
    }

    if (
      data?.market &&
      (data.market.market?.code !== profile.code ||
        data.market.baseCurrency !== profile.defaultCurrency ||
        data.market.countryCode !==
          marketForm.countryCode.trim().toUpperCase()) &&
      !(await confirm({
        title: "Change operating market?",
        description:
          "Changing market or country can affect future transactions. Existing records are not converted, and the backend will reject this change if operational records already exist.",
        confirmLabel: "Change market",
      }))
    ) {
      return;
    }

    if (!workflow.begin()) return;
    setFormState("saving-market");
    setFeedback(null);

    try {
      await ordraApi.updateTenantMarketSettings(session.accessToken, {
        baseCurrency: profile.defaultCurrency,
        countryCode: marketForm.countryCode.trim().toUpperCase(),
        enabledPaymentProviders: marketForm.enabledPaymentProviders,
        locale: marketForm.locale.trim(),
        marketCode: marketForm.marketCode.trim().toUpperCase(),
        supportedCurrencyCodes: [profile.defaultCurrency],
        taxLabel: marketForm.taxLabel.trim(),
        timezone: marketForm.timezone.trim(),
      });
      await workflow.refresh(() => refreshSettings(session.accessToken));
      setFeedback(successFeedback("Market settings saved."));
    } catch (error) {
      setFeedback(
        failureFeedback(error, "Market settings could not be saved."),
      );
    } finally {
      workflow.finish();
      setFormState("idle");
    }
  }

  async function saveDocumentSequence(item: DocumentSequence) {
    const session = readSession();
    if (!session) {
      setLoadState("signed-out");
      return;
    }
    if (
      !requirePermission(
        "tenant.structure.manage",
        "You need tenant structure permission to manage numbering.",
      )
    )
      return;
    const draft = numberingForms[item.documentType];
    const padding = Number(draft?.padding);
    const nextValue = Number(draft?.nextValue);
    const prefix = draft?.prefix.trim().toUpperCase() ?? "";
    if (
      !/^[A-Z0-9][A-Z0-9-]{0,19}$/.test(prefix) ||
      !Number.isInteger(padding) ||
      padding < 3 ||
      padding > 12 ||
      !Number.isSafeInteger(nextValue) ||
      nextValue < item.nextValue ||
      nextValue > 2147483647
    ) {
      setFeedback(
        warningFeedback(
          "Use a prefix of up to 20 letters, digits or hyphens, padding from 3 to 12, and a next number that does not decrease.",
        ),
      );
      return;
    }
    if (
      !(await confirm({
        title: "Update document numbering?",
        description:
          "Only future documents use this format. Issued references stay unchanged, and skipped numbers are not reused.",
        confirmLabel: "Save numbering",
      }))
    )
      return;
    if (!workflow.begin()) return;
    setFormState("saving-numbering");
    setFeedback(null);
    try {
      await ordraApi.updateDocumentSequence(
        session.accessToken,
        item.documentType,
        { prefix, padding, nextValue },
      );
      await workflow.refresh(() => refreshSettings(session.accessToken));
      setFeedback(
        successFeedback(`${humanize(item.documentType)} numbering saved.`),
      );
    } catch (error) {
      setFeedback(failureFeedback(error, "Numbering could not be saved."));
    } finally {
      workflow.finish();
      setFormState("idle");
    }
  }

  async function createBranch() {
    const session = readSession();

    if (!session) {
      setLoadState("signed-out");
      return;
    }

    if (
      !requirePermission(
        "tenant.structure.manage",
        "You need tenant structure permission to create branches.",
      )
    ) {
      return;
    }

    if (!workflow.begin()) return;
    setFormState("creating-branch");
    setFeedback(null);

    try {
      await ordraApi.createTenantBranch(session.accessToken, {
        code: structureForm.branchCode.trim().toUpperCase(),
        name: structureForm.branchName.trim(),
      });
      await workflow.refresh(() => refreshSettings(session.accessToken));
      setStructureForm((current) => ({
        ...current,
        branchCode: "",
        branchName: "",
      }));
      setFeedback(successFeedback("Branch created."));
    } catch (error) {
      setFeedback(failureFeedback(error, "Branch could not be created."));
    } finally {
      workflow.finish();
      setFormState("idle");
    }
  }

  async function saveBranch() {
    if (!editingStructure || editingStructure.kind !== "Branch") {
      await createBranch();
      return;
    }

    const session = readSession();

    if (!session) {
      setLoadState("signed-out");
      return;
    }

    if (
      !requirePermission(
        "tenant.structure.manage",
        "You need tenant structure permission to update branches.",
      )
    ) {
      return;
    }

    if (!workflow.begin()) return;
    setFormState("updating-branch");
    setFeedback(null);

    try {
      await ordraApi.updateTenantBranch(
        session.accessToken,
        editingStructure.id,
        {
          code: structureForm.branchCode.trim().toUpperCase(),
          name: structureForm.branchName.trim(),
        },
      );
      await workflow.refresh(() => refreshSettings(session.accessToken));
      resetStructureForm();
      setFeedback(successFeedback("Branch updated."));
    } catch (error) {
      setFeedback(failureFeedback(error, "Branch could not be updated."));
    } finally {
      workflow.finish();
      setFormState("idle");
    }
  }

  async function createWarehouse() {
    const session = readSession();

    if (!session) {
      setLoadState("signed-out");
      return;
    }

    if (
      !requirePermission(
        "tenant.structure.manage",
        "You need tenant structure permission to create warehouses.",
      )
    ) {
      return;
    }

    if (!workflow.begin()) return;
    setFormState("creating-warehouse");
    setFeedback(null);

    try {
      await ordraApi.createTenantWarehouse(session.accessToken, {
        branchId: structureForm.warehouseBranchId || undefined,
        code: structureForm.warehouseCode.trim().toUpperCase(),
        name: structureForm.warehouseName.trim(),
      });
      await workflow.refresh(() => refreshSettings(session.accessToken));
      setStructureForm((current) => ({
        ...current,
        warehouseCode: "",
        warehouseName: "",
      }));
      setFeedback(successFeedback("Warehouse created."));
    } catch (error) {
      setFeedback(failureFeedback(error, "Warehouse could not be created."));
    } finally {
      workflow.finish();
      setFormState("idle");
    }
  }

  async function saveWarehouse() {
    if (!editingStructure || editingStructure.kind !== "Warehouse") {
      await createWarehouse();
      return;
    }

    const session = readSession();

    if (!session) {
      setLoadState("signed-out");
      return;
    }

    if (
      !requirePermission(
        "tenant.structure.manage",
        "You need tenant structure permission to update warehouses.",
      )
    ) {
      return;
    }

    if (!workflow.begin()) return;
    setFormState("updating-warehouse");
    setFeedback(null);

    try {
      await ordraApi.updateTenantWarehouse(
        session.accessToken,
        editingStructure.id,
        {
          branchId: structureForm.warehouseBranchId || undefined,
          code: structureForm.warehouseCode.trim().toUpperCase(),
          name: structureForm.warehouseName.trim(),
        },
      );
      await workflow.refresh(() => refreshSettings(session.accessToken));
      resetStructureForm();
      setFeedback(successFeedback("Warehouse updated."));
    } catch (error) {
      setFeedback(failureFeedback(error, "Warehouse could not be updated."));
    } finally {
      workflow.finish();
      setFormState("idle");
    }
  }

  function editStructureRow(
    row: ReturnType<typeof buildSettingsView>["structureRows"][number],
  ) {
    setEditingStructure({
      id: row.id,
      kind: row.kind as "Branch" | "Warehouse",
    });
    setStructureForm((current) => ({
      ...current,
      branchCode: row.kind === "Branch" ? row.code : current.branchCode,
      branchName: row.kind === "Branch" ? row.name : current.branchName,
      warehouseBranchId:
        row.kind === "Warehouse"
          ? (row.branchId ?? "")
          : current.warehouseBranchId,
      warehouseCode:
        row.kind === "Warehouse" ? row.code : current.warehouseCode,
      warehouseName:
        row.kind === "Warehouse" ? row.name : current.warehouseName,
    }));
    setFeedback(null);
  }

  function resetStructureForm() {
    setEditingStructure(null);
    setStructureForm((current) => ({
      ...emptyStructureForm,
      warehouseBranchId:
        data?.structure?.branches.find((branch) => branch.isActive)?.id ??
        current.warehouseBranchId,
    }));
  }

  async function deactivateStructureRow(
    row: ReturnType<typeof buildSettingsView>["structureRows"][number],
  ) {
    const session = readSession();

    if (!session) {
      setLoadState("signed-out");
      return;
    }

    if (
      !requirePermission(
        "tenant.structure.manage",
        "You need tenant structure permission to deactivate locations.",
      )
    ) {
      return;
    }

    if (
      !(await confirm({
        confirmLabel: "Deactivate",
        description: `New work should no longer be assigned to ${row.name}.`,
        title: `Deactivate ${row.kind.toLowerCase()}`,
        tone: "danger",
      }))
    ) {
      return;
    }

    if (!workflow.begin()) return;
    setFormState(
      row.kind === "Branch" ? "deactivating-branch" : "deactivating-warehouse",
    );
    setFeedback(null);

    try {
      if (row.kind === "Branch") {
        await ordraApi.deactivateTenantBranch(session.accessToken, row.id);
      } else {
        await ordraApi.deactivateTenantWarehouse(session.accessToken, row.id);
      }

      await workflow.refresh(() => refreshSettings(session.accessToken));
      resetStructureForm();
      setFeedback(successFeedback(`${row.kind} deactivated.`));
    } catch (error) {
      setFeedback(
        failureFeedback(error, `${row.kind} could not be deactivated.`),
      );
    } finally {
      workflow.finish();
      setFormState("idle");
    }
  }

  async function createChartAccount() {
    const session = readSession();

    if (!session) {
      setLoadState("signed-out");
      return;
    }

    if (
      !requirePermission(
        "master_data.manage",
        "You need master data permission to create chart accounts.",
      )
    ) {
      return;
    }

    if (!workflow.begin()) return;
    setFormState("creating-account");
    setFeedback(null);

    try {
      await ordraApi.createMasterDataChartAccount(session.accessToken, {
        accountType: financeSetupForm.accountType,
        code: financeSetupForm.accountCode.trim().toUpperCase(),
        isPosting: true,
        name: financeSetupForm.accountName.trim(),
      });
      await workflow.refresh(() => refreshSettings(session.accessToken));
      setFinanceSetupForm((current) => ({
        ...current,
        accountCode: "",
        accountName: "",
      }));
      setFeedback(successFeedback("Chart account created."));
    } catch (error) {
      setFeedback(
        failureFeedback(error, "Chart account could not be created."),
      );
    } finally {
      workflow.finish();
      setFormState("idle");
    }
  }

  async function addStandardAccounts() {
    const session = readSession();
    if (!session) {
      setLoadState("signed-out");
      return;
    }

    if (!workflow.begin()) return;
    setFormState("adding-standard-accounts");
    setFeedback(null);
    try {
      const { accountsAdded } = await ordraApi.addStandardAccounts(
        session.accessToken,
      );
      await workflow.refresh(() => refreshSettings(session.accessToken));
      setFeedback(
        successFeedback(
          `${accountsAdded} standard ${accountsAdded === 1 ? "account" : "accounts"} added.`,
        ),
      );
    } catch (error) {
      setFeedback(
        failureFeedback(error, "The standard accounts could not be added."),
      );
    } finally {
      workflow.finish();
      setFormState("idle");
    }
  }

  async function savePostingAccount(role: string) {
    const session = readSession();
    if (!session) {
      setLoadState("signed-out");
      return;
    }
    if (
      !requirePermission(
        "finance.ledger.manage",
        "You need finance permission to change posting accounts.",
      )
    )
      return;

    const accountId = postingSelections[role];
    const account = data?.chartAccounts.find((item) => item.id === accountId);
    const requirement = data?.postingAccountReadiness.find(
      (item) => item.role === role,
    );
    if (!account || !requirement) return;
    if (
      !(await confirm({
        confirmLabel: "Save mapping",
        description: `Future ${requirement.name.toLowerCase()} postings will use ${account.code} — ${account.name}. Existing journals will not change.`,
        title: "Change posting account",
      }))
    )
      return;

    if (!workflow.begin()) return;
    setFormState("mapping-posting-account");
    setFeedback(null);
    try {
      await ordraApi.setPostingAccount(session.accessToken, role, account.id);
      await workflow.refresh(() => refreshSettings(session.accessToken));
      setFeedback(
        successFeedback(`${requirement.name} posting account saved.`),
      );
    } catch (error) {
      setFeedback(
        failureFeedback(error, "Posting account could not be saved."),
      );
    } finally {
      workflow.finish();
      setFormState("idle");
    }
  }

  async function createTaxCode() {
    const session = readSession();

    if (!session) {
      setLoadState("signed-out");
      return;
    }

    if (
      !requirePermission(
        "master_data.manage",
        "You need master data permission to create tax codes.",
      )
    ) {
      return;
    }

    const isExempt = financeSetupForm.taxType === "EXEMPT";
    const rate = financeSetupForm.taxRatePercent.trim();
    if (
      !isExempt &&
      (!/^\d{1,3}(\.\d{1,6})?$/.test(rate) || Number(rate) > 100)
    ) {
      setFeedback(
        warningFeedback("Enter a tax rate from 0 to 100, such as 8.875."),
      );
      return;
    }

    if (!workflow.begin()) return;
    setFormState("creating-tax-code");
    setFeedback(null);

    try {
      await ordraApi.createMasterDataTaxCode(session.accessToken, {
        code: financeSetupForm.taxCode.trim().toUpperCase(),
        effectiveFrom: financeSetupForm.taxEffectiveFrom,
        name: financeSetupForm.taxName.trim(),
        ratePercent: isExempt ? undefined : Number(rate),
        taxType: financeSetupForm.taxType,
      });
      await workflow.refresh(() => refreshSettings(session.accessToken));
      setFinanceSetupForm((current) => ({
        ...current,
        taxCode: "",
        taxName: "",
        taxRatePercent: "",
      }));
      setFeedback(successFeedback("Tax code created."));
    } catch (error) {
      setFeedback(failureFeedback(error, "Tax code could not be created."));
    } finally {
      workflow.finish();
      setFormState("idle");
    }
  }

  async function toggleTaxCode(taxCodeId: string, isActive: boolean) {
    const session = readSession();

    if (!session) {
      setLoadState("signed-out");
      return;
    }

    if (!workflow.begin()) return;
    setFormState("updating-tax-code");
    setFeedback(null);

    try {
      await ordraApi.updateMasterDataTaxCode(session.accessToken, taxCodeId, {
        isActive,
      });
      await workflow.refresh(() => refreshSettings(session.accessToken));
      setFeedback(
        successFeedback(
          isActive ? "Tax code turned on." : "Tax code turned off.",
        ),
      );
    } catch (error) {
      setFeedback(failureFeedback(error, "Tax code could not be changed."));
    } finally {
      workflow.finish();
      setFormState("idle");
    }
  }

  async function createBankAccount() {
    const session = readSession();

    if (!session) {
      setLoadState("signed-out");
      return;
    }

    if (
      !requirePermission(
        "master_data.manage",
        "You need master data permission to create bank accounts.",
      )
    ) {
      return;
    }

    if (!workflow.begin()) return;
    setFormState("creating-bank-account");
    setFeedback(null);

    try {
      await ordraApi.createMasterDataBankAccount(session.accessToken, {
        accountNumberMasked:
          financeSetupForm.bankAccountNumberMasked.trim() || undefined,
        bankName: financeSetupForm.bankProviderName.trim() || undefined,
        currencyCode:
          financeSetupForm.bankCurrencyCode.trim().toUpperCase() || undefined,
        ledgerAccountId: financeSetupForm.bankLedgerAccountId || undefined,
        name: financeSetupForm.bankName.trim(),
      });
      await workflow.refresh(() => refreshSettings(session.accessToken));
      setFinanceSetupForm((current) => ({
        ...current,
        bankAccountNumberMasked: "",
        bankName: "",
        bankProviderName: "",
      }));
      setFeedback(successFeedback("Bank account created."));
    } catch (error) {
      setFeedback(failureFeedback(error, "Bank account could not be created."));
    } finally {
      workflow.finish();
      setFormState("idle");
    }
  }

  function editDocumentTemplate(template: DocumentTemplate) {
    setEditingTemplateId(template.id);
    setDocumentTemplateForm({
      contentTitle:
        typeof template.contentJson?.title === "string"
          ? template.contentJson.title
          : "",
      documentType: template.documentType,
      isDefault: template.isDefault,
      name: template.name,
      version: String(template.version),
    });
  }

  function resetDocumentTemplateForm() {
    setEditingTemplateId(null);
    setDocumentTemplateForm(emptyDocumentTemplateForm);
  }

  async function saveDocumentTemplate() {
    const session = readSession();

    if (!session) {
      setLoadState("signed-out");
      return;
    }

    if (
      !requirePermission(
        "documents.manage",
        "You need document permission to save document templates.",
      )
    ) {
      return;
    }

    if (!workflow.begin()) return;
    setFormState(
      editingTemplateId
        ? "updating-document-template"
        : "creating-document-template",
    );
    setFeedback(null);

    try {
      const body = {
        content: documentTemplateForm.contentTitle.trim()
          ? { title: documentTemplateForm.contentTitle.trim() }
          : {},
        documentType: documentTemplateForm.documentType,
        isDefault: documentTemplateForm.isDefault,
        name: documentTemplateForm.name.trim(),
        version: Number(documentTemplateForm.version || 1),
      };

      if (editingTemplateId) {
        await ordraApi.updateDocumentTemplate(
          session.accessToken,
          editingTemplateId,
          body,
        );
      } else {
        await ordraApi.createDocumentTemplate(session.accessToken, body);
      }
      await workflow.refresh(() => refreshSettings(session.accessToken));
      resetDocumentTemplateForm();
      setFeedback(
        successFeedback(
          editingTemplateId
            ? "Document template updated."
            : "Document template created.",
        ),
      );
    } catch (error) {
      setFeedback(
        failureFeedback(error, "Document template could not be saved."),
      );
    } finally {
      workflow.finish();
      setFormState("idle");
    }
  }

  async function archiveDocumentTemplate(templateId: string) {
    const session = readSession();

    if (!session) {
      setLoadState("signed-out");
      return;
    }

    if (
      !requirePermission(
        "documents.manage",
        "You need document permission to archive document templates.",
      )
    ) {
      return;
    }

    if (
      !(await confirm({
        confirmLabel: "Archive template",
        description: "This document template will be removed from active use.",
        title: "Archive document template",
        tone: "danger",
      }))
    ) {
      return;
    }

    if (!workflow.begin()) return;
    setFormState("archiving-document-template");
    setFeedback(null);

    try {
      await ordraApi.archiveDocumentTemplate(session.accessToken, templateId);
      await workflow.refresh(() => refreshSettings(session.accessToken));
      if (editingTemplateId === templateId) {
        resetDocumentTemplateForm();
      }
      setFeedback(successFeedback("Document template archived."));
    } catch (error) {
      setFeedback(
        failureFeedback(error, "Document template could not be archived."),
      );
    } finally {
      workflow.finish();
      setFormState("idle");
    }
  }

  async function requestDocumentRender() {
    const session = readSession();

    if (!session) {
      setLoadState("signed-out");
      return;
    }

    if (
      !requirePermission(
        "documents.manage",
        "You need document permission to queue document renders.",
      )
    ) {
      return;
    }

    if (!workflow.begin()) return;
    setFormState("requesting-document-render");
    setFeedback(null);

    try {
      await ordraApi.requestDocumentRender(session.accessToken, {
        entityId: documentRenderForm.entityId.trim(),
        entityType: documentRenderForm.entityType,
      });
      await workflow.refresh(() => refreshSettings(session.accessToken));
      setDocumentRenderForm((current) => ({ ...current, entityId: "" }));
      setFeedback(successFeedback("Document render queued."));
    } catch (error) {
      setFeedback(
        failureFeedback(error, "Document render could not be queued."),
      );
    } finally {
      workflow.finish();
      setFormState("idle");
    }
  }

  async function requestTenantExport() {
    const session = readSession();

    if (!session) {
      setLoadState("signed-out");
      return;
    }

    if (
      !requirePermission(
        "operations.data_export.manage",
        "You need data export permission to queue tenant exports.",
      )
    ) {
      return;
    }

    if (
      !(await confirm({
        confirmLabel: "Queue export",
        description:
          "This produces tenant business records as JSON. Stored file contents and restore instructions are not included.",
        title: "Export business records",
      }))
    ) {
      return;
    }

    if (!workflow.begin()) return;
    setFormState("requesting-tenant-export");
    setFeedback(null);

    try {
      await ordraApi.requestTenantExport(session.accessToken, {
        includeFiles: false,
        reason: tenantExportForm.reason.trim() || undefined,
      });
      await workflow.refresh(() => refreshSettings(session.accessToken));
      setTenantExportForm(emptyTenantExportForm);
      setFeedback(
        successFeedback(
          "Business-record export queued. Stored file contents and restore instructions are not included.",
        ),
      );
    } catch (error) {
      setFeedback(failureFeedback(error, "Tenant export could not be queued."));
    } finally {
      workflow.finish();
      setFormState("idle");
    }
  }

  async function refreshExportJobs(page = data?.exportJobsPage.page ?? 1) {
    const session = readSession();
    if (!session) {
      setLoadState("signed-out");
      return;
    }
    const canReadAllExports = hasPermission(
      data?.context.permissions ?? [],
      "exports.manage",
    );
    if (
      !canReadAllExports &&
      !requirePermission(
        "operations.data_export.manage",
        "You need data export permission to refresh jobs.",
      )
    )
      return;
    setExportActionId("refresh");
    try {
      const jobs = canReadAllExports
        ? await ordraApi.exportJobsPage(session.accessToken, page)
        : await ordraApi.tenantExportJobsPage(session.accessToken, page);
      setData((current) =>
        current
          ? { ...current, exportJobs: jobs.items, exportJobsPage: jobs }
          : current,
      );
      setFeedback(successFeedback("Export statuses refreshed."));
    } catch (error) {
      setFeedback(
        errorFeedback(
          errorMessage(error, "Export statuses could not be refreshed."),
        ),
      );
    } finally {
      setExportActionId(null);
    }
  }

  async function prepareExportDownload(job: ExportJob) {
    const session = readSession();
    if (!session) {
      setLoadState("signed-out");
      return;
    }
    if (
      !requirePermission(
        "files.read",
        "You need file read permission to retrieve exports.",
      )
    )
      return;
    if (!job.fileId) {
      setFeedback(warningFeedback("This export has no file to retrieve."));
      return;
    }
    setExportActionId(job.id);
    try {
      const link = await ordraApi.fileDownloadUrl(
        session.accessToken,
        job.fileId,
      );
      if (
        link.provider !== "s3_compatible" ||
        !/^https:\/\//i.test(link.downloadUrl)
      ) {
        setFeedback(
          warningFeedback(
            "This export has no usable download link. File storage must be configured.",
          ),
        );
        return;
      }
      setExportLinks((current) => ({ ...current, [job.id]: link }));
      setFeedback(successFeedback("A short-lived download link is ready."));
    } catch (error) {
      setFeedback(
        errorFeedback(
          errorMessage(error, "The export file could not be retrieved."),
        ),
      );
    } finally {
      setExportActionId(null);
    }
  }

  async function requestExportAgain(job: ExportJob) {
    const session = readSession();
    if (!session) {
      setLoadState("signed-out");
      return;
    }
    if (
      !requirePermission(
        "operations.data_export.manage",
        "You need data export permission to request another export.",
      )
    )
      return;
    if (job.exportType !== "TENANT_EXPORT") return;
    if (
      !(await confirm({
        title: "Request another business-record export?",
        description:
          "This queues a new export of all tenant business records. The failed or expired job stays in the history.",
        confirmLabel: "Queue new export",
      }))
    )
      return;
    if (!workflow.begin()) return;
    setExportActionId(job.id);
    try {
      await ordraApi.requestTenantExport(session.accessToken, {
        includeFiles: false,
      });
      await workflow.refresh(() => refreshSettings(session.accessToken));
      setFeedback(successFeedback("A new business-record export was queued."));
    } catch (error) {
      setFeedback(
        failureFeedback(error, "Another tenant export could not be queued."),
      );
    } finally {
      workflow.finish();
      setExportActionId(null);
    }
  }

  async function createSupportAccessGrant() {
    const session = readSession();

    if (!session) {
      setLoadState("signed-out");
      return;
    }

    if (
      !requirePermission(
        "operations.support_access.manage",
        "You need support access permission to create support grants.",
      )
    ) {
      return;
    }

    if (
      !(await confirm({
        confirmLabel: "Grant access",
        description:
          "Platform support will be allowed to inspect this workspace for the approved window.",
        title: "Create support access grant",
      }))
    ) {
      return;
    }

    if (!workflow.begin()) return;
    setFormState("creating-support-grant");
    setFeedback(null);

    try {
      await ordraApi.createSupportAccessGrant(session.accessToken, {
        expiresAt: supportAccessForm.expiresAt,
        reason: supportAccessForm.reason.trim(),
        supportOperatorEmail:
          supportAccessForm.supportOperatorEmail.trim() || undefined,
      });
      await workflow.refresh(() => refreshSettings(session.accessToken));
      setSupportAccessForm(emptySupportAccessForm);
      setFeedback(successFeedback("Support access grant created."));
    } catch (error) {
      setFeedback(
        failureFeedback(error, "Support access grant could not be created."),
      );
    } finally {
      workflow.finish();
      setFormState("idle");
    }
  }

  async function revokeSupportAccessGrant(grantId: string) {
    const session = readSession();

    if (!session) {
      setLoadState("signed-out");
      return;
    }

    if (
      !requirePermission(
        "operations.support_access.manage",
        "You need support access permission to revoke support grants.",
      )
    ) {
      return;
    }

    if (
      !(await confirm({
        confirmLabel: "Revoke grant",
        description: "Platform support access will be removed for this grant.",
        title: "Revoke support access",
        tone: "danger",
      }))
    ) {
      return;
    }

    if (!workflow.begin()) return;
    setFormState("revoking-support-grant");
    setFeedback(null);

    try {
      await ordraApi.revokeSupportAccessGrant(session.accessToken, grantId, {
        reason: "Revoked from operations settings.",
      });
      await workflow.refresh(() => refreshSettings(session.accessToken));
      setFeedback(successFeedback("Support access grant revoked."));
    } catch (error) {
      setFeedback(
        failureFeedback(error, "Support access grant could not be revoked."),
      );
    } finally {
      workflow.finish();
      setFormState("idle");
    }
  }

  async function saveRetentionPolicy() {
    const session = readSession();

    if (!session) {
      setLoadState("signed-out");
      return;
    }

    if (
      !requirePermission(
        "operations.retention.manage",
        "You need retention permission to save retention policies.",
      )
    ) {
      return;
    }

    if (
      !(await confirm({
        confirmLabel: "Save policy",
        description:
          "When automatic cleanup is enabled, records older than this policy may be permanently removed. Financial source records are kept.",
        title: "Save retention policy",
      }))
    ) {
      return;
    }

    if (!workflow.begin()) return;
    setFormState("saving-retention-policy");
    setFeedback(null);

    try {
      await ordraApi.upsertRetentionPolicy(session.accessToken, {
        isEnabled: retentionForm.isEnabled,
        legalHold: retentionForm.legalHold,
        notes: retentionForm.notes.trim() || undefined,
        retainForDays: Number(retentionForm.retainForDays),
        subject: retentionForm.subject,
      });
      await workflow.refresh(() => refreshSettings(session.accessToken));
      setRetentionForm((current) => ({ ...current, notes: "" }));
      setFeedback(successFeedback("Retention policy saved."));
    } catch (error) {
      setFeedback(
        failureFeedback(error, "Retention policy could not be saved."),
      );
    } finally {
      workflow.finish();
      setFormState("idle");
    }
  }

  async function saveNotificationPreference() {
    const session = readSession();

    if (!session) {
      setLoadState("signed-out");
      return;
    }

    if (
      !requirePermission(
        "notifications.read",
        "You need notification permission to save notification preferences.",
      )
    ) {
      return;
    }

    if (!workflow.begin()) return;
    setFormState("saving-notification-preference");
    setFeedback(null);

    try {
      await ordraApi.updateNotificationPreference(session.accessToken, {
        emailEnabled: notificationPreferenceForm.emailEnabled,
        inAppEnabled: notificationPreferenceForm.inAppEnabled,
        notificationType: notificationPreferenceForm.notificationType,
      });
      await workflow.refresh(() => refreshSettings(session.accessToken));
      setFeedback(successFeedback("Notification preference saved."));
    } catch (error) {
      setFeedback(
        failureFeedback(error, "Notification preference could not be saved."),
      );
    } finally {
      workflow.finish();
      setFormState("idle");
    }
  }

  async function markNotificationRead(notificationId: string) {
    const session = readSession();

    if (!session) {
      setLoadState("signed-out");
      return;
    }

    if (
      !requirePermission(
        "notifications.read",
        "You need notification permission to update notifications.",
      )
    ) {
      return;
    }

    if (!workflow.begin()) return;
    setFormState("marking-notification");
    setFeedback(null);

    try {
      await ordraApi.markNotificationRead(session.accessToken, notificationId);
      await workflow.refresh(() => refreshSettings(session.accessToken));
      setFeedback(successFeedback("Notification marked read."));
    } catch (error) {
      setFeedback(
        failureFeedback(error, "Notification could not be marked read."),
      );
    } finally {
      workflow.finish();
      setFormState("idle");
    }
  }

  async function markAllNotificationsRead() {
    const session = readSession();

    if (!session) {
      setLoadState("signed-out");
      return;
    }

    if (
      !requirePermission(
        "notifications.read",
        "You need notification permission to update notifications.",
      )
    ) {
      return;
    }

    if (!workflow.begin()) return;
    setFormState("marking-notification");
    setFeedback(null);

    try {
      await ordraApi.markAllNotificationsRead(session.accessToken);
      await workflow.refresh(() => refreshSettings(session.accessToken));
      setFeedback(successFeedback("All notifications marked read."));
    } catch (error) {
      setFeedback(
        failureFeedback(error, "Notifications could not be marked read."),
      );
    } finally {
      workflow.finish();
      setFormState("idle");
    }
  }

  async function requestEmailDispatch() {
    const session = readSession();

    if (!session) {
      setLoadState("signed-out");
      return;
    }

    if (
      !requirePermission(
        "email.dispatch.manage",
        "You need email dispatch permission to queue tenant emails.",
      )
    ) {
      return;
    }

    if (!workflow.begin()) return;
    setFormState("requesting-email-dispatch");
    setFeedback(null);

    try {
      await ordraApi.requestEmailDispatch(session.accessToken, {
        bodyText: emailDispatchForm.bodyText,
        entityId: emailDispatchForm.entityId.trim() || undefined,
        entityType: emailDispatchForm.entityType.trim() || undefined,
        recipientEmail: emailDispatchForm.recipientEmail.trim(),
        subject: emailDispatchForm.subject.trim(),
      });
      await workflow.refresh(() => refreshSettings(session.accessToken));
      setEmailDispatchForm(emptyEmailDispatchForm);
      setFeedback(successFeedback("Send an email queued."));
    } catch (error) {
      setFeedback(failureFeedback(error, "Send an email could not be queued."));
    } finally {
      workflow.finish();
      setFormState("idle");
    }
  }

  async function createPaymentLink(invoiceId: string) {
    const session = readSession();

    if (!session) {
      setLoadState("signed-out");
      return;
    }

    if (
      !requirePermission(
        "operations.billing.pay",
        "You need billing payment permission to create subscription payment links.",
      )
    ) {
      return;
    }

    if (!workflow.begin()) return;
    setFormState("creating-payment-link");
    setFeedback(null);

    try {
      const link = await ordraApi.initializePlatformInvoicePayment(
        session.accessToken,
        invoiceId,
      );
      await workflow.refresh(() => refreshSettings(session.accessToken, true));
      setFeedback(
        successFeedback(`Payment link ready: ${link.authorizationUrl}`),
      );
    } catch (error) {
      setFeedback(failureFeedback(error, "Payment link could not be created."));
    } finally {
      workflow.finish();
      setFormState("idle");
    }
  }

  async function verifyInvoicePayment(invoiceId: string) {
    const session = readSession();

    if (!session) {
      setLoadState("signed-out");
      return;
    }

    if (
      !requirePermission(
        "operations.billing.pay",
        "You need billing payment permission to verify subscription payments.",
      )
    ) {
      return;
    }

    if (!workflow.begin()) return;
    setFormState("verifying-payment");
    setFeedback(null);

    try {
      const result = await ordraApi.verifyPlatformInvoicePayment(
        session.accessToken,
        invoiceId,
      );
      await workflow.refresh(() => refreshSettings(session.accessToken, true));
      setFeedback(
        result.confirmed
          ? successFeedback("Subscription payment confirmed.")
          : warningFeedback(`Payment checked: ${result.status}.`),
      );
    } catch (error) {
      setFeedback(failureFeedback(error, "Payment could not be verified."));
    } finally {
      workflow.finish();
      setFormState("idle");
    }
  }

  async function inviteMember() {
    const session = readSession();

    if (!session) {
      setLoadState("signed-out");
      return;
    }

    if (
      !requirePermission(
        "identity.members.manage",
        "You need member management permission to invite users.",
      )
    ) {
      return;
    }

    if (!workflow.begin()) return;
    setFormState("inviting-member");
    setFeedback(null);

    try {
      await ordraApi.inviteIdentityMember(session.accessToken, {
        branchIds: inviteForm.branchId ? [inviteForm.branchId] : undefined,
        displayName: inviteForm.displayName.trim(),
        email: inviteForm.email.trim().toLowerCase(),
        roleIds:
          hasPermission(data?.context.permissions ?? [], "access.roles.read") &&
          inviteForm.roleId
            ? [inviteForm.roleId]
            : undefined,
        warehouseIds: inviteForm.warehouseId
          ? [inviteForm.warehouseId]
          : undefined,
      });
      await workflow.refresh(() => refreshSettings(session.accessToken));
      setInviteForm((current) => ({
        ...emptyInviteForm,
        branchId: current.branchId,
        roleId: current.roleId,
        warehouseId: current.warehouseId,
      }));
      setFeedback(
        successFeedback(
          "Invitation queued. They’ll receive an email with a link to join your workspace.",
        ),
      );
    } catch (error) {
      setFeedback(failureFeedback(error, "Member could not be invited."));
    } finally {
      workflow.finish();
      setFormState("idle");
    }
  }

  async function assignMemberRole() {
    const session = readSession();

    if (!session) {
      setLoadState("signed-out");
      return;
    }

    if (
      !requirePermission(
        "identity.members.manage",
        "You need member management permission to assign roles.",
      )
    ) {
      return;
    }

    if (!workflow.begin()) return;
    setFormState("assigning-role");
    setFeedback(null);

    try {
      await ordraApi.assignIdentityMemberRole(
        session.accessToken,
        roleAssignmentForm.membershipId,
        { roleId: roleAssignmentForm.roleId },
      );
      await workflow.refresh(() => refreshSettings(session.accessToken));
      setFeedback(successFeedback("Role assigned."));
    } catch (error) {
      setFeedback(failureFeedback(error, "Role could not be assigned."));
    } finally {
      workflow.finish();
      setFormState("idle");
    }
  }

  async function createRole() {
    const session = readSession();

    if (!session) {
      setLoadState("signed-out");
      return;
    }

    if (
      !requirePermission(
        "access.roles.manage",
        "You need role management permission to create roles.",
      )
    ) {
      return;
    }

    if (!workflow.begin()) return;
    setFormState("creating-role");
    setFeedback(null);

    try {
      await ordraApi.createAccessRole(session.accessToken, {
        description: roleForm.description.trim() || undefined,
        name: roleForm.name.trim(),
        permissionKeys:
          hasPermission(data?.context.permissions ?? [], "access.roles.read") &&
          roleForm.permissionKey
            ? [roleForm.permissionKey]
            : undefined,
      });
      await workflow.refresh(() => refreshSettings(session.accessToken));
      setRoleForm((current) => ({
        ...current,
        description: "",
        name: "",
      }));
      setFeedback(successFeedback("Role created."));
    } catch (error) {
      setFeedback(failureFeedback(error, "Role could not be created."));
    } finally {
      workflow.finish();
      setFormState("idle");
    }
  }

  async function grantRolePermission() {
    const session = readSession();

    if (!session) {
      setLoadState("signed-out");
      return;
    }

    if (
      !requirePermission(
        "access.roles.manage",
        "You need role management permission to grant permissions.",
      )
    ) {
      return;
    }

    if (
      !(await confirm({
        confirmLabel: "Grant permission",
        description: "The selected role will receive this permission.",
        title: "Grant role permission",
      }))
    ) {
      return;
    }

    if (!workflow.begin()) return;
    setFormState("granting-permission");
    setFeedback(null);

    try {
      await ordraApi.grantAccessRolePermission(
        session.accessToken,
        permissionGrantForm.roleId,
        { permissionKey: permissionGrantForm.permissionKey },
      );
      await workflow.refresh(() => refreshSettings(session.accessToken));
      setFeedback(successFeedback("Permission granted."));
    } catch (error) {
      setFeedback(failureFeedback(error, "Permission could not be granted."));
    } finally {
      workflow.finish();
      setFormState("idle");
    }
  }

  async function revokeRolePermission(roleId: string, permissionKey: string) {
    const session = readSession();

    if (!session) {
      setLoadState("signed-out");
      return;
    }

    if (
      !requirePermission(
        "access.roles.manage",
        "You need role management permission to revoke permissions.",
      )
    ) {
      return;
    }

    if (
      !(await confirm({
        confirmLabel: "Revoke permission",
        description: `${permissionKey} will be removed from this role.`,
        title: "Revoke role permission",
        tone: "danger",
      }))
    ) {
      return;
    }

    if (!workflow.begin()) return;
    setFormState("revoking-role-permission");
    setFeedback(null);

    try {
      await ordraApi.revokeAccessRolePermission(
        session.accessToken,
        roleId,
        permissionKey,
      );
      await workflow.refresh(() => refreshSettings(session.accessToken));
      setFeedback(successFeedback("Permission revoked."));
    } catch (error) {
      setFeedback(failureFeedback(error, "Permission could not be revoked."));
    } finally {
      workflow.finish();
      setFormState("idle");
    }
  }

  async function removeMemberRole(membershipId: string, roleId: string) {
    const session = readSession();

    if (!session) {
      setLoadState("signed-out");
      return;
    }

    if (
      !requirePermission(
        "identity.members.manage",
        "You need member management permission to remove member roles.",
      )
    ) {
      return;
    }

    if (
      !(await confirm({
        confirmLabel: "Remove role",
        description:
          "This member will lose access granted by the selected role.",
        title: "Remove member role",
        tone: "danger",
      }))
    ) {
      return;
    }

    if (!workflow.begin()) return;
    setFormState("removing-member-role");
    setFeedback(null);

    try {
      await ordraApi.removeIdentityMemberRole(
        session.accessToken,
        membershipId,
        roleId,
      );
      await workflow.refresh(() => refreshSettings(session.accessToken));
      setFeedback(successFeedback("Member role removed."));
    } catch (error) {
      setFeedback(failureFeedback(error, "Member role could not be removed."));
    } finally {
      workflow.finish();
      setFormState("idle");
    }
  }

  async function prepareDocumentDownload(fileId: string) {
    const session = readSession();
    if (
      !session ||
      !requirePermission(
        "files.read",
        "You need permission to download documents.",
      )
    )
      return;
    setDocumentActionId(fileId);
    try {
      const link = await ordraApi.fileDownloadUrl(session.accessToken, fileId);
      if (!/^https:\/\//i.test(link.downloadUrl))
        throw new Error(
          "The download link is unavailable. Please check file storage.",
        );
      setDocumentLinks((current) => ({ ...current, [fileId]: link }));
    } catch (error) {
      setFeedback(
        errorFeedback(
          errorMessage(
            error,
            "We couldn’t prepare your document download. Please try again.",
          ),
        ),
      );
    } finally {
      setDocumentActionId(null);
    }
  }

  async function activateMember(membershipId: string) {
    const session = readSession();

    if (!session) {
      setLoadState("signed-out");
      return;
    }

    if (
      !requirePermission(
        "identity.members.manage",
        "You need member management permission to activate members.",
      )
    ) {
      return;
    }

    if (!workflow.begin()) return;
    setFormState("activating-member");
    setFeedback(null);

    try {
      const invited = data?.members.some(
        (member) =>
          member.id === membershipId &&
          (member.status === "INVITED" || Boolean(member.invitationExpiresAt)),
      );
      if (invited)
        await ordraApi.resendMemberInvitation(
          session.accessToken,
          membershipId,
        );
      else
        await ordraApi.activateIdentityMember(
          session.accessToken,
          membershipId,
        );
      await workflow.refresh(() => refreshSettings(session.accessToken));
      setFeedback(
        successFeedback(
          invited
            ? "A new invitation has been queued. The previous link will no longer work."
            : "Member activated.",
        ),
      );
    } catch (error) {
      setFeedback(failureFeedback(error, "Member could not be activated."));
    } finally {
      workflow.finish();
      setFormState("idle");
    }
  }

  async function disableMember(membershipId: string) {
    const session = readSession();

    if (!session) {
      setLoadState("signed-out");
      return;
    }

    if (
      !requirePermission(
        "identity.members.manage",
        "You need member management permission to disable members.",
      )
    ) {
      return;
    }

    if (
      !(await confirm({
        confirmLabel: "Disable member",
        description: "They will no longer be able to operate in the workspace.",
        title: "Disable member",
        tone: "danger",
      }))
    ) {
      return;
    }

    if (!workflow.begin()) return;
    setFormState("disabling-member");
    setFeedback(null);

    try {
      await ordraApi.disableIdentityMember(session.accessToken, membershipId);
      await workflow.refresh(() => refreshSettings(session.accessToken));
      setFeedback(successFeedback("Member disabled."));
    } catch (error) {
      setFeedback(failureFeedback(error, "Member could not be disabled."));
    } finally {
      workflow.finish();
      setFormState("idle");
    }
  }

  if (loadState === "loading") {
    return (
      <AppShell active="settings">
        {confirmationDialog}
        <WorkspaceLoadingState label="Loading workspace settings" />
      </AppShell>
    );
  }

  if (loadState === "signed-out" || loadState === "error" || !data) {
    return (
      <AppShell active="settings">
        {confirmationDialog}
        <AppNotice
          message={
            loadState === "signed-out"
              ? "Sign in to load workspace settings."
              : "We couldn’t load your workspace settings. Please refresh to try again."
          }
          tone={loadState === "signed-out" ? "warning" : "error"}
        />
      </AppShell>
    );
  }

  const selectedMarketProfile = data.marketProfiles.find(
    (profile) => profile.code === marketForm.marketCode,
  );

  return (
    <AppShell active="settings">
      {confirmationDialog}
      {feedback ? <AppNotice {...feedback} /> : null}
      {workflow.notice}

      <header className={s.header}>
        <div>
          <p className={s.eyebrow}>Your workspace</p>
          <h1>Settings</h1>
          <p>Manage your business details, team and workspace preferences.</p>
        </div>
        <div className={s.identity}>
          <strong>{view.workspaceName}</strong>
          <span>{view.marketSummary}</span>
        </div>
      </header>
      <section className={s.layout}>
        <label className={s.mobileNavigation}>
          Settings section
          <select
            value={activePanel}
            onChange={(event) => {
              const key = event.target.value as SettingsPanel;
              setActivePanel(key);
              window.history.replaceState(null, "", `#${key}`);
            }}
          >
            {settingsPanels
              .filter((panel) =>
                isSettingsPanelAvailable(data.context.permissions, panel.key),
              )
              .map((panel) => (
                <option key={panel.key} value={panel.key}>
                  {panel.label}
                </option>
              ))}
          </select>
        </label>
        <aside className={s.navigation}>
          <nav aria-label="Settings sections">
            {[
              {
                label: "Workspace",
                keys: ["workspace", "market", "structure"],
              },
              {
                label: "People & billing",
                keys: ["access", "communications", "billing"],
              },
              {
                label: "Business setup",
                keys: ["finance", "numbering", "documents"],
              },
              {
                label: "Administration",
                keys: ["operations", "audit", "health"],
              },
            ].map((group) => {
              const panels = group.keys
                .map((key) => settingsPanels.find((panel) => panel.key === key))
                .filter(
                  (panel) =>
                    panel &&
                    isSettingsPanelAvailable(
                      data.context.permissions,
                      panel.key,
                    ),
                );
              if (!panels.length) return null;
              return (
                <div key={group.label} className={s.navGroup}>
                  <p>{group.label}</p>
                  {panels.map((panel) => {
                    if (!panel) return null;
                    const { Icon, key, label } = panel;
                    return (
                      <button
                        key={key}
                        type="button"
                        aria-current={activePanel === key ? "page" : undefined}
                        className={s.navItem}
                        onClick={() => {
                          setActivePanel(key);
                          window.history.replaceState(null, "", `#${key}`);
                        }}
                      >
                        <Icon size={17} aria-hidden="true" />
                        <span>{label}</span>
                        {data.sectionErrors[key] && (
                          <span aria-label="Needs attention">•</span>
                        )}
                      </button>
                    );
                  })}
                </div>
              );
            })}
          </nav>
        </aside>
        <div className="min-w-0">
          {data.sectionErrors[activePanel] ? (
            <AppEmptyState
              title="Settings section unavailable"
              message={data.sectionErrors[activePanel]}
              action={
                <button
                  className="min-h-10 rounded-md bg-[var(--green-dark)] px-4 text-sm font-semibold text-white disabled:cursor-wait disabled:opacity-60"
                  disabled={retryingSection || workflow.blocked}
                  onClick={() => void retrySectionLoad()}
                  type="button"
                >
                  {retryingSection ? "Reloading…" : "Retry loading"}
                </button>
              }
            />
          ) : (
            <>
              {activePanel === "workspace" ? (
                <WorkspacePanel view={view} />
              ) : null}

              {activePanel === "market" ? (
                <PanelShell
                  action={
                    <button
                      className="inline-flex min-h-10 cursor-pointer items-center justify-center gap-2 rounded-md bg-[var(--green-dark)] px-4 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
                      disabled={
                        workflow.blocked ||
                        formState !== "idle" ||
                        !view.canManageTenantStructure ||
                        !selectedMarketProfile
                      }
                      onClick={saveMarketSettings}
                      type="button"
                    >
                      <Save size={16} aria-hidden="true" />
                      {formState === "saving-market" ? "Saving" : "Save market"}
                    </button>
                  }
                  kicker="Market profile"
                  title="Country & currency"
                >
                  <div className="grid gap-4">
                    <FormSelect
                      label="Market profile"
                      onChange={(code) => {
                        const profile = data.marketProfiles.find(
                          (item) => item.code === code,
                        );
                        if (!profile) return;
                        setMarketForm({
                          marketCode: profile.code,
                          countryCode: profile.countryCode,
                          baseCurrency: profile.defaultCurrency,
                          locale: profile.defaultLocale,
                          timezone: profile.defaultTimezone,
                          taxLabel: profile.taxLabel ?? "",
                          enabledPaymentProviders:
                            marketForm.enabledPaymentProviders.filter(
                              (provider) =>
                                profile.paymentProviders.includes(provider),
                            ),
                        });
                      }}
                      options={[
                        { label: "Choose an active market profile", value: "" },
                        ...data.marketProfiles.map((profile) => ({
                          label: `${profile.name} (${profile.code})`,
                          value: profile.code,
                        })),
                      ]}
                      value={marketForm.marketCode}
                    />
                    <p className="m-0 text-xs leading-relaxed text-[var(--muted)]">
                      Market changes are blocked after products, prices, tax
                      rules, accounting periods, or transactions have been
                      created. Existing data needs a controlled migration.
                    </p>
                    {data.marketProfiles.length === 0 ? (
                      <AppNotice message="No active market profiles are available. An administrator must configure them before this workspace can change market settings." />
                    ) : null}
                    {selectedMarketProfile ? (
                      <div className="rounded-[12px] border border-[rgb(0_123_95_/_14%)] bg-[rgb(0_123_95_/_5%)] p-4 text-sm leading-relaxed text-[var(--ink)]">
                        <strong className="block">
                          One transaction currency:{" "}
                          {selectedMarketProfile.defaultCurrency}
                        </strong>
                        <span className="text-[var(--muted)]">
                          Ordra currently posts transactions only in this market
                          profile’s base currency. Choosing a market does not
                          enable multi-currency accounting or convert existing
                          records.
                        </span>
                      </div>
                    ) : null}
                    {selectedMarketProfile &&
                    data.market?.enabledPaymentProviders?.some(
                      (provider) =>
                        !selectedMarketProfile.paymentProviders.includes(
                          provider,
                        ),
                    ) ? (
                      <AppNotice message="A previously enabled provider is no longer allowed by this market profile. Saving will remove it from this workspace." />
                    ) : null}
                    <div className="grid grid-cols-2 gap-3 max-[720px]:grid-cols-1">
                      <FormField
                        label="Country or region code"
                        onChange={(value) =>
                          setMarketForm((current) => ({
                            ...current,
                            countryCode: value,
                          }))
                        }
                        value={marketForm.countryCode}
                      />
                      <div className="grid gap-1 text-sm">
                        <span className="font-semibold text-[var(--muted)]">
                          Base currency
                        </span>
                        <div className="flex min-h-10 items-center rounded-[10px] border border-[rgb(16_20_15_/_10%)] bg-[#f4f0e7] px-3 font-semibold text-[var(--ink)]">
                          {selectedMarketProfile?.defaultCurrency ??
                            "Choose a market profile"}
                        </div>
                      </div>
                      <FormField
                        label="Locale"
                        onChange={(value) =>
                          setMarketForm((current) => ({
                            ...current,
                            locale: value,
                          }))
                        }
                        value={marketForm.locale}
                      />
                      <FormField
                        label="Timezone"
                        onChange={(value) =>
                          setMarketForm((current) => ({
                            ...current,
                            timezone: value,
                          }))
                        }
                        value={marketForm.timezone}
                      />
                      <FormField
                        label="Tax label"
                        onChange={(value) =>
                          setMarketForm((current) => ({
                            ...current,
                            taxLabel: value,
                          }))
                        }
                        value={marketForm.taxLabel}
                      />
                    </div>
                    <fieldset className="grid gap-3 rounded-[12px] border border-[rgb(16_20_15_/_10%)] bg-[#fffdf7] p-4">
                      <legend className="px-1 text-sm font-semibold text-[var(--ink)]">
                        Allowed payment providers
                      </legend>
                      {selectedMarketProfile?.paymentProviders.length ? (
                        <div className="flex flex-wrap gap-3">
                          {selectedMarketProfile.paymentProviders.map(
                            (provider) => (
                              <label
                                className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-[9px] border border-[rgb(16_20_15_/_10%)] bg-[#fffaf0] px-3 text-sm font-semibold text-[var(--ink)]"
                                key={provider}
                              >
                                <input
                                  checked={marketForm.enabledPaymentProviders.includes(
                                    provider,
                                  )}
                                  onChange={(event) =>
                                    setMarketForm((current) => ({
                                      ...current,
                                      enabledPaymentProviders: event.target
                                        .checked
                                        ? [
                                            ...current.enabledPaymentProviders,
                                            provider,
                                          ]
                                        : current.enabledPaymentProviders.filter(
                                            (item) => item !== provider,
                                          ),
                                    }))
                                  }
                                  type="checkbox"
                                />
                                {humanize(provider)}
                              </label>
                            ),
                          )}
                        </div>
                      ) : (
                        <p className="m-0 text-sm text-[var(--muted)]">
                          No providers are listed for this market profile.
                        </p>
                      )}
                      <p className="m-0 text-xs leading-relaxed text-[var(--muted)]">
                        Select the payment providers your workspace can use. A
                        provider must also be connected before accepting
                        payments.
                      </p>
                    </fieldset>
                  </div>
                </PanelShell>
              ) : null}

              {activePanel === "numbering" ? (
                <PanelShell
                  kicker="Document numbering"
                  title="References issued by Ordra"
                >
                  <p className="m-0 text-sm leading-relaxed text-[var(--muted)]">
                    Each document type has its own numbering. Changes apply to
                    new records only; existing references stay the same. Some
                    numbers may be skipped to avoid duplicates.
                  </p>
                  <div className="mt-5 grid gap-3">
                    {data.documentSequences.map((item) => {
                      const draft = numberingForms[item.documentType];
                      return (
                        <section
                          className="rounded-[12px] border border-[rgb(16_20_15_/_10%)] bg-[#fffdf7] p-4"
                          key={item.documentType}
                        >
                          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
                            <h3 className="m-0 text-base font-semibold">
                              {humanize(item.documentType)}
                            </h3>
                            <span className="text-xs text-[var(--muted)]">
                              Next reference:{" "}
                              <strong className="text-[var(--ink)]">
                                {item.nextReference}
                              </strong>
                            </span>
                          </div>
                          <div className="grid grid-cols-3 items-end gap-3 max-[850px]:grid-cols-2 max-[520px]:grid-cols-1">
                            <FormField
                              label="Prefix"
                              value={draft?.prefix ?? item.prefix}
                              onChange={(value) =>
                                setNumberingForms((current) => ({
                                  ...current,
                                  [item.documentType]: {
                                    ...current[item.documentType],
                                    prefix: value,
                                  },
                                }))
                              }
                            />
                            <FormField
                              label="Digits"
                              value={draft?.padding ?? String(item.padding)}
                              onChange={(value) =>
                                setNumberingForms((current) => ({
                                  ...current,
                                  [item.documentType]: {
                                    ...current[item.documentType],
                                    padding: value,
                                  },
                                }))
                              }
                            />
                            <FormField
                              label="Next number"
                              value={draft?.nextValue ?? String(item.nextValue)}
                              onChange={(value) =>
                                setNumberingForms((current) => ({
                                  ...current,
                                  [item.documentType]: {
                                    ...current[item.documentType],
                                    nextValue: value,
                                  },
                                }))
                              }
                            />
                            <button
                              className="min-h-10 rounded-md bg-[var(--green-dark)] px-4 text-sm font-semibold text-white disabled:opacity-60"
                              disabled={
                                workflow.blocked || formState !== "idle"
                              }
                              onClick={() => void saveDocumentSequence(item)}
                              type="button"
                            >
                              Save
                            </button>
                          </div>
                        </section>
                      );
                    })}
                  </div>
                </PanelShell>
              ) : null}

              {activePanel === "structure" ? (
                <PanelShell
                  kicker={view.structureMeta}
                  title="Branches and warehouses"
                >
                  <div className="grid gap-4">
                    <details
                      className={s.editor}
                      open={
                        editingStructure?.kind === "Branch" ? true : undefined
                      }
                    >
                      <summary>
                        {editingStructure?.kind === "Branch"
                          ? "Edit branch"
                          : "Add a branch"}
                        <span aria-hidden="true">＋</span>
                      </summary>
                      <div className={s.editorBody}>
                        <div className="grid grid-cols-2 gap-3 max-[560px]:grid-cols-1">
                          <FormField
                            label="Branch code"
                            onChange={(value) =>
                              setStructureForm((current) => ({
                                ...current,
                                branchCode: value,
                              }))
                            }
                            value={structureForm.branchCode}
                          />
                          <FormField
                            label="Branch name"
                            onChange={(value) =>
                              setStructureForm((current) => ({
                                ...current,
                                branchName: value,
                              }))
                            }
                            value={structureForm.branchName}
                          />
                        </div>
                        <button
                          className="inline-flex min-h-10 cursor-pointer items-center justify-center gap-2 self-end rounded-md bg-[var(--green-dark)] px-4 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
                          disabled={
                            workflow.blocked ||
                            formState !== "idle" ||
                            !view.canManageTenantStructure ||
                            (editingStructure !== null &&
                              editingStructure.kind !== "Branch") ||
                            !structureForm.branchCode.trim() ||
                            !structureForm.branchName.trim()
                          }
                          onClick={saveBranch}
                          type="button"
                        >
                          {editingStructure?.kind === "Branch" ? (
                            <Save size={16} aria-hidden="true" />
                          ) : (
                            <Plus size={16} aria-hidden="true" />
                          )}
                          {formState === "creating-branch" ||
                          formState === "updating-branch"
                            ? "Saving"
                            : editingStructure?.kind === "Branch"
                              ? "Save branch"
                              : "Add branch"}
                        </button>
                      </div>
                    </details>

                    <details
                      className={s.editor}
                      open={
                        editingStructure?.kind === "Warehouse"
                          ? true
                          : undefined
                      }
                    >
                      <summary>
                        {editingStructure?.kind === "Warehouse"
                          ? "Edit warehouse"
                          : "Add a warehouse"}
                        <span aria-hidden="true">＋</span>
                      </summary>
                      <div className={s.editorBody}>
                        <div className="grid grid-cols-3 gap-3 max-[780px]:grid-cols-1">
                          <FormField
                            label="Warehouse code"
                            onChange={(value) =>
                              setStructureForm((current) => ({
                                ...current,
                                warehouseCode: value,
                              }))
                            }
                            value={structureForm.warehouseCode}
                          />
                          <FormField
                            label="Warehouse name"
                            onChange={(value) =>
                              setStructureForm((current) => ({
                                ...current,
                                warehouseName: value,
                              }))
                            }
                            value={structureForm.warehouseName}
                          />
                          <FormSelect
                            label="Branch"
                            onChange={(value) =>
                              setStructureForm((current) => ({
                                ...current,
                                warehouseBranchId: value,
                              }))
                            }
                            options={view.branchOptions}
                            value={structureForm.warehouseBranchId}
                          />
                        </div>
                        <button
                          className="inline-flex min-h-10 cursor-pointer items-center justify-center gap-2 self-end rounded-md bg-[var(--green-dark)] px-4 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
                          disabled={
                            workflow.blocked ||
                            formState !== "idle" ||
                            !view.canManageTenantStructure ||
                            (editingStructure !== null &&
                              editingStructure.kind !== "Warehouse") ||
                            !structureForm.warehouseCode.trim() ||
                            !structureForm.warehouseName.trim()
                          }
                          onClick={saveWarehouse}
                          type="button"
                        >
                          {editingStructure?.kind === "Warehouse" ? (
                            <Save size={16} aria-hidden="true" />
                          ) : (
                            <Plus size={16} aria-hidden="true" />
                          )}
                          {formState === "creating-warehouse" ||
                          formState === "updating-warehouse"
                            ? "Saving"
                            : editingStructure?.kind === "Warehouse"
                              ? "Save warehouse"
                              : "Add warehouse"}
                        </button>
                      </div>
                    </details>

                    {editingStructure ? (
                      <button
                        className="w-fit min-h-9 cursor-pointer rounded-md border border-[rgb(16_20_15_/_10%)] bg-[#fffdf7] px-3 text-xs font-bold text-[var(--muted)] disabled:cursor-not-allowed disabled:opacity-60"
                        disabled={workflow.blocked || formState !== "idle"}
                        onClick={resetStructureForm}
                        type="button"
                      >
                        Cancel edit
                      </button>
                    ) : null}

                    <div className="grid gap-2">
                      {view.structureRows.length > 0 ? (
                        view.structureRows.map((row) => (
                          <div
                            className="grid grid-cols-[minmax(145px,0.34fr)_minmax(0,1fr)_auto_auto] items-center gap-3 rounded-[12px] border border-[rgb(16_20_15_/_8%)] bg-[#fffdf7] px-4 py-3 text-sm max-[820px]:grid-cols-1"
                            key={`${row.kind}-${row.id}`}
                          >
                            <div>
                              <strong className="block">{row.code}</strong>
                              <span className="text-[var(--muted)]">
                                {row.kind}
                              </span>
                            </div>
                            <div>
                              <strong className="block font-semibold">
                                {row.name}
                              </strong>
                              <span className="text-[var(--muted)]">
                                {row.detail}
                              </span>
                            </div>
                            <StatusPill state={row.state} />
                            <div className="flex flex-wrap justify-end gap-2 max-[820px]:justify-start">
                              <button
                                className="min-h-8 cursor-pointer rounded-md border border-[rgb(16_20_15_/_10%)] bg-[#fffaf0] px-3 text-xs font-bold text-[var(--green-dark)] disabled:cursor-not-allowed disabled:opacity-55"
                                disabled={
                                  workflow.blocked ||
                                  formState !== "idle" ||
                                  !view.canManageTenantStructure
                                }
                                onClick={() => editStructureRow(row)}
                                type="button"
                              >
                                Edit
                              </button>
                              {row.state === "Active" ? (
                                <button
                                  className="min-h-8 cursor-pointer rounded-md border border-[rgb(185_108_0_/_20%)] bg-[rgb(185_108_0_/_8%)] px-3 text-xs font-bold text-[var(--amber-text)] disabled:cursor-not-allowed disabled:opacity-55"
                                  disabled={
                                    workflow.blocked ||
                                    formState !== "idle" ||
                                    !view.canManageTenantStructure
                                  }
                                  onClick={() => deactivateStructureRow(row)}
                                  type="button"
                                >
                                  Deactivate
                                </button>
                              ) : null}
                            </div>
                          </div>
                        ))
                      ) : (
                        <EmptyState message="Branches and warehouses will appear after structure setup." />
                      )}
                    </div>
                  </div>
                </PanelShell>
              ) : null}

              {activePanel === "finance" ? (
                <FinanceSetupPanel
                  addStandardAccounts={addStandardAccounts}
                  createBankAccount={createBankAccount}
                  createChartAccount={createChartAccount}
                  createTaxCode={createTaxCode}
                  toggleTaxCode={toggleTaxCode}
                  financeSetupForm={financeSetupForm}
                  formState={
                    workflow.blocked && formState === "idle"
                      ? "refresh-required"
                      : formState
                  }
                  postingSelections={postingSelections}
                  savePostingAccount={savePostingAccount}
                  setFinanceSetupForm={setFinanceSetupForm}
                  setPostingSelections={setPostingSelections}
                  view={view}
                />
              ) : null}

              {activePanel === "documents" ? (
                <DocumentsPanel
                  prepareDocumentDownload={prepareDocumentDownload}
                  documentLinks={documentLinks}
                  documentActionId={documentActionId}
                  archiveDocumentTemplate={archiveDocumentTemplate}
                  documentRenderForm={documentRenderForm}
                  documentTemplateForm={documentTemplateForm}
                  editDocumentTemplate={editDocumentTemplate}
                  editingTemplateId={editingTemplateId}
                  formState={
                    workflow.blocked && formState === "idle"
                      ? "refresh-required"
                      : formState
                  }
                  requestDocumentRender={requestDocumentRender}
                  resetDocumentTemplateForm={resetDocumentTemplateForm}
                  saveDocumentTemplate={saveDocumentTemplate}
                  setDocumentRenderForm={setDocumentRenderForm}
                  setDocumentTemplateForm={setDocumentTemplateForm}
                  view={view}
                />
              ) : null}

              {activePanel === "operations" ? (
                <OperationsPanel
                  createSupportAccessGrant={createSupportAccessGrant}
                  exportActionId={exportActionId}
                  exportJobs={data.exportJobs}
                  exportJobsPage={data.exportJobsPage}
                  exportLinks={exportLinks}
                  formState={
                    workflow.blocked && formState === "idle"
                      ? "refresh-required"
                      : formState
                  }
                  prepareExportDownload={prepareExportDownload}
                  refreshExportJobs={refreshExportJobs}
                  requestTenantExport={requestTenantExport}
                  requestExportAgain={requestExportAgain}
                  retentionForm={retentionForm}
                  revokeSupportAccessGrant={revokeSupportAccessGrant}
                  saveRetentionPolicy={saveRetentionPolicy}
                  setRetentionForm={setRetentionForm}
                  setSupportAccessForm={setSupportAccessForm}
                  setTenantExportForm={setTenantExportForm}
                  supportAccessForm={supportAccessForm}
                  tenantExportForm={tenantExportForm}
                  view={view}
                />
              ) : null}

              {activePanel === "communications" ? (
                <CommunicationsPanel
                  emailDispatchForm={emailDispatchForm}
                  formState={
                    workflow.blocked && formState === "idle"
                      ? "refresh-required"
                      : formState
                  }
                  markAllNotificationsRead={markAllNotificationsRead}
                  markNotificationRead={markNotificationRead}
                  notificationPreferenceForm={notificationPreferenceForm}
                  requestEmailDispatch={requestEmailDispatch}
                  saveNotificationPreference={saveNotificationPreference}
                  setEmailDispatchForm={setEmailDispatchForm}
                  setNotificationPreferenceForm={setNotificationPreferenceForm}
                  view={view}
                />
              ) : null}

              {activePanel === "billing" ? (
                <BillingPanel
                  createPaymentLink={createPaymentLink}
                  formState={
                    workflow.blocked && formState === "idle"
                      ? "refresh-required"
                      : formState
                  }
                  verifyInvoicePayment={verifyInvoicePayment}
                  view={view}
                />
              ) : null}

              {activePanel === "access" ? (
                <AccessPanel
                  activateMember={activateMember}
                  assignMemberRole={assignMemberRole}
                  createRole={createRole}
                  disableMember={disableMember}
                  formState={
                    workflow.blocked && formState === "idle"
                      ? "refresh-required"
                      : formState
                  }
                  grantRolePermission={grantRolePermission}
                  inviteForm={inviteForm}
                  inviteMember={inviteMember}
                  removeMemberRole={removeMemberRole}
                  permissionGrantForm={permissionGrantForm}
                  roleForm={roleForm}
                  roleAssignmentForm={roleAssignmentForm}
                  revokeRolePermission={revokeRolePermission}
                  setInviteForm={setInviteForm}
                  setPermissionGrantForm={setPermissionGrantForm}
                  setRoleForm={setRoleForm}
                  setRoleAssignmentForm={setRoleAssignmentForm}
                  view={view}
                />
              ) : null}

              {activePanel === "audit" ? <AuditPanel /> : null}

              {activePanel === "health" ? (
                <div className="grid grid-cols-2 gap-4 max-[1120px]:grid-cols-1">
                  <HealthPanel title="System health" rows={view.healthRows} />
                  <HealthPanel title="Work in progress" rows={view.queueRows} />
                </div>
              ) : null}
            </>
          )}
        </div>
      </section>
    </AppShell>
  );
}

type AuditFilters = { action: string; entityType: string; entityId: string };

const emptyAuditFilters: AuditFilters = {
  action: "",
  entityType: "",
  entityId: "",
};

function AuditPanel() {
  const [draft, setDraft] = useState<AuditFilters>(emptyAuditFilters);
  const [filters, setFilters] = useState<AuditFilters>(emptyAuditFilters);
  const [page, setPage] = useState(1);
  const [reload, setReload] = useState(0);
  const [result, setResult] = useState<PaginatedAuditEvents | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    const session = readSession();

    if (!session) {
      Promise.resolve().then(() => {
        if (!controller.signal.aborted) {
          setError("Sign in to view audit history.");
          setLoading(false);
        }
      });
      return () => controller.abort();
    }

    ordraApi
      .auditEvents(
        session.accessToken,
        { page, pageSize: 25, ...filters },
        controller.signal,
      )
      .then((events) => {
        if (controller.signal.aborted) return;
        setResult(events);
        setError("");
        setLoading(false);
      })
      .catch((cause) => {
        if (controller.signal.aborted) return;
        setResult(null);
        setError(errorMessage(cause, "Audit history could not be loaded."));
        setLoading(false);
      });

    return () => controller.abort();
  }, [filters, page, reload]);

  function applyFilters(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setResult(null);
    setPage(1);
    setFilters({
      action: draft.action.trim(),
      entityType: draft.entityType.trim(),
      entityId: draft.entityId.trim(),
    });
  }

  function clearFilters() {
    setDraft(emptyAuditFilters);
    setLoading(true);
    setResult(null);
    setPage(1);
    setFilters({ ...emptyAuditFilters });
  }

  function movePage(nextPage: number) {
    setLoading(true);
    setResult(null);
    setPage(nextPage);
  }

  return (
    <PanelShell kicker="Workspace activity" title="Audit history">
      <div className="grid gap-4">
        <p className="m-0 text-sm leading-[1.5] text-[var(--muted)]">
          Review who changed your workspace and when. Advanced filters match
          exact action and record keys.
        </p>
        <form
          className="grid grid-cols-[repeat(3,minmax(0,1fr))_auto_auto] items-end gap-3 max-[1100px]:grid-cols-2 max-[640px]:grid-cols-1"
          onSubmit={applyFilters}
        >
          <FormSelect
            label="Activity"
            options={[
              { label: "All activities", value: "" },
              ...Array.from(
                new Set([
                  "SESSION_CREATED",
                  "SESSION_REVOKED",
                  "OWNER_INVITATION_ACCEPTED",
                  "TENANT_PROVISIONED",
                  ...(result?.items.map((item) => item.action) ?? []),
                  ...(draft.action ? [draft.action] : []),
                ]),
              ).map((value) => ({ label: auditActionLabel(value), value })),
            ]}
            value={draft.action}
            onChange={(value) =>
              setDraft((current) => ({ ...current, action: value }))
            }
          />
          <FormSelect
            label="Record type"
            options={[
              { label: "All record types", value: "" },
              ...Array.from(
                new Set([
                  "Session",
                  "AccessRequest",
                  "Tenant",
                  ...(result?.items.map((item) => item.entityType) ?? []),
                  ...(draft.entityType ? [draft.entityType] : []),
                ]),
              ).map((value) => ({
                label: humanize(value.replace(/([a-z])([A-Z])/g, "$1 $2")),
                value,
              })),
            ]}
            value={draft.entityType}
            onChange={(value) =>
              setDraft((current) => ({ ...current, entityType: value }))
            }
          />
          <FormField
            label="Record ID (optional)"
            value={draft.entityId}
            onChange={(value) =>
              setDraft((current) => ({ ...current, entityId: value }))
            }
          />
          <button
            className="min-h-10 rounded-md bg-[var(--green-dark)] px-4 text-sm font-semibold text-white"
            type="submit"
          >
            Filter
          </button>
          <button
            className="min-h-10 rounded-md border border-[rgb(16_20_15_/_12%)] bg-[#fffdf7] px-4 text-sm font-semibold text-[var(--green-dark)]"
            onClick={clearFilters}
            type="button"
          >
            Clear
          </button>
        </form>

        {loading ? (
          <div
            className="rounded-[12px] border border-[rgb(16_20_15_/_8%)] bg-[#fffdf7] px-4 py-8 text-center text-sm text-[var(--muted)]"
            role="status"
          >
            Loading audit history…
          </div>
        ) : null}
        {!loading && error ? (
          <AppEmptyState
            title="Audit history unavailable"
            message={error}
            action={
              <button
                className="min-h-10 rounded-md bg-[var(--green-dark)] px-4 text-sm font-semibold text-white"
                onClick={() => {
                  setLoading(true);
                  setReload((current) => current + 1);
                }}
                type="button"
              >
                Retry loading
              </button>
            }
          />
        ) : null}
        {!loading && !error && result ? (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-[var(--muted)]">
              <span>
                {result.total} recorded{" "}
                {result.total === 1 ? "event" : "events"}
              </span>
              <button
                className="min-h-9 rounded-md border border-[rgb(16_20_15_/_12%)] bg-[#fffdf7] px-3 font-semibold text-[var(--green-dark)]"
                onClick={() => {
                  setLoading(true);
                  setReload((current) => current + 1);
                }}
                type="button"
              >
                Refresh
              </button>
            </div>
            {result.items.length === 0 ? (
              <EmptyState message="No audit events match these filters." />
            ) : (
              <ol className="m-0 grid list-none gap-2 p-0">
                {result.items.map((event) => (
                  <li
                    className="grid grid-cols-[minmax(0,1fr)_auto] gap-4 rounded-[12px] border border-[rgb(16_20_15_/_8%)] bg-[#fffdf7] p-4 max-[760px]:grid-cols-1"
                    key={event.id}
                  >
                    <div className="min-w-0">
                      <strong className="block break-words text-sm text-[var(--ink)]">
                        {auditActionLabel(event.action)}
                      </strong>
                      <span className="mt-1 block break-all text-sm text-[var(--muted)]">
                        {event.entityType}
                        {event.entityId ? ` / ${event.entityId}` : ""}
                      </span>
                      <span className="mt-2 block break-words text-xs text-[var(--muted)]">
                        By{" "}
                        {event.actor?.displayName ??
                          "System or unavailable actor"}
                        {event.actor?.email ? ` (${event.actor.email})` : ""}
                        {event.userId ? ` · ID ${event.userId}` : ""}
                      </span>
                    </div>
                    <time
                      className="text-xs font-semibold text-[var(--muted)]"
                      dateTime={event.createdAt}
                    >
                      {formatAuditTimestamp(event.createdAt)}
                    </time>
                  </li>
                ))}
              </ol>
            )}
            <div className="flex flex-wrap items-center justify-end gap-3 text-sm">
              <span className="text-[var(--muted)]">
                Page {result.page} of {Math.max(1, result.totalPages)}
              </span>
              <button
                className="min-h-10 rounded-md border border-[rgb(16_20_15_/_12%)] bg-[#fffdf7] px-4 font-semibold text-[var(--green-dark)] disabled:opacity-50"
                disabled={result.page <= 1}
                onClick={() => movePage(result.page - 1)}
                type="button"
              >
                Previous
              </button>
              <button
                className="min-h-10 rounded-md border border-[rgb(16_20_15_/_12%)] bg-[#fffdf7] px-4 font-semibold text-[var(--green-dark)] disabled:opacity-50"
                disabled={result.page >= result.totalPages}
                onClick={() => movePage(result.page + 1)}
                type="button"
              >
                Next
              </button>
            </div>
          </>
        ) : null}
      </div>
    </PanelShell>
  );
}

function formatAuditTimestamp(value: string) {
  return new Intl.DateTimeFormat(undefined, {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "UTC",
    timeZoneName: "short",
  }).format(new Date(value));
}

function WorkspacePanel({
  view,
}: {
  view: ReturnType<typeof buildSettingsView>;
}) {
  return (
    <PanelShell kicker="Workspace" title="Business overview">
      <div className="grid grid-cols-[minmax(0,0.52fr)_minmax(0,0.48fr)] gap-4 max-[980px]:grid-cols-1">
        <SettingGroup title="Workspace details">
          {view.workspaceRows
            .filter((row) => row.label !== "Work in progress")
            .map((row) => (
              <SettingRow
                detail={row.detail}
                key={row.label}
                label={
                  row.label === "Tenant status" ? "Workspace status" : row.label
                }
                value={row.value}
              />
            ))}
        </SettingGroup>

        {view.setupRows.length > 0 ? (
          <div className="rounded-[12px] border border-[rgb(16_20_15_/_8%)] bg-[#fffdf7] p-4">
            <h3 className={`${displayFont} m-0 text-[1.05rem] font-[520]`}>
              Workspace setup
            </h3>
            <div className="mt-3 grid gap-2">
              {view.setupRows.map((row) => (
                <div
                  className="grid grid-cols-[24px_minmax(0,1fr)_auto] items-center gap-3 border-t border-[rgb(16_20_15_/_7%)] py-3 first:border-t-0"
                  key={row.label}
                >
                  <CheckCircle2
                    className={
                      row.done
                        ? "text-[var(--green-dark)]"
                        : "text-[var(--muted)]"
                    }
                    size={18}
                    aria-hidden="true"
                  />
                  <div>
                    <strong className="block text-sm">{row.label}</strong>
                    <span className="text-sm text-[var(--muted)]">
                      {row.detail}
                    </span>
                  </div>
                  <StatusPill state={row.done ? "Active" : "Pending"} />
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </div>

      <details className={s.editor}>
        <summary>
          Your current session<span aria-hidden="true">＋</span>
        </summary>
        <div className={s.editorBody}>
          <div className="rounded-[12px] border border-[rgb(16_20_15_/_8%)] bg-[var(--green-dark)] p-4 text-white">
            <h3 className={`${displayFont} m-0 text-[1.05rem] font-[520]`}>
              Your current session
            </h3>
            <div className="mt-3 grid gap-2">
              {view.accessRows.map((row) => (
                <div
                  className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-[10px] border border-white/10 bg-white/[0.06] p-3 text-sm"
                  key={row.label}
                >
                  <div>
                    <strong className="block">{row.label}</strong>
                    <span className="text-[rgb(255_246_223_/_70%)]">
                      {row.detail}
                    </span>
                  </div>
                  <strong>{row.value}</strong>
                </div>
              ))}
            </div>
          </div>
        </div>
      </details>
    </PanelShell>
  );
}

function AccessPanel({
  activateMember,
  assignMemberRole,
  createRole,
  disableMember,
  formState,
  grantRolePermission,
  inviteForm,
  inviteMember,
  removeMemberRole,
  permissionGrantForm,
  roleForm,
  roleAssignmentForm,
  revokeRolePermission,
  setInviteForm,
  setPermissionGrantForm,
  setRoleForm,
  setRoleAssignmentForm,
  view,
}: {
  activateMember: (membershipId: string) => void;
  assignMemberRole: () => void;
  createRole: () => void;
  disableMember: (membershipId: string) => void;
  formState: string;
  grantRolePermission: () => void;
  inviteForm: InviteForm;
  inviteMember: () => void;
  removeMemberRole: (membershipId: string, roleId: string) => void;
  permissionGrantForm: PermissionGrantForm;
  roleForm: RoleForm;
  roleAssignmentForm: RoleAssignmentForm;
  revokeRolePermission: (roleId: string, permissionKey: string) => void;
  setInviteForm: Dispatch<SetStateAction<InviteForm>>;
  setPermissionGrantForm: Dispatch<SetStateAction<PermissionGrantForm>>;
  setRoleForm: Dispatch<SetStateAction<RoleForm>>;
  setRoleAssignmentForm: Dispatch<SetStateAction<RoleAssignmentForm>>;
  view: ReturnType<typeof buildSettingsView>;
}) {
  return (
    <PanelShell
      action={<StatusPill state="Access management" />}
      kicker="Roles & access"
      title="Team & permissions"
    >
      <div className="grid gap-4">
        {view.canManageMembers ? (
          <details className={s.editor}>
            <summary>
              Invite member<span aria-hidden="true">＋</span>
            </summary>
            <div className={s.editorBody}>
              <div className="mb-4 grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3 max-[760px]:grid-cols-1">
                <h3 className={`${displayFont} m-0 text-[1.05rem] font-[520]`}>
                  Invite member
                </h3>
                <button
                  className="inline-flex min-h-10 cursor-pointer items-center justify-center gap-2 rounded-md bg-[var(--green-dark)] px-4 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
                  disabled={
                    formState !== "idle" ||
                    !view.canManageMembers ||
                    !inviteForm.email.trim() ||
                    !inviteForm.displayName.trim() ||
                    (view.canReadRoles && !inviteForm.roleId)
                  }
                  onClick={inviteMember}
                  type="button"
                >
                  <Plus size={16} aria-hidden="true" />
                  {formState === "inviting-member"
                    ? "Inviting"
                    : "Invite member"}
                </button>
              </div>
              <div className="grid grid-cols-2 gap-3 max-[1180px]:grid-cols-2 max-[720px]:grid-cols-1">
                <FormField
                  label="Name"
                  onChange={(value) =>
                    setInviteForm((current) => ({
                      ...current,
                      displayName: value,
                    }))
                  }
                  value={inviteForm.displayName}
                />
                <FormField
                  label="Email"
                  onChange={(value) =>
                    setInviteForm((current) => ({ ...current, email: value }))
                  }
                  value={inviteForm.email}
                />
                {view.canReadRoles ? (
                  <FormSelect
                    label="Role"
                    onChange={(value) =>
                      setInviteForm((current) => ({
                        ...current,
                        roleId: value,
                      }))
                    }
                    options={[
                      { label: "Choose a role", value: "" },
                      ...view.roleOptions,
                    ]}
                    value={inviteForm.roleId}
                  />
                ) : null}
                <FormSelect
                  label="Branch"
                  onChange={(value) =>
                    setInviteForm((current) => ({
                      ...current,
                      branchId: value,
                    }))
                  }
                  options={view.branchOptionsWithAny}
                  value={inviteForm.branchId}
                />
                <FormSelect
                  label="Warehouse"
                  onChange={(value) =>
                    setInviteForm((current) => ({
                      ...current,
                      warehouseId: value,
                    }))
                  }
                  options={view.warehouseOptionsWithAny}
                  value={inviteForm.warehouseId}
                />
              </div>
            </div>
          </details>
        ) : null}

        {view.canManageMembers && view.canReadRoles ? (
          <details className={s.editor}>
            <summary>
              Assign role<span aria-hidden="true">＋</span>
            </summary>
            <div className={s.editorBody}>
              <div className="mb-4 grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3 max-[760px]:grid-cols-1">
                <h3 className={`${displayFont} m-0 text-[1.05rem] font-[520]`}>
                  Assign role
                </h3>
                <button
                  className="inline-flex min-h-10 cursor-pointer items-center justify-center gap-2 rounded-md bg-[var(--green-dark)] px-4 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
                  disabled={
                    formState !== "idle" ||
                    !view.canManageMembers ||
                    !roleAssignmentForm.membershipId ||
                    !roleAssignmentForm.roleId
                  }
                  onClick={assignMemberRole}
                  type="button"
                >
                  <KeyRound size={16} aria-hidden="true" />
                  {formState === "assigning-role" ? "Assigning" : "Assign role"}
                </button>
              </div>
              <div className="grid grid-cols-2 gap-3 max-[760px]:grid-cols-1">
                <FormSelect
                  label="Member"
                  onChange={(value) =>
                    setRoleAssignmentForm((current) => ({
                      ...current,
                      membershipId: value,
                    }))
                  }
                  options={view.memberOptions}
                  value={roleAssignmentForm.membershipId}
                />
                <FormSelect
                  label="Role"
                  onChange={(value) =>
                    setRoleAssignmentForm((current) => ({
                      ...current,
                      roleId: value,
                    }))
                  }
                  options={view.roleOptions}
                  value={roleAssignmentForm.roleId}
                />
              </div>
            </div>
          </details>
        ) : null}

        {view.canManageRoles ? (
          <details className={s.editor}>
            <summary>
              Create role<span aria-hidden="true">＋</span>
            </summary>
            <div className={s.editorBody}>
              <div className="mb-4 grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3 max-[760px]:grid-cols-1">
                <h3 className={`${displayFont} m-0 text-[1.05rem] font-[520]`}>
                  Create role
                </h3>
                <button
                  className="inline-flex min-h-10 cursor-pointer items-center justify-center gap-2 rounded-md bg-[var(--green-dark)] px-4 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
                  disabled={
                    formState !== "idle" ||
                    !view.canManageRoles ||
                    !roleForm.name.trim()
                  }
                  onClick={createRole}
                  type="button"
                >
                  <Plus size={16} aria-hidden="true" />
                  {formState === "creating-role" ? "Creating" : "Create role"}
                </button>
              </div>
              <div className="grid grid-cols-2 gap-3 max-[920px]:grid-cols-1">
                <FormField
                  label="Role name"
                  onChange={(value) =>
                    setRoleForm((current) => ({ ...current, name: value }))
                  }
                  value={roleForm.name}
                />
                <FormField
                  label="Description"
                  onChange={(value) =>
                    setRoleForm((current) => ({
                      ...current,
                      description: value,
                    }))
                  }
                  value={roleForm.description}
                />
                {view.canReadRoles ? (
                  <FormSelect
                    label="First permission"
                    onChange={(value) =>
                      setRoleForm((current) => ({
                        ...current,
                        permissionKey: value,
                      }))
                    }
                    options={view.permissionOptionsWithBlank}
                    value={roleForm.permissionKey}
                  />
                ) : null}
              </div>
            </div>
          </details>
        ) : null}

        {view.canManageRoles && view.canReadRoles ? (
          <details className={s.editor}>
            <summary>
              Grant permission<span aria-hidden="true">＋</span>
            </summary>
            <div className={s.editorBody}>
              <div className="mb-4 grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3 max-[760px]:grid-cols-1">
                <h3 className={`${displayFont} m-0 text-[1.05rem] font-[520]`}>
                  Grant permission
                </h3>
                <button
                  className="inline-flex min-h-10 cursor-pointer items-center justify-center gap-2 rounded-md bg-[var(--green-dark)] px-4 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
                  disabled={
                    formState !== "idle" ||
                    !view.canManageRoles ||
                    !permissionGrantForm.roleId ||
                    !permissionGrantForm.permissionKey
                  }
                  onClick={grantRolePermission}
                  type="button"
                >
                  <KeyRound size={16} aria-hidden="true" />
                  {formState === "granting-permission"
                    ? "Granting"
                    : "Grant permission"}
                </button>
              </div>
              <div className="grid grid-cols-2 gap-3 max-[760px]:grid-cols-1">
                <FormSelect
                  label="Role"
                  onChange={(value) =>
                    setPermissionGrantForm((current) => ({
                      ...current,
                      roleId: value,
                    }))
                  }
                  options={view.roleOptions}
                  value={permissionGrantForm.roleId}
                />
                <FormSelect
                  label="Permission"
                  onChange={(value) =>
                    setPermissionGrantForm((current) => ({
                      ...current,
                      permissionKey: value,
                    }))
                  }
                  options={view.permissionOptions}
                  value={permissionGrantForm.permissionKey}
                />
              </div>
            </div>
          </details>
        ) : null}

        {view.canManageMembers ? (
          <article className="rounded-[12px] border border-[rgb(16_20_15_/_8%)] bg-[#fffdf7] p-4">
            <h3 className={`${displayFont} m-0 text-[1.05rem] font-[520]`}>
              Members
            </h3>
            <div className="mt-3 grid gap-2">
              {view.memberRows.length > 0 ? (
                view.memberRows.map((member) => (
                  <div
                    className="grid grid-cols-[minmax(180px,0.32fr)_minmax(0,1fr)_auto_auto] items-center gap-3 rounded-[10px] border border-[rgb(16_20_15_/_8%)] bg-[#fffaf0] px-3 py-3 text-sm max-[920px]:grid-cols-1"
                    key={member.id}
                  >
                    <div>
                      <strong className="block">{member.name}</strong>
                      <span className="text-[var(--muted)]">
                        {member.email}
                      </span>
                    </div>
                    <div className="grid gap-2">
                      <span className="text-[var(--muted)]">
                        {member.detail}
                      </span>
                      <div className="flex flex-wrap gap-2">
                        {member.roles.length > 0 ? (
                          member.roles.map((role) => (
                            <span
                              className="inline-flex items-center gap-2 rounded-full border border-[rgb(16_20_15_/_8%)] bg-[#fffdf7] px-2.5 py-1 text-xs font-semibold text-[var(--muted)]"
                              key={role.id}
                            >
                              {role.name}
                              {!member.isCurrent || member.roles.length > 1 ? (
                                <button
                                  className="cursor-pointer border-0 bg-transparent p-0 text-[var(--amber-text)]"
                                  disabled={
                                    formState !== "idle" ||
                                    !view.canManageMembers
                                  }
                                  onClick={() =>
                                    removeMemberRole(member.id, role.id)
                                  }
                                  title={`Remove ${role.name}`}
                                  type="button"
                                >
                                  Remove
                                </button>
                              ) : null}
                            </span>
                          ))
                        ) : (
                          <span className="text-xs font-semibold text-[var(--amber-text)]">
                            No role assigned
                          </span>
                        )}
                      </div>
                    </div>
                    <StatusPill state={member.status} />
                    <div className="flex justify-end gap-2 max-[920px]:justify-start">
                      {member.status === "DISABLED" ||
                      member.status === "INVITED" ? (
                        <button
                          className="min-h-9 cursor-pointer rounded-md border border-[rgb(16_20_15_/_10%)] bg-[#fffdf7] px-3 text-xs font-bold text-[var(--green-dark)] disabled:cursor-not-allowed disabled:opacity-60"
                          disabled={
                            formState !== "idle" || !view.canManageMembers
                          }
                          onClick={() => activateMember(member.id)}
                          type="button"
                        >
                          {member.status === "INVITED" || member.needsInvitation
                            ? "Resend invitation"
                            : "Activate"}
                        </button>
                      ) : (
                        <button
                          className="min-h-9 cursor-pointer rounded-md border border-[rgb(185_108_0_/_18%)] bg-[rgb(185_108_0_/_8%)] px-3 text-xs font-bold text-[var(--amber-text)] disabled:cursor-not-allowed disabled:opacity-60"
                          disabled={
                            formState !== "idle" ||
                            !view.canManageMembers ||
                            member.isCurrent
                          }
                          onClick={() => disableMember(member.id)}
                          type="button"
                        >
                          Disable
                        </button>
                      )}
                    </div>
                  </div>
                ))
              ) : (
                <EmptyState message="No team members to show yet. Invite someone to get started." />
              )}
            </div>
          </article>
        ) : null}

        <div className="grid grid-cols-[minmax(0,0.46fr)_minmax(0,0.54fr)] gap-4 max-[1040px]:grid-cols-1">
          {view.canReadRoles ? (
            <SettingGroup title="Roles">
              {view.roleRows.length > 0 ? (
                view.roleRows.map((role) => (
                  <div
                    className="border-t border-[rgb(16_20_15_/_7%)] py-3 first:border-t-0"
                    key={role.id}
                  >
                    <div className="mb-2 grid grid-cols-[minmax(0,1fr)_auto] gap-3">
                      <div>
                        <strong className="block text-sm">{role.name}</strong>
                        <span className="text-sm text-[var(--muted)]">
                          {role.detail}
                        </span>
                      </div>
                      <StatusPill state={role.kind} />
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {role.permissions.length > 0 ? (
                        role.permissions.map((permission) => (
                          <span
                            className="inline-flex items-center gap-2 rounded-full border border-[rgb(16_20_15_/_8%)] bg-[#fffdf7] px-2.5 py-1 text-xs font-semibold text-[var(--muted)]"
                            key={`${role.id}-${permissionLabel(permission)}`}
                          >
                            {permissionLabel(permission)}
                            {view.canManageRoles ? (
                              <button
                                className="cursor-pointer border-0 bg-transparent p-0 text-[var(--amber-text)]"
                                disabled={
                                  formState !== "idle" || !view.canManageRoles
                                }
                                onClick={() =>
                                  revokeRolePermission(role.id, permission)
                                }
                                title={`Revoke ${permissionLabel(permission)}`}
                                type="button"
                              >
                                Revoke
                              </button>
                            ) : null}
                          </span>
                        ))
                      ) : (
                        <span className="text-xs font-semibold text-[var(--amber-text)]">
                          No permissions granted
                        </span>
                      )}
                    </div>
                  </div>
                ))
              ) : (
                <EmptyState message="Roles will appear after access setup." />
              )}
            </SettingGroup>
          ) : null}

          <SettingGroup title="Access summary">
            {view.accessSummaryRows.map((row) => (
              <SettingRow
                detail={row.detail}
                key={row.label}
                label={row.label}
                value={row.value}
              />
            ))}
          </SettingGroup>
        </div>

        {view.canReadRoles ? (
          <article className="rounded-[12px] border border-[rgb(16_20_15_/_8%)] bg-[#fffdf7] p-4">
            <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3 max-[720px]:grid-cols-1">
              <h3 className={`${displayFont} m-0 text-[1.05rem] font-[520]`}>
                Permission map
              </h3>
              <span className="shrink-0 whitespace-nowrap rounded-full border border-[rgb(16_20_15_/_9%)] bg-[#fffaf0] px-3 py-1 text-xs font-bold text-[var(--muted)]">
                {view.permissionCount} permissions
              </span>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-3 max-[860px]:grid-cols-1">
              {view.permissionGroups.length > 0 ? (
                view.permissionGroups.map((group) => (
                  <div
                    className="rounded-[10px] border border-[rgb(16_20_15_/_8%)] bg-[#fffaf0] p-3"
                    key={group.label}
                  >
                    <div className="mb-2 flex items-center justify-between gap-3">
                      <strong className="text-sm">{group.label}</strong>
                      <span className="text-xs font-bold text-[var(--muted)]">
                        {group.items.length}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {group.items.map((permission) => (
                        <span
                          className="rounded-full border border-[rgb(16_20_15_/_8%)] bg-[#fffdf7] px-2.5 py-1 text-xs font-semibold text-[var(--muted)]"
                          key={permissionLabel(permission)}
                        >
                          {permissionLabel(permission)}
                        </span>
                      ))}
                    </div>
                  </div>
                ))
              ) : (
                <EmptyState message="No permissions are available to show." />
              )}
            </div>
          </article>
        ) : null}
      </div>
    </PanelShell>
  );
}

function FinanceSetupPanel({
  addStandardAccounts,
  createBankAccount,
  createChartAccount,
  createTaxCode,
  toggleTaxCode,
  financeSetupForm,
  formState,
  postingSelections,
  savePostingAccount,
  setFinanceSetupForm,
  setPostingSelections,
  view,
}: {
  addStandardAccounts: () => void;
  createBankAccount: () => void;
  createChartAccount: () => void;
  createTaxCode: () => void;
  toggleTaxCode: (taxCodeId: string, isActive: boolean) => void;
  financeSetupForm: FinanceSetupForm;
  formState: string;
  postingSelections: Record<string, string>;
  savePostingAccount: (role: string) => void;
  setFinanceSetupForm: Dispatch<SetStateAction<FinanceSetupForm>>;
  setPostingSelections: Dispatch<SetStateAction<Record<string, string>>>;
  view: ReturnType<typeof buildSettingsView>;
}) {
  return (
    <PanelShell
      kicker={view.financeSetupMeta}
      title="Accounts, taxes & banking"
    >
      <div className="grid gap-4">
        <article className="rounded-[12px] border border-[rgb(16_20_15_/_8%)] bg-[#fffdf7] p-4">
          <h3 className={`${displayFont} m-0 text-[1.05rem] font-[520]`}>
            Invoice and payment account connections
          </h3>
          <p className="mt-2 mb-4 text-sm leading-relaxed text-[var(--muted)]">
            Choose an active posting account for each ledger role before using
            that workflow. Suggested codes are optional; postings use the
            account you save here.
          </p>
          {view.canManageFinancePosting &&
          view.postingAccountRows.some(
            (account) => account.status === "UNMAPPED",
          ) ? (
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-[10px] border border-[rgb(0_123_95_/_18%)] bg-[rgb(0_123_95_/_6%)] p-3">
              <p className="m-0 min-w-0 flex-1 basis-[260px] text-sm leading-relaxed">
                <strong className="block">Start with standard accounts</strong>
                Ordra adds the usual accounts and connects them for you. Any
                accounts you already have stay the same. Ask your accountant to
                check them.
              </p>
              <button
                className="min-h-10 cursor-pointer rounded-md bg-[var(--green-dark)] px-4 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
                disabled={formState !== "idle"}
                onClick={addStandardAccounts}
                type="button"
              >
                {formState === "adding-standard-accounts"
                  ? "Adding…"
                  : "Add standard accounts"}
              </button>
            </div>
          ) : null}
          <div className="grid grid-cols-2 gap-2 max-[860px]:grid-cols-1">
            {view.postingAccountRows.map((account) => (
              <div
                className="grid gap-3 rounded-[10px] border border-[rgb(16_20_15_/_8%)] bg-[#fffaf1] p-3"
                key={account.role}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <strong className="block text-sm">{account.name}</strong>
                    <span className="block text-xs text-[var(--muted)]">
                      {account.accountType} · {account.usedFor}
                      {account.conditional ? " · When applicable" : ""}
                    </span>
                  </div>
                  <span
                    className={`shrink-0 text-xs font-bold ${account.status === "READY" ? "text-[var(--green-dark)]" : "text-[var(--amber-text)]"}`}
                  >
                    {account.status === "READY"
                      ? "Ready"
                      : humanize(account.status)}
                  </span>
                </div>
                <div className="flex flex-wrap items-end gap-2">
                  <label className="grid min-w-[180px] flex-1 gap-1 text-xs font-semibold text-[var(--muted)]">
                    Posting account
                    <select
                      className="min-h-10 w-full rounded-[10px] border border-[var(--field-border)] bg-[#fffdf7] px-3 text-sm font-semibold text-[var(--ink)]"
                      disabled={
                        !view.canManageFinancePosting || formState !== "idle"
                      }
                      onChange={(event) =>
                        setPostingSelections((current) => ({
                          ...current,
                          [account.role]: event.target.value,
                        }))
                      }
                      value={postingSelections[account.role] ?? ""}
                    >
                      <option value="">
                        Choose {account.accountType.toLowerCase()} account
                      </option>
                      {view.postingAccountOptions
                        .filter(
                          (option) =>
                            option.accountType === account.accountType,
                        )
                        .map((option) => (
                          <option key={option.id} value={option.id}>
                            {option.label}
                          </option>
                        ))}
                    </select>
                  </label>
                  <button
                    className="min-h-10 rounded-md border border-[var(--green-dark)] px-3 text-xs font-bold text-[var(--green-dark)] disabled:opacity-50"
                    disabled={
                      !view.canManageFinancePosting ||
                      formState !== "idle" ||
                      !postingSelections[account.role] ||
                      postingSelections[account.role] === account.accountId
                    }
                    onClick={() => savePostingAccount(account.role)}
                    type="button"
                  >
                    Save mapping
                  </button>
                </div>
                {account.status === "UNMAPPED" && view.canManageMasterData ? (
                  <button
                    className="min-h-9 justify-self-start rounded-md text-left text-xs font-bold text-[var(--green-dark)] underline underline-offset-2"
                    disabled={formState !== "idle"}
                    onClick={() => {
                      setFinanceSetupForm((current) => ({
                        ...current,
                        accountCode: account.suggestedCode,
                        accountName: account.name,
                        accountType: account.accountType,
                      }));
                      document
                        .getElementById("chart-account-form")
                        ?.scrollIntoView({ behavior: "smooth" });
                    }}
                    type="button"
                  >
                    Create an account (suggested code {account.suggestedCode})
                  </button>
                ) : null}
              </div>
            ))}
          </div>
          <p className="mt-3 mb-0 text-xs text-[var(--muted)]">
            A bank account used for payments must also have an active posting
            ledger linked to it.
          </p>
        </article>
        <details className={s.editor}>
          <summary>
            Add an account<span aria-hidden="true">＋</span>
          </summary>
          <div className={s.editorBody}>
            <div className="mb-4 grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3 max-[760px]:grid-cols-1">
              <h3 className={`${displayFont} m-0 text-[1.05rem] font-[520]`}>
                Chart account
              </h3>
              <button
                className="inline-flex min-h-10 cursor-pointer items-center justify-center gap-2 rounded-md bg-[var(--green-dark)] px-4 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
                disabled={
                  formState !== "idle" ||
                  !view.canManageMasterData ||
                  !financeSetupForm.accountCode.trim() ||
                  !financeSetupForm.accountName.trim()
                }
                onClick={createChartAccount}
                type="button"
              >
                <Plus size={16} aria-hidden="true" />
                {formState === "creating-account" ? "Creating" : "Add account"}
              </button>
            </div>
            <div className="grid grid-cols-3 gap-3 max-[860px]:grid-cols-1">
              <FormField
                label="Account code"
                onChange={(value) =>
                  setFinanceSetupForm((current) => ({
                    ...current,
                    accountCode: value,
                  }))
                }
                value={financeSetupForm.accountCode}
              />
              <FormField
                label="Account name"
                onChange={(value) =>
                  setFinanceSetupForm((current) => ({
                    ...current,
                    accountName: value,
                  }))
                }
                value={financeSetupForm.accountName}
              />
              <FormSelect
                label="Type"
                onChange={(value) =>
                  setFinanceSetupForm((current) => ({
                    ...current,
                    accountType: value,
                  }))
                }
                options={view.accountTypeOptions}
                value={financeSetupForm.accountType}
              />
            </div>
          </div>
        </details>

        <details className={s.editor}>
          <summary>
            Add a tax code<span aria-hidden="true">＋</span>
          </summary>
          <div className={s.editorBody}>
            <div className="mb-4 grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3 max-[760px]:grid-cols-1">
              <h3 className={`${displayFont} m-0 text-[1.05rem] font-[520]`}>
                Tax code
              </h3>
              <button
                className="inline-flex min-h-10 cursor-pointer items-center justify-center gap-2 rounded-md bg-[var(--green-dark)] px-4 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
                disabled={
                  formState !== "idle" ||
                  !view.canManageMasterData ||
                  !financeSetupForm.taxCode.trim() ||
                  !financeSetupForm.taxName.trim() ||
                  !financeSetupForm.taxEffectiveFrom
                }
                onClick={createTaxCode}
                type="button"
              >
                <ReceiptText size={16} aria-hidden="true" />
                {formState === "creating-tax-code"
                  ? "Creating"
                  : "Add tax code"}
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3 max-[720px]:grid-cols-1">
              <FormField
                label="Code"
                onChange={(value) =>
                  setFinanceSetupForm((current) => ({
                    ...current,
                    taxCode: value,
                  }))
                }
                value={financeSetupForm.taxCode}
              />
              <FormField
                label="Name"
                onChange={(value) =>
                  setFinanceSetupForm((current) => ({
                    ...current,
                    taxName: value,
                  }))
                }
                value={financeSetupForm.taxName}
              />
              <FormSelect
                label="Type"
                onChange={(value) =>
                  setFinanceSetupForm((current) => ({
                    ...current,
                    taxType: value,
                  }))
                }
                options={view.taxTypeOptions}
                value={financeSetupForm.taxType}
              />
              {financeSetupForm.taxType === "EXEMPT" ? null : (
                <FormField
                  label="Rate %"
                  onChange={(value) =>
                    setFinanceSetupForm((current) => ({
                      ...current,
                      taxRatePercent: value,
                    }))
                  }
                  value={financeSetupForm.taxRatePercent}
                />
              )}
              <FormField
                label="Effective from"
                type="date"
                onChange={(value) =>
                  setFinanceSetupForm((current) => ({
                    ...current,
                    taxEffectiveFrom: value,
                  }))
                }
                value={financeSetupForm.taxEffectiveFrom}
              />
            </div>
            <p className="mt-3 mb-0 text-sm text-[var(--muted)]">
              A rate can&apos;t be edited later. When it changes, add a new code
              and turn the old one off.
            </p>
          </div>
        </details>

        <details className={s.editor}>
          <summary>
            Add a bank account<span aria-hidden="true">＋</span>
          </summary>
          <div className={s.editorBody}>
            <div className="mb-4 grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3 max-[760px]:grid-cols-1">
              <h3 className={`${displayFont} m-0 text-[1.05rem] font-[520]`}>
                Bank account
              </h3>
              <button
                className="inline-flex min-h-10 cursor-pointer items-center justify-center gap-2 rounded-md bg-[var(--green-dark)] px-4 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
                disabled={
                  formState !== "idle" ||
                  !view.canManageMasterData ||
                  !financeSetupForm.bankName.trim()
                }
                onClick={createBankAccount}
                type="button"
              >
                <Landmark size={16} aria-hidden="true" />
                {formState === "creating-bank-account"
                  ? "Creating"
                  : "Add bank account"}
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3 max-[720px]:grid-cols-1">
              <FormField
                label="Account name"
                onChange={(value) =>
                  setFinanceSetupForm((current) => ({
                    ...current,
                    bankName: value,
                  }))
                }
                value={financeSetupForm.bankName}
              />
              <FormField
                label="Bank"
                onChange={(value) =>
                  setFinanceSetupForm((current) => ({
                    ...current,
                    bankProviderName: value,
                  }))
                }
                value={financeSetupForm.bankProviderName}
              />
              <FormField
                label="Masked number"
                onChange={(value) =>
                  setFinanceSetupForm((current) => ({
                    ...current,
                    bankAccountNumberMasked: value,
                  }))
                }
                value={financeSetupForm.bankAccountNumberMasked}
              />
              <FormField
                label="Currency"
                onChange={(value) =>
                  setFinanceSetupForm((current) => ({
                    ...current,
                    bankCurrencyCode: value,
                  }))
                }
                value={financeSetupForm.bankCurrencyCode}
              />
              <FormSelect
                label="Ledger account"
                onChange={(value) =>
                  setFinanceSetupForm((current) => ({
                    ...current,
                    bankLedgerAccountId: value,
                  }))
                }
                options={view.ledgerAccountOptionsWithBlank}
                value={financeSetupForm.bankLedgerAccountId}
              />
            </div>
          </div>
        </details>

        <div className="grid grid-cols-3 gap-4 max-[1180px]:grid-cols-1">
          <SettingGroup title="Chart accounts">
            {view.chartAccountRows.length > 0 ? (
              view.chartAccountRows.map((row) => (
                <SettingRow
                  detail={row.detail}
                  key={row.code}
                  label={row.code}
                  value={row.name}
                />
              ))
            ) : (
              <EmptyState message="Chart accounts will appear after setup." />
            )}
          </SettingGroup>
          <SettingGroup title="Tax codes">
            {view.taxCodeRows.length > 0 ? (
              view.taxCodeRows.map((row) => (
                <div
                  className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3 text-sm"
                  key={row.id}
                >
                  <div className="min-w-0">
                    <strong className="block">{row.code}</strong>
                    <span className="text-[var(--muted)]">{row.detail}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-full border border-[rgb(16_20_15_/_9%)] bg-[#fffaf0] px-3 py-1 text-xs font-bold text-[var(--muted)]">
                      {row.rate}
                    </span>
                    {view.canManageMasterData ? (
                      <button
                        aria-label={`Turn ${row.isActive ? "off" : "on"} ${row.code}`}
                        className="min-h-8 cursor-pointer rounded-md border border-[rgb(16_20_15_/_10%)] bg-[#fffdf7] px-3 text-xs font-bold text-[var(--ink)] disabled:cursor-not-allowed disabled:opacity-55"
                        disabled={formState !== "idle"}
                        onClick={() => toggleTaxCode(row.id, !row.isActive)}
                        type="button"
                      >
                        {row.isActive ? "Turn off" : "Turn on"}
                      </button>
                    ) : null}
                  </div>
                </div>
              ))
            ) : (
              <EmptyState message="Tax codes will appear after setup." />
            )}
          </SettingGroup>
          <SettingGroup title="Bank accounts">
            {view.bankAccountRows.length > 0 ? (
              view.bankAccountRows.map((row) => (
                <SettingRow
                  detail={row.detail}
                  key={row.name}
                  label={row.name}
                  value={row.currency}
                />
              ))
            ) : (
              <EmptyState message="Bank accounts will appear after setup." />
            )}
          </SettingGroup>
        </div>
      </div>
    </PanelShell>
  );
}

function DocumentsPanel({
  prepareDocumentDownload,
  documentLinks,
  documentActionId,
  archiveDocumentTemplate,
  documentRenderForm,
  documentTemplateForm,
  editDocumentTemplate,
  editingTemplateId,
  formState,
  requestDocumentRender,
  resetDocumentTemplateForm,
  saveDocumentTemplate,
  setDocumentRenderForm,
  setDocumentTemplateForm,
  view,
}: {
  prepareDocumentDownload: (fileId: string) => void;
  documentLinks: Record<string, FileDownloadUrl>;
  documentActionId: string | null;
  archiveDocumentTemplate: (templateId: string) => void;
  documentRenderForm: DocumentRenderForm;
  documentTemplateForm: DocumentTemplateForm;
  editDocumentTemplate: (template: DocumentTemplate) => void;
  editingTemplateId: string | null;
  formState: string;
  requestDocumentRender: () => void;
  resetDocumentTemplateForm: () => void;
  saveDocumentTemplate: () => void;
  setDocumentRenderForm: Dispatch<SetStateAction<DocumentRenderForm>>;
  setDocumentTemplateForm: Dispatch<SetStateAction<DocumentTemplateForm>>;
  view: ReturnType<typeof buildSettingsView>;
}) {
  return (
    <PanelShell kicker={view.documentMeta} title="Templates & documents">
      <div className="grid gap-4">
        <div className="grid grid-cols-[minmax(0,0.48fr)_minmax(0,0.52fr)] gap-4 max-[1120px]:grid-cols-1">
          <details
            className={s.editor}
            open={editingTemplateId ? true : undefined}
          >
            <summary>
              Create or edit a template<span aria-hidden="true">＋</span>
            </summary>
            <div className={s.editorBody}>
              <div className="mb-4 flex items-start justify-between gap-3">
                <div>
                  <h3 className="m-0 text-base font-semibold">
                    Document template
                  </h3>
                  <p className="mt-1 mb-0 text-sm text-[var(--muted)]">
                    Choose the title and default template for each document
                    type.
                  </p>
                </div>
                {editingTemplateId ? (
                  <button
                    className="min-h-9 cursor-pointer rounded-md border border-[rgb(16_20_15_/_10%)] bg-[#fffdf7] px-3 text-xs font-bold text-[var(--green-dark)]"
                    onClick={resetDocumentTemplateForm}
                    type="button"
                  >
                    New
                  </button>
                ) : null}
              </div>
              <div className="grid gap-3">
                <FormField
                  label="Template name"
                  onChange={(value) =>
                    setDocumentTemplateForm((current) => ({
                      ...current,
                      name: value,
                    }))
                  }
                  value={documentTemplateForm.name}
                />
                <div className="grid grid-cols-2 gap-3 max-[640px]:grid-cols-1">
                  <FormSelect
                    label="Document type"
                    onChange={(value) =>
                      setDocumentTemplateForm((current) => ({
                        ...current,
                        documentType: value,
                      }))
                    }
                    options={view.documentTypeOptions}
                    value={documentTemplateForm.documentType}
                  />
                  <FormField
                    label="Version"
                    onChange={(value) =>
                      setDocumentTemplateForm((current) => ({
                        ...current,
                        version: value,
                      }))
                    }
                    value={documentTemplateForm.version}
                  />
                </div>
                <FormField
                  label="Document title"
                  onChange={(value) =>
                    setDocumentTemplateForm((current) => ({
                      ...current,
                      contentTitle: value,
                    }))
                  }
                  value={documentTemplateForm.contentTitle}
                />
                <label className="flex min-h-10 items-center gap-3 rounded-[10px] border border-[rgb(16_20_15_/_10%)] bg-[#fffaf0] px-3 text-sm font-semibold text-[var(--ink)]">
                  <input
                    checked={documentTemplateForm.isDefault}
                    className="size-4 accent-[var(--green-dark)]"
                    onChange={(event) =>
                      setDocumentTemplateForm((current) => ({
                        ...current,
                        isDefault: event.target.checked,
                      }))
                    }
                    type="checkbox"
                  />
                  Default for this document type
                </label>
                <button
                  className="inline-flex min-h-10 cursor-pointer items-center justify-center rounded-md bg-[var(--green-dark)] px-4 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
                  disabled={
                    formState !== "idle" ||
                    !view.canManageDocuments ||
                    !documentTemplateForm.name.trim() ||
                    Number(documentTemplateForm.version) < 1
                  }
                  onClick={saveDocumentTemplate}
                  type="button"
                >
                  {formState === "creating-document-template" ||
                  formState === "updating-document-template"
                    ? "Saving"
                    : editingTemplateId
                      ? "Update template"
                      : "Create template"}
                </button>
              </div>
            </div>
          </details>

          <details className={s.editor}>
            <summary>
              Generate a document<span aria-hidden="true">＋</span>
            </summary>
            <div className={s.editorBody}>
              <div className="mb-4">
                <h3 className="m-0 text-base font-semibold">
                  Generate document
                </h3>
                <p className="mt-1 mb-0 text-sm text-[var(--muted)]">
                  Choose an existing invoice, order, receipt or dispatch to
                  generate its document.
                </p>
              </div>
              <div className="grid gap-3">
                <FormSelect
                  label="Source type"
                  onChange={(value) =>
                    setDocumentRenderForm((current) => ({
                      ...current,
                      entityId: "",
                      entityType: value,
                    }))
                  }
                  options={view.documentTypeOptions}
                  value={documentRenderForm.entityType}
                />
                <FormSelect
                  label="Source record"
                  onChange={(value) =>
                    setDocumentRenderForm((current) => ({
                      ...current,
                      entityId: value,
                    }))
                  }
                  options={
                    view.documentSourceOptionsByType[
                      documentRenderForm.entityType
                    ] ?? [{ label: "No records available", value: "" }]
                  }
                  value={documentRenderForm.entityId}
                />
                <button
                  className="inline-flex min-h-10 cursor-pointer items-center justify-center rounded-md bg-[var(--green-dark)] px-4 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
                  disabled={
                    formState !== "idle" ||
                    !view.canManageDocuments ||
                    !documentRenderForm.entityId.trim()
                  }
                  onClick={requestDocumentRender}
                  type="button"
                >
                  {formState === "requesting-document-render"
                    ? "Queueing"
                    : "Generate document"}
                </button>
              </div>
            </div>
          </details>
        </div>

        <div className="grid grid-cols-[minmax(0,0.54fr)_minmax(0,0.46fr)] gap-4 max-[1120px]:grid-cols-1">
          <DocumentList
            archiveDocumentTemplate={archiveDocumentTemplate}
            canManageDocuments={view.canManageDocuments}
            editDocumentTemplate={editDocumentTemplate}
            formState={formState}
            templates={view.documentTemplateRows}
          />
          <RenderList
            renders={view.documentRenderRows}
            prepareDocumentDownload={prepareDocumentDownload}
            documentLinks={documentLinks}
            documentActionId={documentActionId}
          />
        </div>
      </div>
    </PanelShell>
  );
}

function DocumentList({
  archiveDocumentTemplate,
  canManageDocuments,
  editDocumentTemplate,
  formState,
  templates,
}: {
  archiveDocumentTemplate: (templateId: string) => void;
  canManageDocuments: boolean;
  editDocumentTemplate: (template: DocumentTemplate) => void;
  formState: string;
  templates: ReturnType<typeof buildSettingsView>["documentTemplateRows"];
}) {
  return (
    <section>
      <h3 className="m-0 mb-3 text-base font-semibold">Active templates</h3>
      {templates.length > 0 ? (
        <div className="grid gap-2">
          {templates.map((template) => (
            <div
              className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 rounded-[12px] border border-[rgb(16_20_15_/_8%)] bg-[#fffdf7] px-4 py-3 text-sm max-[760px]:grid-cols-1"
              key={template.id}
            >
              <div>
                <strong className="block">{template.name}</strong>
                <span className="text-[var(--muted)]">
                  {template.documentType} - v{template.version} -{" "}
                  {template.isDefault ? "Default" : "Optional"}
                </span>
              </div>
              <div className="flex flex-wrap justify-end gap-2 max-[760px]:justify-start">
                <button
                  className="min-h-8 cursor-pointer rounded-md border border-[rgb(16_20_15_/_10%)] bg-[#fffdf7] px-3 text-xs font-bold text-[var(--green-dark)] disabled:cursor-not-allowed disabled:opacity-55"
                  disabled={formState !== "idle" || !canManageDocuments}
                  onClick={() => editDocumentTemplate(template.raw)}
                  type="button"
                >
                  Edit
                </button>
                <button
                  className="min-h-8 cursor-pointer rounded-md border border-[rgb(185_108_0_/_20%)] bg-[#fffaf0] px-3 text-xs font-bold text-[var(--amber-text)] disabled:cursor-not-allowed disabled:opacity-55"
                  disabled={formState !== "idle" || !canManageDocuments}
                  onClick={() => archiveDocumentTemplate(template.id)}
                  type="button"
                >
                  Archive
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <EmptyState message="Document templates will appear here after setup." />
      )}
    </section>
  );
}

function RenderList({
  renders,
  prepareDocumentDownload,
  documentLinks,
  documentActionId,
}: {
  prepareDocumentDownload: (fileId: string) => void;
  documentLinks: Record<string, FileDownloadUrl>;
  documentActionId: string | null;
  renders: ReturnType<typeof buildSettingsView>["documentRenderRows"];
}) {
  return (
    <section>
      <h3 className="m-0 mb-3 text-base font-semibold">Generated documents</h3>
      {renders.length > 0 ? (
        <div className="grid gap-2">
          {renders.map((render) => (
            <div
              className="rounded-[12px] border border-[rgb(16_20_15_/_8%)] bg-[#fffdf7] px-4 py-3 text-sm"
              key={render.id}
            >
              <div className="mb-2 flex items-start justify-between gap-3">
                <div>
                  <strong className="block">{render.entityType}</strong>
                  <span className="text-[var(--muted)]">{render.entityId}</span>
                </div>
                <StatusPill state={render.status} />
              </div>
              <span className="text-[var(--muted)]">
                {render.fileName ?? "No file yet"} - {render.createdAt}
              </span>
              {render.errorMessage && (
                <p role="status" className="text-sm text-[var(--amber-text)]">
                  {render.errorMessage}
                </p>
              )}
              {render.fileId &&
                (documentLinks[render.fileId] ? (
                  <a
                    className="ml-3 underline"
                    href={documentLinks[render.fileId].downloadUrl}
                    rel="noreferrer"
                  >
                    Download PDF
                  </a>
                ) : (
                  <button
                    className="ml-3 cursor-pointer underline disabled:opacity-50"
                    type="button"
                    disabled={documentActionId === render.fileId}
                    onClick={() => prepareDocumentDownload(render.fileId!)}
                  >
                    {documentActionId === render.fileId
                      ? "Preparing download…"
                      : "Prepare download"}
                  </button>
                ))}
            </div>
          ))}
        </div>
      ) : (
        <EmptyState message="Generated documents and their progress will appear here." />
      )}
    </section>
  );
}

function OperationsPanel({
  createSupportAccessGrant,
  exportActionId,
  exportJobs,
  exportJobsPage,
  exportLinks,
  formState,
  prepareExportDownload,
  refreshExportJobs,
  requestTenantExport,
  requestExportAgain,
  retentionForm,
  revokeSupportAccessGrant,
  saveRetentionPolicy,
  setRetentionForm,
  setSupportAccessForm,
  setTenantExportForm,
  supportAccessForm,
  tenantExportForm,
  view,
}: {
  createSupportAccessGrant: () => void;
  exportActionId: string | null;
  exportJobs: ExportJob[];
  exportJobsPage: SettingsData["exportJobsPage"];
  exportLinks: Record<string, FileDownloadUrl>;
  formState: string;
  prepareExportDownload: (job: ExportJob) => void;
  refreshExportJobs: (page?: number) => void;
  requestTenantExport: () => void;
  requestExportAgain: (job: ExportJob) => void;
  retentionForm: RetentionForm;
  revokeSupportAccessGrant: (grantId: string) => void;
  saveRetentionPolicy: () => void;
  setRetentionForm: Dispatch<SetStateAction<RetentionForm>>;
  setSupportAccessForm: Dispatch<SetStateAction<SupportAccessForm>>;
  setTenantExportForm: Dispatch<SetStateAction<TenantExportForm>>;
  supportAccessForm: SupportAccessForm;
  tenantExportForm: TenantExportForm;
  view: ReturnType<typeof buildSettingsView>;
}) {
  return (
    <PanelShell kicker={view.operationsMeta} title="Data & support">
      <div className="grid gap-4">
        {view.canManageDataExport ||
        view.canReadExports ||
        view.canManageSupportAccess ? (
          <div className="grid grid-cols-[minmax(0,0.48fr)_minmax(0,0.52fr)] gap-4 max-[1120px]:grid-cols-1">
            {view.canManageDataExport || view.canReadExports ? (
              <details className={s.editor}>
                <summary>
                  Export business records<span aria-hidden="true">＋</span>
                </summary>
                <div className={`${s.editorBody} grid gap-5`}>
                  {view.canManageDataExport ? (
                    <div>
                      <div className="mb-4">
                        <h3 className="m-0 text-base font-semibold">
                          Export business records
                        </h3>
                        <p className="mt-1 mb-0 text-sm text-[var(--muted)]">
                          Download business records as JSON. Stored file
                          contents, user access settings and a restore process
                          are excluded; this is not a database backup.
                        </p>
                      </div>
                      <div className="grid gap-3">
                        <FormField
                          label="Reason"
                          onChange={(value) =>
                            setTenantExportForm((current) => ({
                              ...current,
                              reason: value,
                            }))
                          }
                          value={tenantExportForm.reason}
                        />
                        <button
                          className="inline-flex min-h-10 cursor-pointer items-center justify-center rounded-md bg-[var(--green-dark)] px-4 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
                          disabled={
                            formState !== "idle" || !view.canManageDataExport
                          }
                          onClick={requestTenantExport}
                          type="button"
                        >
                          {formState === "requesting-tenant-export"
                            ? "Queueing"
                            : "Queue export"}
                        </button>
                      </div>
                    </div>
                  ) : null}
                  {view.canReadExports ? (
                    <ExportJobList
                      canReadFiles={view.canReadFiles}
                      canRequestTenantExport={view.canManageDataExport}
                      exportActionId={exportActionId}
                      exportJobs={exportJobs}
                      exportJobsPage={exportJobsPage}
                      exportLinks={exportLinks}
                      prepareExportDownload={prepareExportDownload}
                      refreshExportJobs={refreshExportJobs}
                      requestExportAgain={requestExportAgain}
                    />
                  ) : null}
                </div>
              </details>
            ) : null}

            {view.canManageSupportAccess ? (
              <details className={s.editor}>
                <summary>
                  Temporary support access<span aria-hidden="true">＋</span>
                </summary>
                <div className={`${s.editorBody} grid gap-5`}>
                  <div>
                    <div className="mb-4">
                      <h3 className="m-0 text-base font-semibold">
                        Support access
                      </h3>
                      <p className="mt-1 mb-0 text-sm text-[var(--muted)]">
                        Allow an Ordra support operator to view your workspace
                        until the time you choose.
                      </p>
                    </div>
                    <div className="grid gap-3">
                      <FormField
                        label="Support email"
                        onChange={(value) =>
                          setSupportAccessForm((current) => ({
                            ...current,
                            supportOperatorEmail: value,
                          }))
                        }
                        value={supportAccessForm.supportOperatorEmail}
                      />
                      <label className="grid gap-1 text-sm">
                        <span className="font-semibold text-[var(--muted)]">
                          Expires at
                        </span>
                        <input
                          className="min-h-10 rounded-[10px] border border-[var(--field-border)] bg-[#fffaf0] px-3 font-semibold text-[var(--ink)]"
                          onChange={(event) =>
                            setSupportAccessForm((current) => ({
                              ...current,
                              expiresAt: event.target.value,
                            }))
                          }
                          type="datetime-local"
                          value={supportAccessForm.expiresAt}
                        />
                      </label>
                      <FormField
                        label="Reason"
                        onChange={(value) =>
                          setSupportAccessForm((current) => ({
                            ...current,
                            reason: value,
                          }))
                        }
                        value={supportAccessForm.reason}
                      />
                      <button
                        className="inline-flex min-h-10 cursor-pointer items-center justify-center rounded-md bg-[var(--green-dark)] px-4 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
                        disabled={
                          formState !== "idle" ||
                          !view.canManageSupportAccess ||
                          !supportAccessForm.expiresAt ||
                          !supportAccessForm.reason.trim()
                        }
                        onClick={createSupportAccessGrant}
                        type="button"
                      >
                        {formState === "creating-support-grant"
                          ? "Granting"
                          : "Grant access"}
                      </button>
                    </div>
                  </div>
                  <SupportGrantList
                    canManageSupportAccess={view.canManageSupportAccess}
                    formState={formState}
                    revokeSupportAccessGrant={revokeSupportAccessGrant}
                    rows={view.supportGrantRows}
                  />
                </div>
              </details>
            ) : null}
          </div>
        ) : null}

        {view.canManageRetention ? (
          <details className={s.editor}>
            <summary>
              Record retention rules<span aria-hidden="true">＋</span>
            </summary>
            <div className={`${s.editorBody} grid gap-5`}>
              <div className="rounded-[12px] border border-[rgb(16_20_15_/_8%)] bg-[#fffdf7] p-4">
                <div className="mb-4">
                  <h3 className="m-0 text-base font-semibold">
                    Retention policy
                  </h3>
                  <p className="mt-1 mb-0 text-sm text-[var(--muted)]">
                    Choose how long records are kept. Review these rules
                    carefully before saving.
                  </p>
                </div>
                <div className="grid gap-3">
                  <FormSelect
                    label="Subject"
                    onChange={(value) =>
                      setRetentionForm((current) => ({
                        ...current,
                        subject: value,
                      }))
                    }
                    options={view.retentionSubjectOptions}
                    value={retentionForm.subject}
                  />
                  <FormField
                    label="Retain for days"
                    onChange={(value) =>
                      setRetentionForm((current) => ({
                        ...current,
                        retainForDays: value,
                      }))
                    }
                    value={retentionForm.retainForDays}
                  />
                  <FormField
                    label="Notes"
                    onChange={(value) =>
                      setRetentionForm((current) => ({
                        ...current,
                        notes: value,
                      }))
                    }
                    value={retentionForm.notes}
                  />
                  <label className="flex min-h-10 items-center gap-3 rounded-[10px] border border-[rgb(16_20_15_/_10%)] bg-[#fffaf0] px-3 text-sm font-semibold text-[var(--ink)]">
                    <input
                      checked={retentionForm.isEnabled}
                      className="size-4 accent-[var(--green-dark)]"
                      onChange={(event) =>
                        setRetentionForm((current) => ({
                          ...current,
                          isEnabled: event.target.checked,
                        }))
                      }
                      type="checkbox"
                    />
                    Policy enabled
                  </label>
                  <label className="flex min-h-10 items-center gap-3 rounded-[10px] border border-[rgb(16_20_15_/_10%)] bg-[#fffaf0] px-3 text-sm font-semibold text-[var(--ink)]">
                    <input
                      checked={retentionForm.legalHold}
                      className="size-4 accent-[var(--green-dark)]"
                      onChange={(event) =>
                        setRetentionForm((current) => ({
                          ...current,
                          legalHold: event.target.checked,
                        }))
                      }
                      type="checkbox"
                    />
                    Legal hold
                  </label>
                  <p className="m-0 text-sm text-[var(--muted)]">
                    A legal hold pauses automatic cleanup across this workspace
                    until all holds are removed.
                  </p>
                  <button
                    className="inline-flex min-h-10 cursor-pointer items-center justify-center rounded-md bg-[var(--green-dark)] px-4 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
                    disabled={
                      formState !== "idle" ||
                      !view.canManageRetention ||
                      Number(retentionForm.retainForDays) < 30
                    }
                    onClick={saveRetentionPolicy}
                    type="button"
                  >
                    {formState === "saving-retention-policy"
                      ? "Saving"
                      : "Save policy"}
                  </button>
                </div>
              </div>

              <OperationList
                empty="Retention policies will appear after one is saved."
                rows={view.retentionRows}
                title="Retention policies"
              />
            </div>
          </details>
        ) : null}
      </div>
    </PanelShell>
  );
}

function ExportJobList({
  canReadFiles,
  canRequestTenantExport,
  exportActionId,
  exportJobs,
  exportJobsPage,
  exportLinks,
  prepareExportDownload,
  refreshExportJobs,
  requestExportAgain,
}: {
  canReadFiles: boolean;
  canRequestTenantExport: boolean;
  exportActionId: string | null;
  exportJobs: ExportJob[];
  exportJobsPage: SettingsData["exportJobsPage"];
  exportLinks: Record<string, FileDownloadUrl>;
  prepareExportDownload: (job: ExportJob) => void;
  refreshExportJobs: (page?: number) => void;
  requestExportAgain: (job: ExportJob) => void;
}) {
  const [currentTime, setCurrentTime] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setCurrentTime(Date.now());
    const start = setTimeout(tick, 0);
    const interval = setInterval(tick, 60_000);
    return () => {
      clearTimeout(start);
      clearInterval(interval);
    };
  }, []);
  return (
    <section aria-label="Export jobs">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <h3 className="m-0 text-base font-semibold">Export jobs</h3>
        <button
          className="min-h-10 rounded-md border border-[var(--line)] px-3 text-sm font-semibold disabled:opacity-60"
          disabled={exportActionId !== null}
          onClick={() => refreshExportJobs()}
          type="button"
        >
          {exportActionId === "refresh" ? "Refreshing…" : "Refresh status"}
        </button>
      </div>
      {exportJobs.length === 0 ? (
        <EmptyState message="No export jobs have been requested." />
      ) : (
        <div className="grid gap-3">
          {exportJobs.map((job) => {
            const expired = Boolean(
              currentTime !== null &&
              job.expiresAt &&
              new Date(job.expiresAt).getTime() <= currentTime,
            );
            const status = expired ? "EXPIRED" : job.status;
            const persisted = job.job?.resultJson?.persisted === true;
            const businessRecords =
              job.job?.resultJson?.artifactKind === "TENANT_BUSINESS_RECORDS";
            const downloadable =
              status === "COMPLETED" && persisted && Boolean(job.fileId);
            const link = exportLinks[job.id];
            const linkValid = Boolean(
              currentTime !== null &&
              link &&
              new Date(link.expiresAt).getTime() > currentTime,
            );
            const storageUnavailable = job.job?.errorMessage
              ?.toLowerCase()
              .includes("not configured");
            return (
              <article
                className="rounded-[12px] border border-[rgb(16_20_15_/_8%)] bg-[#fffdf7] p-4"
                key={job.id}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <strong className="block break-words">{job.subject}</strong>
                    <p className="mt-1 mb-0 text-xs text-[var(--muted)]">
                      {humanize(job.exportType)} · Requested{" "}
                      {formatDateTime(job.createdAt)}
                    </p>
                  </div>
                  <StatusPill state={humanize(status)} />
                </div>
                {status === "QUEUED" || status === "RUNNING" ? (
                  <p className="mt-3 mb-0 text-sm text-[var(--muted)]">
                    {status === "QUEUED"
                      ? "Waiting for a worker to start."
                      : `Processing${typeof job.job?.progressPercent === "number" ? ` · ${job.job.progressPercent}%` : ""}.`}{" "}
                    Use Refresh status to check again.
                  </p>
                ) : null}
                {status === "FAILED" ? (
                  <p className="mt-3 mb-0 text-sm text-[var(--amber-text)]">
                    {job.job?.errorMessage ||
                      "The export could not be completed. An administrator may request a new job after the cause is resolved."}
                  </p>
                ) : null}
                {status === "EXPIRED" ? (
                  <p className="mt-3 mb-0 text-sm text-[var(--muted)]">
                    The download window has ended. Request a new export if the
                    information is still needed.
                  </p>
                ) : null}
                {status === "COMPLETED" && !downloadable ? (
                  <p className="mt-3 mb-0 text-sm text-[var(--amber-text)]">
                    This job has no persisted file available for download. A
                    completed status alone does not mean tenant data was
                    exported.
                  </p>
                ) : null}
                {downloadable ? (
                  <p className="mt-3 mb-0 text-sm text-[var(--muted)]">
                    {job.file?.fileName || "Export JSON"} · Available until{" "}
                    {job.expiresAt
                      ? formatDateTime(job.expiresAt)
                      : "the file expires"}
                    .{" "}
                    {businessRecords
                      ? "Contains tenant business records; stored file contents and restore instructions are excluded."
                      : "Legacy export contains a job manifest only, not tenant records."}
                  </p>
                ) : null}
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  {downloadable && canReadFiles ? (
                    <button
                      className="min-h-10 rounded-md border border-[var(--line)] px-3 text-sm font-semibold disabled:opacity-60"
                      disabled={exportActionId !== null}
                      onClick={() => prepareExportDownload(job)}
                      type="button"
                    >
                      {exportActionId === job.id
                        ? "Preparing…"
                        : "Get download link"}
                    </button>
                  ) : null}
                  {downloadable && !canReadFiles ? (
                    <span className="text-xs text-[var(--muted)]">
                      File read permission is required to download.
                    </span>
                  ) : null}
                  {downloadable && linkValid ? (
                    <a
                      className="inline-flex min-h-10 items-center rounded-md bg-[var(--green-dark)] px-3 text-sm font-semibold text-white"
                      href={link.downloadUrl}
                      rel="noopener noreferrer"
                      target="_blank"
                    >
                      Download {businessRecords ? "records" : "manifest"}
                    </a>
                  ) : null}
                  {(status === "FAILED" || status === "EXPIRED") &&
                  job.exportType === "TENANT_EXPORT" &&
                  canRequestTenantExport &&
                  !storageUnavailable ? (
                    <button
                      className="min-h-10 rounded-md border border-[var(--line)] px-3 text-sm font-semibold disabled:opacity-60"
                      disabled={exportActionId !== null}
                      onClick={() => requestExportAgain(job)}
                      type="button"
                    >
                      Request again
                    </button>
                  ) : null}
                  {storageUnavailable ? (
                    <span className="text-xs text-[var(--muted)]">
                      An administrator must configure persistent file storage
                      before another request.
                    </span>
                  ) : null}
                </div>
              </article>
            );
          })}
        </div>
      )}
      {exportJobsPage.totalPages > 1 ? (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-sm">
          <span className="text-[var(--muted)]">
            Page {exportJobsPage.page} of {exportJobsPage.totalPages} ·{" "}
            {exportJobsPage.total} jobs
          </span>
          <div className="flex gap-2">
            <button
              className="min-h-10 rounded-md border border-[var(--line)] px-3 font-semibold disabled:opacity-50"
              disabled={exportActionId !== null || exportJobsPage.page <= 1}
              onClick={() => refreshExportJobs(exportJobsPage.page - 1)}
              type="button"
            >
              Previous
            </button>
            <button
              className="min-h-10 rounded-md border border-[var(--line)] px-3 font-semibold disabled:opacity-50"
              disabled={
                exportActionId !== null ||
                exportJobsPage.page >= exportJobsPage.totalPages
              }
              onClick={() => refreshExportJobs(exportJobsPage.page + 1)}
              type="button"
            >
              Next
            </button>
          </div>
        </div>
      ) : null}
    </section>
  );
}

function OperationList({
  empty,
  rows,
  title,
}: {
  empty: string;
  rows: Array<{ detail: string; id: string; meta: string; title: string }>;
  title: string;
}) {
  return (
    <section>
      <h3 className="m-0 mb-3 text-base font-semibold">{title}</h3>
      {rows.length > 0 ? (
        <div className="grid gap-2">
          {rows.map((row) => (
            <div
              className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 rounded-[12px] border border-[rgb(16_20_15_/_8%)] bg-[#fffdf7] px-4 py-3 text-sm"
              key={row.id}
            >
              <div>
                <strong className="block">{row.title}</strong>
                <span className="text-[var(--muted)]">{row.detail}</span>
              </div>
              <StatusPill state={row.meta} />
            </div>
          ))}
        </div>
      ) : (
        <EmptyState message={empty} />
      )}
    </section>
  );
}

function SupportGrantList({
  canManageSupportAccess,
  formState,
  revokeSupportAccessGrant,
  rows,
}: {
  canManageSupportAccess: boolean;
  formState: string;
  revokeSupportAccessGrant: (grantId: string) => void;
  rows: Array<{
    detail: string;
    id: string;
    meta: string;
    status: string;
    title: string;
  }>;
}) {
  return (
    <section>
      <h3 className="m-0 mb-3 text-base font-semibold">Support grants</h3>
      {rows.length > 0 ? (
        <div className="grid gap-2">
          {rows.map((row) => (
            <div
              className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 rounded-[12px] border border-[rgb(16_20_15_/_8%)] bg-[#fffdf7] px-4 py-3 text-sm max-[760px]:grid-cols-1"
              key={row.id}
            >
              <div>
                <strong className="block">{row.title}</strong>
                <span className="text-[var(--muted)]">{row.detail}</span>
              </div>
              <div className="flex items-center justify-end gap-2 max-[760px]:justify-start">
                <StatusPill state={row.meta} />
                {row.status === "ACTIVE" ? (
                  <button
                    className="min-h-8 cursor-pointer rounded-md border border-[rgb(185_108_0_/_20%)] bg-[#fffaf0] px-3 text-xs font-bold text-[var(--amber-text)] disabled:cursor-not-allowed disabled:opacity-55"
                    disabled={formState !== "idle" || !canManageSupportAccess}
                    onClick={() => revokeSupportAccessGrant(row.id)}
                    type="button"
                  >
                    Revoke
                  </button>
                ) : null}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <EmptyState message="Support grants will appear after one is created." />
      )}
    </section>
  );
}

function CommunicationsPanel({
  emailDispatchForm,
  formState,
  markAllNotificationsRead,
  markNotificationRead,
  notificationPreferenceForm,
  requestEmailDispatch,
  saveNotificationPreference,
  setEmailDispatchForm,
  setNotificationPreferenceForm,
  view,
}: {
  emailDispatchForm: EmailDispatchForm;
  formState: string;
  markAllNotificationsRead: () => void;
  markNotificationRead: (notificationId: string) => void;
  notificationPreferenceForm: NotificationPreferenceForm;
  requestEmailDispatch: () => void;
  saveNotificationPreference: () => void;
  setEmailDispatchForm: Dispatch<SetStateAction<EmailDispatchForm>>;
  setNotificationPreferenceForm: Dispatch<
    SetStateAction<NotificationPreferenceForm>
  >;
  view: ReturnType<typeof buildSettingsView>;
}) {
  return (
    <PanelShell kicker={view.communicationMeta} title="Notifications & email">
      <div className="grid gap-4">
        <div className="grid grid-cols-[minmax(0,0.48fr)_minmax(0,0.52fr)] gap-4 max-[1120px]:grid-cols-1">
          {view.canManageNotifications ? (
            <div className="rounded-[12px] border border-[rgb(16_20_15_/_8%)] bg-[#fffdf7] p-4">
              <div className="mb-4 flex items-start justify-between gap-3">
                <div>
                  <h3 className="m-0 text-base font-semibold">Notifications</h3>
                  <p className="mt-1 mb-0 text-sm text-[var(--muted)]">
                    Inbox items for approvals, jobs, documents, and alerts.
                  </p>
                </div>
                <button
                  className="min-h-9 cursor-pointer rounded-md border border-[rgb(16_20_15_/_10%)] bg-[#fffdf7] px-3 text-xs font-bold text-[var(--green-dark)] disabled:cursor-not-allowed disabled:opacity-55"
                  disabled={
                    formState !== "idle" ||
                    !view.canManageNotifications ||
                    view.unreadNotificationCount === 0
                  }
                  onClick={markAllNotificationsRead}
                  type="button"
                >
                  Mark all read
                </button>
              </div>
              {view.notificationRows.length > 0 ? (
                <div className="grid gap-2">
                  {view.notificationRows.map((notification) => (
                    <div
                      className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 rounded-[12px] border border-[rgb(16_20_15_/_8%)] bg-[#fffaf7] px-4 py-3 text-sm max-[760px]:grid-cols-1"
                      key={notification.id}
                    >
                      <div>
                        <strong className="block">{notification.title}</strong>
                        <span className="text-[var(--muted)]">
                          {notification.body}
                        </span>
                        <span className="mt-1 block text-xs font-bold text-[var(--muted)]">
                          {notification.type} - {notification.createdAt}
                        </span>
                      </div>
                      <div className="flex items-center justify-end gap-2 max-[760px]:justify-start">
                        <StatusPill state={notification.state} />
                        {!notification.read ? (
                          <button
                            className="min-h-8 cursor-pointer rounded-md border border-[rgb(16_20_15_/_10%)] bg-[#fffdf7] px-3 text-xs font-bold text-[var(--green-dark)] disabled:cursor-not-allowed disabled:opacity-55"
                            disabled={
                              formState !== "idle" ||
                              !view.canManageNotifications
                            }
                            onClick={() =>
                              markNotificationRead(notification.id)
                            }
                            type="button"
                          >
                            Read
                          </button>
                        ) : null}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <EmptyState message="Notifications will appear here when workflows need attention." />
              )}
            </div>
          ) : null}

          {view.canManageEmailDispatch ? (
            <details className={s.editor}>
              <summary>
                Send an email<span aria-hidden="true">＋</span>
              </summary>
              <div className={s.editorBody}>
                <div className="mb-4">
                  <h3 className="m-0 text-base font-semibold">Send an email</h3>
                  <p className="mt-1 mb-0 text-sm text-[var(--muted)]">
                    Send a message from your workspace. Delivery status appears
                    below.
                  </p>
                </div>
                <div className="grid gap-3">
                  <FormField
                    label="Recipient"
                    onChange={(value) =>
                      setEmailDispatchForm((current) => ({
                        ...current,
                        recipientEmail: value,
                      }))
                    }
                    value={emailDispatchForm.recipientEmail}
                  />
                  <FormField
                    label="Subject"
                    onChange={(value) =>
                      setEmailDispatchForm((current) => ({
                        ...current,
                        subject: value,
                      }))
                    }
                    value={emailDispatchForm.subject}
                  />
                  <FormField
                    label="Body"
                    onChange={(value) =>
                      setEmailDispatchForm((current) => ({
                        ...current,
                        bodyText: value,
                      }))
                    }
                    value={emailDispatchForm.bodyText}
                  />
                  <div className="grid grid-cols-2 gap-3 max-[640px]:grid-cols-1">
                    <FormField
                      label="Linked record type (optional)"
                      onChange={(value) =>
                        setEmailDispatchForm((current) => ({
                          ...current,
                          entityType: value,
                        }))
                      }
                      value={emailDispatchForm.entityType}
                    />
                    <FormField
                      label="Linked record ID (optional)"
                      onChange={(value) =>
                        setEmailDispatchForm((current) => ({
                          ...current,
                          entityId: value,
                        }))
                      }
                      value={emailDispatchForm.entityId}
                    />
                  </div>
                  <button
                    className="inline-flex min-h-10 cursor-pointer items-center justify-center rounded-md bg-[var(--green-dark)] px-4 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
                    disabled={
                      formState !== "idle" ||
                      !view.canManageEmailDispatch ||
                      !emailDispatchForm.recipientEmail.trim() ||
                      !emailDispatchForm.subject.trim() ||
                      !emailDispatchForm.bodyText.trim()
                    }
                    onClick={requestEmailDispatch}
                    type="button"
                  >
                    {formState === "requesting-email-dispatch"
                      ? "Queueing"
                      : "Send email"}
                  </button>
                </div>
              </div>
            </details>
          ) : null}
        </div>

        <details className={s.editor}>
          <summary>
            Notification preferences<span aria-hidden="true">＋</span>
          </summary>
          <div className={s.editorBody}>
            {view.canManageNotifications ? (
              <div className="rounded-[12px] border border-[rgb(16_20_15_/_8%)] bg-[#fffdf7] p-4">
                <div className="mb-4">
                  <h3 className="m-0 text-base font-semibold">Preference</h3>
                  <p className="mt-1 mb-0 text-sm text-[var(--muted)]">
                    Choose which alerts you receive in Ordra and by email.
                  </p>
                </div>
                <div className="grid gap-3">
                  <FormSelect
                    label="Notification type"
                    onChange={(value) => {
                      const preference = view.preferenceRows.find(
                        (item) => item.notificationType === value,
                      );
                      setNotificationPreferenceForm({
                        emailEnabled: preference?.emailEnabled ?? false,
                        inAppEnabled: preference?.inAppEnabled ?? true,
                        notificationType: value,
                      });
                    }}
                    options={view.notificationTypeOptions}
                    value={notificationPreferenceForm.notificationType}
                  />
                  <label className="flex min-h-10 items-center gap-3 rounded-[10px] border border-[rgb(16_20_15_/_10%)] bg-[#fffaf0] px-3 text-sm font-semibold text-[var(--ink)]">
                    <input
                      checked={notificationPreferenceForm.inAppEnabled}
                      className="size-4 accent-[var(--green-dark)]"
                      onChange={(event) =>
                        setNotificationPreferenceForm((current) => ({
                          ...current,
                          inAppEnabled: event.target.checked,
                        }))
                      }
                      type="checkbox"
                    />
                    In-app alerts
                  </label>
                  <label className="flex min-h-10 items-center gap-3 rounded-[10px] border border-[rgb(16_20_15_/_10%)] bg-[#fffaf0] px-3 text-sm font-semibold text-[var(--ink)]">
                    <input
                      checked={notificationPreferenceForm.emailEnabled}
                      className="size-4 accent-[var(--green-dark)]"
                      onChange={(event) =>
                        setNotificationPreferenceForm((current) => ({
                          ...current,
                          emailEnabled: event.target.checked,
                        }))
                      }
                      type="checkbox"
                    />
                    Email alerts
                  </label>
                  <button
                    className="inline-flex min-h-10 cursor-pointer items-center justify-center rounded-md bg-[var(--green-dark)] px-4 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
                    disabled={
                      formState !== "idle" || !view.canManageNotifications
                    }
                    onClick={saveNotificationPreference}
                    type="button"
                  >
                    {formState === "saving-notification-preference"
                      ? "Saving"
                      : "Save preference"}
                  </button>
                </div>
              </div>
            ) : null}

            {view.canManageEmailDispatch ? (
              <OperationList
                empty="Emails will appear here after you send a message."
                rows={view.emailDispatchRows}
                title="Recent email dispatches"
              />
            ) : null}
          </div>
        </details>
      </div>
    </PanelShell>
  );
}

function BillingPanel({
  createPaymentLink,
  formState,
  verifyInvoicePayment,
  view,
}: {
  createPaymentLink: (invoiceId: string) => void;
  formState: string;
  verifyInvoicePayment: (invoiceId: string) => void;
  view: ReturnType<typeof buildSettingsView>;
}) {
  return (
    <PanelShell kicker={view.billingMeta} title="Subscription billing">
      <div className="grid gap-4">
        <div className="grid grid-cols-[minmax(0,0.42fr)_minmax(0,0.58fr)] gap-4 max-[1120px]:grid-cols-1">
          <div className="rounded-[12px] border border-[rgb(16_20_15_/_8%)] bg-[#fffdf7] p-4">
            <div className="mb-4">
              <h3 className="m-0 text-base font-semibold">Current plan</h3>
              <p className="mt-1 mb-0 text-sm text-[var(--muted)]">
                Your current plan and access status.
              </p>
            </div>
            {view.subscription ? (
              <div className="grid gap-3">
                <StatusLine label="Plan" value={view.subscription.plan} />
                <StatusLine label="Status" value={view.subscription.status} />
                <StatusLine label="Period" value={view.subscription.period} />
                <StatusLine label="Price" value={view.subscription.price} />
              </div>
            ) : (
              <EmptyState message="No subscription is available for this workspace. Contact the Ordra team for help." />
            )}
          </div>

          <div className="rounded-[12px] border border-[rgb(16_20_15_/_8%)] bg-[#fffdf7] p-4">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div>
                <h3 className="m-0 text-base font-semibold">
                  Subscription invoices
                </h3>
                <p className="mt-1 mb-0 text-sm text-[var(--muted)]">
                  Invoices for your Ordra subscription.
                </p>
              </div>
              <span className="shrink-0 whitespace-nowrap rounded-full bg-[rgb(0_123_95_/_8%)] px-3 py-1 text-xs font-bold text-[var(--green-dark)]">
                {view.billingInvoiceRows.length} invoices
              </span>
            </div>
            {view.billingInvoiceRows.length > 0 ? (
              <div className="grid gap-2">
                {view.billingInvoiceRows.map((invoice) => (
                  <div
                    className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 rounded-[12px] border border-[rgb(16_20_15_/_8%)] bg-[#fffaf7] px-4 py-3 text-sm max-[760px]:grid-cols-1"
                    key={invoice.id}
                  >
                    <div>
                      <strong className="block">{invoice.reference}</strong>
                      <span className="text-[var(--muted)]">
                        {invoice.amount} - due {invoice.dueDate}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center justify-end gap-2 max-[760px]:justify-start">
                      <StatusPill state={invoice.status} />
                      {invoice.canPay ? (
                        <button
                          className="min-h-8 cursor-pointer rounded-md border border-[rgb(16_20_15_/_10%)] bg-[#fffdf7] px-3 text-xs font-bold text-[var(--green-dark)] disabled:cursor-not-allowed disabled:opacity-55"
                          disabled={formState !== "idle" || !view.canPayBilling}
                          onClick={() => createPaymentLink(invoice.id)}
                          type="button"
                        >
                          Pay invoice
                        </button>
                      ) : null}
                      {invoice.canVerify ? (
                        <button
                          className="min-h-8 cursor-pointer rounded-md border border-[rgb(16_20_15_/_10%)] bg-[#fffdf7] px-3 text-xs font-bold text-[var(--green-dark)] disabled:cursor-not-allowed disabled:opacity-55"
                          disabled={formState !== "idle" || !view.canPayBilling}
                          onClick={() => verifyInvoicePayment(invoice.id)}
                          type="button"
                        >
                          Verify
                        </button>
                      ) : null}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState message="You have no subscription invoices yet." />
            )}
          </div>
        </div>
      </div>
    </PanelShell>
  );
}

function PanelShell({
  action,
  children,
  kicker,
  title,
}: {
  action?: ReactNode;
  children: ReactNode;
  kicker: string;
  title: string;
}) {
  const panelDescription = (
    {
      "Country & currency":
        "Set the regional preferences used across your workspace.",
      "Branches and warehouses":
        "Manage where your team works and where stock is held.",
      "Team & permissions":
        "Review your team, invite members and manage their access.",
      "Accounts, taxes & banking":
        "Set up your accounts first, then connect them to invoices and payments.",
      "Templates & documents":
        "Manage document templates and review generated documents.",
      "Data & support":
        "Export business records, manage support access and set retention rules.",
      "Notifications & email":
        "Review notifications and manage how messages are delivered.",
      "Subscription billing": "Review your plan, invoices and payment status.",
      "References issued by Ordra":
        "Choose how new orders, invoices and other documents are numbered.",
      "Audit history": "See who changed a record and when the change happened.",
    } as Record<string, string>
  )[title];
  return (
    <article className={s.panel}>
      <div className="mb-5 grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3 max-[760px]:grid-cols-1">
        <div>
          <p className="m-0 text-xs font-black uppercase tracking-[0.12em] text-[var(--muted)]">
            {kicker}
          </p>
          <h2
            className={`${displayFont} mt-2 mb-0 text-[1.45rem] font-[420] leading-tight tracking-normal`}
          >
            {title}
          </h2>
          {panelDescription && (
            <p className={s.panelDescription}>{panelDescription}</p>
          )}
        </div>
        {action ? <div>{action}</div> : null}
      </div>
      {children}
    </article>
  );
}

function SettingGroup({
  children,
  title,
}: {
  children: ReactNode;
  title: string;
}) {
  return (
    <article className="rounded-[12px] border border-[rgb(16_20_15_/_8%)] bg-[#fffdf7] p-4">
      <h3 className={`${displayFont} m-0 text-[1.05rem] font-[520]`}>
        {title}
      </h3>
      <div className="mt-3 divide-y divide-[rgb(16_20_15_/_7%)]">
        {children}
      </div>
    </article>
  );
}

function SettingRow({
  detail,
  label,
  tone = "neutral",
  value,
}: {
  detail: string;
  label: string;
  tone?: "calm" | "neutral" | "warn";
  value: string;
}) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_minmax(120px,auto)] items-center gap-4 py-3 text-sm max-[620px]:grid-cols-1">
      <div>
        <strong className="block">{label}</strong>
        <span className="text-[var(--muted)]">{detail}</span>
      </div>
      <span
        className={`justify-self-end rounded-full px-3 py-1 text-xs font-bold max-[620px]:justify-self-start ${
          tone === "calm"
            ? "bg-[rgb(0_123_95_/_8%)] text-[var(--green-dark)]"
            : tone === "warn"
              ? "bg-[rgb(185_108_0_/_10%)] text-[var(--amber-text)]"
              : "border border-[rgb(16_20_15_/_9%)] bg-[#fffaf0] text-[var(--muted)]"
        }`}
      >
        {value}
      </span>
    </div>
  );
}

const taxTypeLabels: Record<string, string> = {
  EXEMPT: "Exempt",
  OTHER: "Other tax",
  SALES_TAX: "Sales tax",
  VAT: "VAT",
  WITHHOLDING: "Withholding tax",
};

function buildSettingsView(data: SettingsData | null) {
  const userPermissions = data?.context.permissions ?? [];
  const canReadRoles = hasPermission(userPermissions, "access.roles.read");
  const canReadExports =
    hasPermission(userPermissions, "exports.manage") ||
    hasPermission(userPermissions, "operations.data_export.manage");
  const canReadFiles = hasPermission(userPermissions, "files.read");
  const canManageDataExport = hasPermission(
    userPermissions,
    "operations.data_export.manage",
  );
  const canManageDocuments = hasPermission(userPermissions, "documents.manage");
  const canManageEmailDispatch = hasPermission(
    userPermissions,
    "email.dispatch.manage",
  );
  const canManageMasterData = hasPermission(
    userPermissions,
    "master_data.manage",
  );
  const canManageFinancePosting = hasPermission(
    userPermissions,
    "finance.ledger.manage",
  );
  const canManageMembers = hasPermission(
    userPermissions,
    "identity.members.manage",
  );
  const canManageNotifications = hasPermission(
    userPermissions,
    "notifications.read",
  );
  const canManageRetention = hasPermission(
    userPermissions,
    "operations.retention.manage",
  );
  const canManageRoles = hasPermission(userPermissions, "access.roles.manage");
  const canManageSupportAccess = hasPermission(
    userPermissions,
    "operations.support_access.manage",
  );
  const canManageTenantStructure = hasPermission(
    userPermissions,
    "tenant.structure.manage",
  );
  const canPayBilling = hasPermission(
    userPermissions,
    "operations.billing.pay",
  );
  const failedWork =
    (data?.health?.jobs.failedJobCount ?? 0) +
    (data?.health?.communication.failedEmailDispatchCount ?? 0);
  const queuedWork =
    (data?.health?.jobs.queuedJobCount ?? 0) +
    (data?.health?.queuedWork.queuedExportCount ?? 0) +
    (data?.health?.queuedWork.queuedDocumentRenderCount ?? 0) +
    (data?.health?.queuedWork.queuedReportSnapshotCount ?? 0);
  const activeBranches =
    data?.structure?.branches.filter((branch) => branch.isActive).length ?? 0;
  const activeWarehouses =
    data?.structure?.warehouses.filter((warehouse) => warehouse.isActive)
      .length ?? 0;
  const assignedRoles = data?.context.membership.roles ?? [];
  const roles = data?.roles ?? [];
  const permissions = canReadRoles
    ? (data?.permissions.map((permission) => permission.key) ?? [])
    : userPermissions;
  const permissionGroups = groupPermissions(permissions);
  const marketSummary = `${data?.market?.countryCode ?? data?.context.tenant.countryCode ?? "-"} / ${data?.market?.baseCurrency ?? data?.context.tenant.baseCurrency ?? "-"}`;
  const structureMeta = data?.structure
    ? `${activeBranches} branches / ${activeWarehouses} warehouses`
    : "Not available";
  const accessSummary = canReadRoles
    ? `${roles.length} roles / ${permissions.length} permissions`
    : `${assignedRoles.length} assigned roles`;

  return {
    accessRows: [
      {
        detail:
          data?.context.user.displayName ??
          data?.context.user.email ??
          "Signed out",
        label: "User",
        value: data?.context.user.email ?? "-",
      },
      {
        detail: `${assignedRoles.length} assigned roles`,
        label: "Role",
        value: assignedRoles[0]?.name ?? "-",
      },
      {
        detail: "Branches and warehouses visible to this membership",
        label: "Scopes",
        value: `${data?.context.membership.branchScopes.length ?? 0}/${data?.context.membership.warehouseScopes.length ?? 0}`,
      },
      {
        detail: data?.context.session.expiresAt
          ? `Expires ${formatDateTime(data.context.session.expiresAt)}`
          : "No active session",
        label: "Session",
        value: data?.context.membership.status ?? "-",
      },
    ],
    accessSummary,
    accessSummaryRows: [
      {
        detail: "Users currently enabled in this workspace",
        label: "Active members",
        value: data?.health
          ? String(data.health.users.activeMembershipCount)
          : "Not available",
      },
      {
        detail: "Memberships retained but unable to operate",
        label: "Disabled members",
        value: data?.health
          ? String(data.health.users.disabledMembershipCount)
          : "Not available",
      },
      {
        detail: "Roles configured for this workspace",
        label: "Workspace roles",
        value: canReadRoles ? String(roles.length) : "Not available",
      },
      {
        detail: canReadRoles
          ? "Permission keys available to this workspace"
          : "Your permission keys returned by /auth/me",
        label: "Permission keys",
        value: String(permissions.length),
      },
    ],
    accessStatus: data?.context.membership.status ?? "Unknown",
    accountTypeOptions: [
      "ASSET",
      "LIABILITY",
      "EQUITY",
      "INCOME",
      "EXPENSE",
    ].map((value) => ({ label: value, value })),
    bankAccountRows: (data?.bankAccounts ?? []).map((account) => ({
      currency: account.currencyCode,
      detail: [
        account.bankName ?? "Bank",
        account.accountNumberMasked ?? "No masked number",
      ].join(" / "),
      name: account.name,
    })),
    branchOptions: (data?.structure?.branches ?? []).map((branch) => ({
      label: `${branch.code} - ${branch.name}`,
      value: branch.id,
    })),
    branchOptionsWithAny: [
      { label: "All branches", value: "" },
      ...(data?.structure?.branches ?? []).map((branch) => ({
        label: `${branch.code} - ${branch.name}`,
        value: branch.id,
      })),
    ],
    billingMeta: data?.currentSubscription
      ? `${data.currentSubscription.platformPlan.name} / ${humanize(data.currentSubscription.status)}`
      : "No subscription",
    billingInvoiceRows: (data?.platformInvoices ?? [])
      .slice(0, 6)
      .map((invoice) => ({
        amount: formatMoney(invoice.amountMinor, invoice.currencyCode),
        canPay: !["CONFIRMED_PAID", "CANCELLED"].includes(invoice.status),
        canVerify: Boolean(
          invoice.paymentProvider || invoice.paymentCheckoutUrl,
        ),
        dueDate: formatDateTime(invoice.dueDate),
        id: invoice.id,
        reference: invoice.reference,
        status: humanize(invoice.status),
      })),
    canManageDataExport,
    canReadExports,
    canReadFiles,
    canManageDocuments,
    canManageEmailDispatch,
    canManageMasterData,
    canManageFinancePosting,
    canManageMembers,
    canReadRoles,
    canManageNotifications,
    canManageRetention,
    canManageRoles,
    canManageSupportAccess,
    canManageTenantStructure,
    canPayBilling,
    healthRows: [
      {
        danger: failedWork > 0,
        detail: "Background jobs that did not complete",
        label: "Failed jobs",
        value: String(data?.health?.jobs.failedJobCount ?? 0),
      },
      {
        danger: (data?.health?.communication.failedEmailDispatchCount ?? 0) > 0,
        detail: "Emails that could not be sent",
        label: "Emails needing attention",
        value: String(
          data?.health?.communication.failedEmailDispatchCount ?? 0,
        ),
      },
      {
        danger: false,
        detail: "People who can currently use this workspace",
        label: "Active members",
        value: String(data?.health?.users.activeMembershipCount ?? 0),
      },
      {
        danger: (data?.health?.users.disabledMembershipCount ?? 0) > 0,
        detail: "Disabled memberships kept for audit history",
        label: "Disabled members",
        value: String(data?.health?.users.disabledMembershipCount ?? 0),
      },
    ],
    failedWork,
    healthAvailable: Boolean(data?.health),
    chartAccountRows: (data?.chartAccounts ?? []).map((account) => ({
      code: account.code,
      detail: `${account.accountType} / ${account.isPosting ? "Posting" : "Header"}`,
      name: account.name,
    })),
    postingAccountRows: data?.postingAccountReadiness ?? [],
    postingAccountOptions: (data?.chartAccounts ?? [])
      .filter((account) => account.isActive && account.isPosting)
      .map((account) => ({
        accountType: account.accountType,
        id: account.id,
        label: `${account.code} — ${account.name}`,
      })),
    documentMeta: `${data?.documentTemplates.length ?? 0} templates / ${data?.documentRenders.length ?? 0} renders`,
    documentRenderRows: (data?.documentRenders ?? [])
      .slice(0, 5)
      .map((render) => ({
        createdAt: formatDateTime(render.createdAt),
        entityId: render.entityId,
        entityType: humanize(render.entityType),
        fileName: render.file?.fileName,
        fileId: render.status === "RENDERED" ? render.fileId : null,
        errorMessage: render.errorMessage,
        id: render.id,
        status: humanize(render.status),
      })),
    documentTemplateRows: (data?.documentTemplates ?? []).map((template) => ({
      documentType: humanize(template.documentType),
      id: template.id,
      isDefault: template.isDefault,
      name: template.name,
      raw: template,
      version: template.version,
    })),
    documentTypeOptions: [
      "INVOICE",
      "CREDIT_NOTE",
      "PURCHASE_ORDER",
      "PURCHASE_RECEIPT",
      "DISPATCH",
    ].map((value) => ({ label: humanize(value), value })),
    documentSourceOptionsByType: {
      CREDIT_NOTE: sourceOptions(
        data?.creditNotes.map((creditNote) => ({
          detail: `${creditNote.customer.name} - ${formatMoney(
            creditNote.grandTotalMinor,
            creditNote.currencyCode,
          )} - ${humanize(creditNote.status)}`,
          id: creditNote.id,
          reference: creditNote.reference,
        })),
      ),
      DISPATCH: sourceOptions(
        data?.salesOrders.flatMap((order) =>
          (order.dispatches ?? []).map((dispatch) => ({
            detail: `${order.customer.name} - ${humanize(dispatch.status)} - ${order.reference}`,
            id: dispatch.id,
            reference: dispatch.reference,
          })),
        ),
      ),
      INVOICE: sourceOptions(
        data?.salesInvoices.map((invoice) => ({
          detail: `${invoice.customer.name} - ${formatMoney(
            invoice.grandTotalMinor,
            invoice.currencyCode,
          )} - ${humanize(invoice.status)}`,
          id: invoice.id,
          reference: invoice.reference,
        })),
      ),
      PURCHASE_ORDER: sourceOptions(
        data?.purchaseOrders.map((order) => ({
          detail: `${order.supplier.name} - ${formatMoney(
            order.grandTotalMinor,
            order.currencyCode,
          )} - ${humanize(order.status)}`,
          id: order.id,
          reference: order.reference,
        })),
      ),
      PURCHASE_RECEIPT: sourceOptions(
        data?.purchaseOrders.flatMap((order) =>
          (order.receipts ?? []).map((receipt) => ({
            detail: `${order.supplier.name} - ${humanize(receipt.status)} - ${order.reference}`,
            id: receipt.id,
            reference: receipt.reference,
          })),
        ),
      ),
    } as Record<string, Array<{ label: string; value: string }>>,
    communicationMeta: [
      canManageNotifications
        ? `${data?.unreadNotificationCount ?? 0} unread`
        : null,
      canManageEmailDispatch
        ? `${data?.emailDispatches.length ?? 0} email jobs`
        : null,
    ]
      .filter(Boolean)
      .join(" / "),
    emailDispatchRows: (data?.emailDispatches ?? [])
      .slice(0, 5)
      .map((email) => ({
        detail: `${email.recipientEmail} - ${formatDateTime(email.createdAt)}${email.errorMessage ? ` · ${email.errorMessage}` : ""}`,
        id: email.id,
        meta: humanize(email.status),
        title: email.subject,
      })),
    financeSetupMeta: `${data?.chartAccounts.length ?? 0} accounts / ${data?.taxCodes.length ?? 0} tax codes / ${data?.bankAccounts.length ?? 0} banks`,
    ledgerAccountOptionsWithBlank: [
      { label: "No ledger account", value: "" },
      ...(data?.chartAccounts ?? [])
        .filter((account) => account.isPosting)
        .map((account) => ({
          label: `${account.code} - ${account.name}`,
          value: account.id,
        })),
    ],
    marketSummary,
    operationsMeta: [
      canManageDataExport && !hasPermission(userPermissions, "exports.manage")
        ? "Tenant exports"
        : null,
      canReadExports ? `${data?.exportJobsPage.total ?? 0} exports` : null,
      canManageSupportAccess
        ? `${data?.supportAccessGrants.length ?? 0} support grants`
        : null,
      canManageRetention
        ? `${data?.retentionPolicies.length ?? 0} policies`
        : null,
    ]
      .filter(Boolean)
      .join(" / "),
    notificationRows: (data?.notifications ?? []).slice(0, 5).map((item) => ({
      body: item.body,
      createdAt: formatDateTime(item.createdAt),
      id: item.id,
      read: Boolean(item.readAt),
      state: item.readAt ? "Read" : "Unread",
      title: item.title,
      type: humanize(item.notificationType),
    })),
    notificationTypeOptions: [
      "APPROVAL_NEEDED",
      "LOW_STOCK",
      "OVERDUE_BALANCE",
      "JOB_DONE",
      "JOB_FAILED",
      "DOCUMENT_READY",
      "SYSTEM_ALERT",
    ].map((value) => ({ label: humanize(value), value })),
    permissionCount: permissions.length,
    permissionGroups,
    permissionOptions: (data?.permissions ?? []).map((permission) => ({
      label: permissionLabel(permission.key),
      value: permission.key,
    })),
    permissionOptionsWithBlank: [
      { label: "No initial permission", value: "" },
      ...(data?.permissions ?? []).map((permission) => ({
        label: permissionLabel(permission.key),
        value: permission.key,
      })),
    ],
    preferenceRows: (data?.notificationPreferences ?? []).map((preference) => ({
      emailEnabled: preference.emailEnabled,
      inAppEnabled: preference.inAppEnabled,
      notificationType: preference.notificationType,
    })),
    queueRows: [
      {
        danger: (data?.health?.jobs.queuedJobCount ?? 0) > 0,
        detail: "Background jobs waiting to run",
        label: "Queued jobs",
        value: String(data?.health?.jobs.queuedJobCount ?? 0),
      },
      {
        danger: (data?.health?.queuedWork.queuedExportCount ?? 0) > 0,
        detail: "Business exports waiting to start",
        label: "Queued exports",
        value: String(data?.health?.queuedWork.queuedExportCount ?? 0),
      },
      {
        danger: (data?.health?.queuedWork.queuedDocumentRenderCount ?? 0) > 0,
        detail: "Documents waiting to be generated",
        label: "Queued documents",
        value: String(data?.health?.queuedWork.queuedDocumentRenderCount ?? 0),
      },
      {
        danger: (data?.health?.queuedWork.queuedReportSnapshotCount ?? 0) > 0,
        detail: "Report snapshots waiting",
        label: "Queued reports",
        value: String(data?.health?.queuedWork.queuedReportSnapshotCount ?? 0),
      },
    ],
    memberOptions: (data?.members ?? []).map((member) => ({
      label: `${member.user.displayName ?? member.user.email} - ${member.status}`,
      value: member.id,
    })),
    memberRows: (data?.members ?? []).map((member) => ({
      needsInvitation: Boolean(member.invitationExpiresAt),
      detail: [
        `${member.roles.length} roles`,
        `${member.branchScopes.length} branches`,
        `${member.warehouseScopes.length} warehouses`,
      ].join(" / "),
      email: member.user.email,
      id: member.id,
      isCurrent: member.id === data?.context.membership.id,
      name: member.user.displayName ?? member.user.email,
      roles: member.roles.map(({ role }) => ({
        id: role.id,
        isSystem: role.isSystem,
        name: role.name,
      })),
      status: member.status,
    })),
    roleOptions: roles.map((role) => ({
      label: role.name,
      value: role.id,
    })),
    roleRows: roles.map((role) => ({
      detail: `${role.permissions.length} permissions - ${role.description ?? "Workspace access role"}`,
      id: role.id,
      kind: role.isSystem ? "System" : "Custom",
      name: role.name,
      permissions: role.permissions.map(({ permission }) => permission.key),
    })),
    retentionRows: (data?.retentionPolicies ?? []).map((policy) => ({
      detail: `${policy.retainForDays} days${policy.legalHold ? " / legal hold" : ""}`,
      id: policy.id,
      meta: policy.isEnabled ? "Active" : "Disabled",
      title: humanize(policy.subject),
    })),
    retentionSubjectOptions: [
      "AUDIT_EVENTS",
      "STORED_FILES",
      "EXPORT_JOBS",
      "DOCUMENT_RENDERS",
      "BACKGROUND_JOBS",
    ].map((value) => ({ label: humanize(value), value })),
    scopeRows: [
      ...(data?.context.membership.branchScopes ?? []).map((branch) => ({
        code: branch.code,
        kind: "Branch",
        name: branch.name,
        state: branch.isActive ? "Active" : "Inactive",
      })),
      ...(data?.context.membership.warehouseScopes ?? []).map((warehouse) => ({
        code: warehouse.code,
        kind: "Warehouse",
        name: warehouse.name,
        state: warehouse.isActive ? "Active" : "Inactive",
      })),
    ],
    setupRows:
      data?.health && data.market && data.structure
        ? [
            {
              detail: `${data?.market?.countryCode ?? "-"} / ${data?.market?.baseCurrency ?? "-"}`,
              done: Boolean(
                data?.market?.countryCode && data?.market?.baseCurrency,
              ),
              label: "Market settings",
            },
            {
              detail: `${activeBranches} branches and ${activeWarehouses} warehouses`,
              done: activeBranches > 0 && activeWarehouses > 0,
              label: "Operating structure",
            },
            {
              detail: `${roles.length} roles and ${permissions.length} permissions`,
              done: roles.length > 0 && permissions.length > 0,
              label: "Access controls",
            },
            {
              detail: `${failedWork} failed work items`,
              done: failedWork === 0,
              label: "System health",
            },
          ].filter(
            (row) =>
              row.label !== "Access controls" ||
              hasPermission(userPermissions, "access.roles.read"),
          )
        : [],
    structureMeta,
    supportGrantRows: (data?.supportAccessGrants ?? [])
      .slice(0, 5)
      .map((grant) => ({
        detail: `${grant.reason} - expires ${formatDateTime(grant.expiresAt)}`,
        id: grant.id,
        meta: humanize(grant.status),
        status: grant.status,
        title: grant.supportOperatorEmail ?? "Support operator",
      })),
    subscription: data?.currentSubscription
      ? {
          period:
            formatDateTime(data.currentSubscription.currentPeriodStart) ===
            formatDateTime(data.currentSubscription.currentPeriodEnd)
              ? "No billing period scheduled"
              : `${formatDateTime(data.currentSubscription.currentPeriodStart)} – ${formatDateTime(data.currentSubscription.currentPeriodEnd)}`,
          plan: data.currentSubscription.platformPlan.name,
          price: data.currentSubscription.effectivePrice
            ? formatMoney(
                data.currentSubscription.effectivePrice.priceMinor,
                data.currentSubscription.effectivePrice.currencyCode,
              )
            : "-",
          status: humanize(data.currentSubscription.status),
        }
      : null,
    structureRows: [
      ...(data?.structure?.branches ?? []).map((branch) => ({
        branchId: null,
        code: branch.code,
        detail: "Operating branch",
        id: branch.id,
        kind: "Branch",
        name: branch.name,
        state: branch.isActive ? "Active" : "Inactive",
      })),
      ...(data?.structure?.warehouses ?? []).map((warehouse) => ({
        branchId: warehouse.branchId,
        code: warehouse.code,
        detail:
          data?.structure?.branches.find(
            (branch) => branch.id === warehouse.branchId,
          )?.name ?? "No branch assigned",
        id: warehouse.id,
        kind: "Warehouse",
        name: warehouse.name,
        state: warehouse.isActive ? "Active" : "Inactive",
      })),
    ],
    taxCodeRows: (data?.taxCodes ?? []).map((taxCode) => ({
      code: taxCode.code,
      detail: `${taxCode.name} · ${taxTypeLabels[taxCode.taxType] ?? taxCode.taxType}${taxCode.isActive ? "" : " · Off"}`,
      id: taxCode.id,
      isActive: taxCode.isActive,
      rate: formatRate(taxCode.ratePercent),
    })),
    // Withholding tax can't be used on orders yet, so it is not offered.
    taxTypeOptions: ["SALES_TAX", "VAT", "EXEMPT", "OTHER"].map((value) => ({
      label: taxTypeLabels[value],
      value,
    })),
    warehouseOptionsWithAny: [
      { label: "All warehouses", value: "" },
      ...(data?.structure?.warehouses ?? []).map((warehouse) => ({
        label: `${warehouse.code} - ${warehouse.name}`,
        value: warehouse.id,
      })),
    ],
    workspaceRows: [
      {
        detail: "The business this workspace belongs to",
        label: "Workspace name",
        value: data?.context.tenant.name ?? data?.health?.tenant.name ?? "-",
      },
      {
        detail: "Use this identifier when signing in",
        label: "Workspace slug",
        value: data?.health?.tenant.slug ?? data?.context.tenant.slug ?? "-",
      },
      {
        detail: "Whether your workspace is active",
        label: "Tenant status",
        value: data?.context.tenant.status ?? "-",
      },
      {
        detail: "Queued background jobs and async work waiting to run",
        label: "Work in progress",
        value: data?.health ? String(queuedWork) : "Not available",
      },
    ],
    workspaceName:
      data?.context.tenant.name ?? data?.health?.tenant.name ?? "-",
    unreadNotificationCount: data?.unreadNotificationCount ?? 0,
  };
}

function isSettingsPanelAvailable(permissions: string[], panel: SettingsPanel) {
  const allowed = (permission: string) =>
    hasPermission(permissions, permission);

  switch (panel) {
    case "workspace":
      return true;
    case "market":
    case "numbering":
    case "structure":
    case "health":
      return allowed("tenant.structure.manage");
    case "finance":
      return allowed("master_data.read");
    case "documents":
      return allowed("documents.manage");
    case "operations":
      return [
        "operations.data_export.manage",
        "exports.manage",
        "operations.support_access.manage",
        "operations.retention.manage",
      ].some(allowed);
    case "communications":
      return allowed("notifications.read") || allowed("email.dispatch.manage");
    case "billing":
      return allowed("operations.billing.read");
    case "access":
      return (
        allowed("identity.members.manage") ||
        allowed("access.roles.read") ||
        allowed("access.roles.manage")
      );
    case "audit":
      return allowed("audit.events.read");
  }
}

async function loadSettings(
  accessToken: string,
  requireBilling = false,
  allowPartial = false,
): Promise<SettingsData> {
  const context = await ordraApi.me(accessToken);
  const allowed = (permission: string) =>
    hasPermission(context.permissions, permission);
  const sectionErrors: SettingsData["sectionErrors"] = {};
  function loadSection<T>(
    panel: SettingsPanel,
    permission: string,
    read: () => Promise<T>,
    fallback: T,
  ): Promise<T> {
    if (!allowed(permission)) return Promise.resolve(fallback);

    return read().catch((error) => {
      if (error instanceof ApiError && error.status === 401) throw error;
      if (requireBilling && panel === "billing") throw error;
      if (!allowPartial) {
        if (panel === "billing") return fallback;
        throw error;
      }

      sectionErrors[panel] =
        "Current data for this section could not be loaded. Retry to check the latest settings.";
      return fallback;
    });
  }
  const [
    health,
    market,
    marketProfiles,
    documentSequences,
    structure,
    members,
    roles,
    permissions,
    chartAccounts,
    postingAccountReadiness,
    taxCodes,
    bankAccounts,
    documentTemplates,
    documentRenders,
    exportJobsPage,
    supportAccessGrants,
    retentionPolicies,
    notificationItems,
    notificationCount,
    notificationPreferences,
    emailDispatches,
    currentSubscription,
    platformInvoices,
    creditNotes,
    purchaseOrders,
    salesInvoices,
    salesOrders,
  ] = await Promise.all([
    loadSection(
      "health",
      "tenant.structure.manage",
      () => ordraApi.tenantHealth(accessToken),
      null,
    ),
    loadSection(
      "market",
      "tenant.structure.manage",
      () => ordraApi.tenantMarketSettings(accessToken),
      null,
    ),
    loadSection(
      "market",
      "tenant.structure.manage",
      () => ordraApi.tenantMarketProfiles(accessToken),
      [] as TenantMarketProfile[],
    ),
    loadSection(
      "numbering",
      "tenant.structure.manage",
      () => ordraApi.documentSequences(accessToken),
      [] as DocumentSequence[],
    ),
    loadSection(
      "structure",
      "tenant.structure.manage",
      () => ordraApi.tenantStructure(accessToken),
      null,
    ),
    loadSection(
      "access",
      "identity.members.manage",
      () => ordraApi.identityMembers(accessToken),
      [] as IdentityMember[],
    ),
    loadSection(
      "access",
      "access.roles.read",
      () => ordraApi.accessRoles(accessToken),
      [] as AccessRole[],
    ),
    loadSection(
      "access",
      "access.roles.read",
      () => ordraApi.accessPermissions(accessToken),
      [] as AccessPermission[],
    ),
    loadSection(
      "finance",
      "master_data.read",
      () => ordraApi.masterDataChartAccounts(accessToken),
      [] as MasterDataChartAccount[],
    ),
    loadSection(
      "finance",
      "master_data.read",
      () => ordraApi.postingAccountReadiness(accessToken),
      [] as PostingAccountReadiness[],
    ),
    loadSection(
      "finance",
      "master_data.read",
      () => ordraApi.masterDataTaxCodes(accessToken),
      [] as MasterDataTaxCode[],
    ),
    loadSection(
      "finance",
      "master_data.read",
      () => ordraApi.masterDataBankAccounts(accessToken),
      [] as MasterDataBankAccount[],
    ),
    loadSection(
      "documents",
      "documents.manage",
      () => ordraApi.documentTemplates(accessToken),
      [] as DocumentTemplate[],
    ),
    loadSection(
      "documents",
      "documents.manage",
      () => ordraApi.documentRenders(accessToken),
      [] as DocumentRender[],
    ),
    loadSection(
      "operations",
      allowed("exports.manage")
        ? "exports.manage"
        : "operations.data_export.manage",
      () =>
        allowed("exports.manage")
          ? ordraApi.exportJobs(accessToken)
          : ordraApi.tenantExportJobsPage(accessToken, 1),
      {
        items: [],
        page: 1,
        pageSize: 20,
        total: 0,
        totalPages: 0,
      } as PaginatedResponse<ExportJob>,
    ),
    loadSection(
      "operations",
      "operations.support_access.manage",
      () => ordraApi.supportAccessGrants(accessToken),
      [] as SupportAccessGrant[],
    ),
    loadSection(
      "operations",
      "operations.retention.manage",
      () => ordraApi.retentionPolicies(accessToken),
      [] as RetentionPolicy[],
    ),
    loadSection(
      "communications",
      "notifications.read",
      () =>
        ordraApi
          .notifications(accessToken, { take: 25 })
          .then((result) => result.items),
      [] as NotificationItem[],
    ),
    loadSection(
      "communications",
      "notifications.read",
      () =>
        ordraApi
          .unreadNotificationCount(accessToken)
          .then((result) => result.unreadCount),
      0,
    ),
    loadSection(
      "communications",
      "notifications.read",
      () => ordraApi.notificationPreferences(accessToken),
      [] as NotificationPreference[],
    ),
    loadSection(
      "communications",
      "email.dispatch.manage",
      () => ordraApi.emailDispatches(accessToken),
      [] as EmailDispatch[],
    ),
    loadSection(
      "billing",
      "operations.billing.read",
      () => ordraApi.currentSubscription(accessToken),
      null,
    ),
    loadSection(
      "billing",
      "operations.billing.read",
      () => ordraApi.platformInvoices(accessToken),
      [] as PlatformSubscriptionInvoice[],
    ),
    allowed("sales.orders.read")
      ? ordraApi.salesCreditNotes(accessToken).catch(() => [])
      : [],
    allowed("purchasing.orders.read")
      ? ordraApi.purchaseOrders(accessToken).catch(() => [])
      : [],
    allowed("sales.orders.read")
      ? ordraApi.salesInvoices(accessToken).catch(() => [])
      : [],
    allowed("sales.orders.read")
      ? ordraApi.salesOrders(accessToken).catch(() => [])
      : [],
  ]);

  return {
    bankAccounts,
    chartAccounts,
    postingAccountReadiness,
    context,
    sectionErrors,
    creditNotes,
    currentSubscription,
    documentRenders,
    documentSequences,
    documentTemplates,
    exportJobs: exportJobsPage.items,
    exportJobsPage,
    health,
    market,
    marketProfiles,
    members,
    notifications: notificationItems,
    notificationPreferences,
    permissions,
    retentionPolicies,
    roles,
    structure,
    supportAccessGrants,
    taxCodes,
    emailDispatches,
    platformInvoices,
    purchaseOrders,
    salesInvoices,
    salesOrders,
    unreadNotificationCount: notificationCount,
  };
}

function sourceOptions(
  records:
    | Array<{
        detail: string;
        id: string;
        reference: string;
      }>
    | undefined,
) {
  const options =
    records?.map((record) => ({
      label: `${record.reference} - ${record.detail}`,
      value: record.id,
    })) ?? [];

  return [
    {
      label:
        options.length > 0 ? "Choose source record" : "No records available",
      value: "",
    },
    ...options,
  ];
}

function marketFormFromSettings(settings: SettingsData): MarketForm {
  const marketCode =
    settings.market?.market?.code ?? settings.market?.marketProfile?.code ?? "";
  const profile = settings.marketProfiles.find(
    (item) => item.code === marketCode,
  );
  return {
    baseCurrency: settings.market?.baseCurrency ?? "",
    countryCode: settings.market?.countryCode ?? "",
    enabledPaymentProviders: (
      settings.market?.enabledPaymentProviders ?? []
    ).filter((provider) => profile?.paymentProviders.includes(provider)),
    locale: settings.market?.locale ?? "",
    marketCode,
    taxLabel: settings.market?.taxLabel ?? "",
    timezone: settings.market?.timezone ?? "",
  };
}

function FormField({
  label,
  onChange,
  type = "text",
  value,
}: {
  label: string;
  onChange: (value: string) => void;
  type?: "date" | "text";
  value: string;
}) {
  return (
    <label className="grid gap-1 text-sm">
      <span className="font-semibold text-[var(--muted)]">{label}</span>
      <input
        className="min-h-10 rounded-[10px] border border-[var(--field-border)] bg-[#fffaf0] px-3 font-semibold text-[var(--ink)]"
        onChange={(event) => onChange(event.target.value)}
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
        className="min-h-10 rounded-[10px] border border-[var(--field-border)] bg-[#fffaf0] px-3 font-semibold text-[var(--ink)]"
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

function groupPermissions(permissions: string[]) {
  const groups = permissions.reduce<Record<string, string[]>>(
    (grouped, permission) => {
      const key = permissionArea(permission);
      grouped[key] = [...(grouped[key] ?? []), permission];
      return grouped;
    },
    {},
  );

  return Object.entries(groups)
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([label, items]) => ({
      items: items.sort(),
      label,
    }));
}

function permissionArea(permission: string) {
  const [area] = permission.split(/[.:]/);

  return area
    ? area.replace(/_/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase())
    : "General";
}

function errorMessage(error: unknown, fallback: string) {
  if (error instanceof ApiError) {
    return error.message;
  }

  return fallback;
}

function HealthPanel({
  rows,
  title,
}: {
  rows: Array<{
    danger: boolean;
    detail: string;
    label: string;
    value: string;
  }>;
  title: string;
}) {
  return (
    <article className="rounded-[14px] border border-[rgb(16_20_15_/_9%)] bg-[#fffaf1] p-5 shadow-[0_12px_35px_rgb(37_32_20_/_5%)]">
      <h2 className={`${displayFont} m-0 mb-4 text-[1.14rem] font-[520]`}>
        {title}
      </h2>
      <div className="grid gap-2">
        {rows.map((row) => (
          <div
            className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-[12px] border border-[rgb(16_20_15_/_8%)] bg-[#fffdf7] p-4 text-sm"
            key={row.label}
          >
            <div>
              <strong className="block">{row.label}</strong>
              <span className="text-[var(--muted)]">{row.detail}</span>
            </div>
            <span
              className={`rounded-full px-3 py-1 text-xs font-bold ${
                row.danger
                  ? "bg-[rgb(185_108_0_/_10%)] text-[var(--amber-text)]"
                  : "bg-[rgb(0_123_95_/_8%)] text-[var(--green-dark)]"
              }`}
            >
              {row.value}
            </span>
          </div>
        ))}
      </div>
    </article>
  );
}

function EmptyState({ message }: { message: string }) {
  return <AppEmptyState message={message} />;
}

function StatusLine({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid grid-cols-[92px_minmax(0,1fr)] gap-3">
      <span className="font-semibold text-[var(--muted)]">{label}</span>
      <strong className="truncate text-right">{value}</strong>
    </div>
  );
}

function StatusPill({ state }: { state: string }) {
  const calm =
    state.toLowerCase() === "active" ||
    state.toLowerCase() === "system" ||
    state.toLowerCase() === "read-only";

  return (
    <span
      className={`w-fit rounded-full px-3 py-1 text-xs font-bold ${
        calm
          ? "bg-[rgb(0_123_95_/_8%)] text-[var(--green-dark)]"
          : "bg-[rgb(185_108_0_/_10%)] text-[var(--amber-text)]"
      }`}
    >
      {state}
    </span>
  );
}

function formatDateTime(value: string) {
  return new Intl.DateTimeFormat("en", {
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    month: "short",
  }).format(new Date(value));
}

function formatMoney(amountMinor: number, currency: string) {
  return new Intl.NumberFormat("en", {
    currency,
    trailingZeroDisplay: "stripIfInteger",
    style: "currency",
  }).format(amountMinor / 100);
}

function hasPermission(permissions: string[], permission: string) {
  return permissions.includes(permission);
}

function humanize(value: string) {
  return value
    .toLowerCase()
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function permissionLabel(key: string) {
  const parts = key.split(".");
  const action = parts.pop() ?? "";
  const area = parts
    .join(" ")
    .replace("master_data", "products, customers and suppliers")
    .replace("identity members", "team members")
    .replace("tenant structure", "workspace locations")
    .replace("access roles", "roles")
    .replace("operations ", "")
    .replaceAll("_", " ");
  const verb: Record<string, string> = {
    read: "View",
    manage: "Manage",
    approve: "Approve",
    pay: "Pay",
    all: "Access all",
  };
  return (verb[action] ?? humanize(action)) + " " + area;
}
function auditActionLabel(key: string) {
  const known: Record<string, string> = {
    SESSION_CREATED: "Signed in",
    SESSION_REVOKED: "Signed out",
    OWNER_INVITATION_ACCEPTED: "Owner accepted invitation",
    TENANT_PROVISIONED: "Workspace created",
  };
  return known[key] ?? humanize(key);
}
