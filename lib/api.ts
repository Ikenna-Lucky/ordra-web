import type { ListAddress } from "./list-page";
import { withMutationRecovery } from "./mutation-recovery";

export const API_BASE_URL = "/api/backend";

export type ApiFetchOptions = Omit<RequestInit, "body" | "headers"> & {
  accessToken?: string;
  body?: unknown;
  headers?: HeadersInit;
  query?: Record<string, boolean | number | string | undefined>;
};

export type ApiEnvelope<T> = {
  data: T;
};

export type AuditEvent = {
  id: string;
  userId: string | null;
  actor: { displayName: string; email: string } | null;
  action: string;
  entityType: string;
  entityId: string | null;
  createdAt: string;
};

export type PaginatedAuditEvents = {
  items: AuditEvent[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
};

export type ApiErrorPayload = {
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
};

export class ApiError extends Error {
  code: string;
  details?: unknown;
  status: number;

  constructor(status: number, payload: ApiErrorPayload) {
    super(payload.error.message);
    this.name = "ApiError";
    this.status = status;
    this.code = payload.error.code;
    this.details = payload.error.details;
  }
}

export async function apiFetch<T>(
  path: string,
  options: ApiFetchOptions = {},
): Promise<T> {
  const { accessToken, body, headers, query, ...init } = options;
  const url = apiUrl(path, query);
  const requestHeaders = new Headers(headers);

  // Authentication is forwarded by the same-origin server gateway using an HttpOnly cookie.

  if (body !== undefined && !requestHeaders.has("Content-Type")) {
    requestHeaders.set("Content-Type", "application/json");
  }

  return withMutationRecovery(
    path,
    (init.method ?? "GET").toUpperCase(),
    body,
    accessToken,
    async (key) => {
      if (key) requestHeaders.set("Idempotency-Key", key);
      const response = await fetch(url, {
        ...init,
        body: body === undefined ? undefined : JSON.stringify(body),
        headers: requestHeaders,
      });

      if (!response.ok) {
        if (
          response.status === 401 &&
          path !== "/auth/login" &&
          !path.startsWith("/platform/") &&
          typeof window !== "undefined"
        ) {
          window.dispatchEvent(new Event("ordra:session-expired"));
        }
        const payload = (await response.json().catch(() => ({
          error: {
            code: "HTTP_ERROR",
            message: `Request failed with status ${response.status}`,
          },
        }))) as ApiErrorPayload;

        const flat = payload as unknown as {
          code?: string;
          message?: string;
          details?: unknown;
        };
        throw new ApiError(
          response.status,
          payload.error
            ? payload
            : {
                error: {
                  code: flat.code ?? "HTTP_ERROR",
                  message:
                    flat.message ??
                    `Request failed with status ${response.status}`,
                  details: flat.details,
                },
              },
        );
      }

      if (response.status === 204) {
        return undefined as T;
      }

      return (await response.json()) as T;
    },
  ).catch((error: unknown) => {
    if (error instanceof ApiError) throw error;
    throw new ApiError(0, {
      error: {
        code: "REQUEST_UNCONFIRMED",
        message:
          error instanceof Error
            ? error.message
            : "The request outcome could not be confirmed.",
      },
    });
  });
}

export function apiUrl(path: string, query?: ApiFetchOptions["query"]): string {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const url = new URL(
    `${API_BASE_URL}${normalizedPath}`,
    typeof window !== "undefined"
      ? window.location.origin
      : "http://localhost:3000",
  );

  if (query) {
    Object.entries(query).forEach(([key, value]) => {
      if (value !== undefined) {
        url.searchParams.set(key, String(value));
      }
    });
  }

  return url.toString();
}

export type PaginatedResponse<T> = {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
};

export type SalesOrderSearch = PaginatedResponse<
  Pick<
    SalesOrder,
    | "id"
    | "reference"
    | "status"
    | "approvalStatus"
    | "reservationStatus"
    | "currencyCode"
    | "grandTotalMinor"
    | "createdAt"
  > & {
    customer: { id: string; name: string };
    warehouse: { id: string; name: string };
  }
> & {
  counts: Record<
    "all" | "approve" | "reserve" | "dispatch" | "invoice" | "payment",
    number
  >;
};

export type PurchaseOrderSearch = PaginatedResponse<
  Pick<
    PurchaseOrder,
    | "id"
    | "reference"
    | "status"
    | "approvalStatus"
    | "currencyCode"
    | "grandTotalMinor"
    | "createdAt"
  > & {
    supplier: { id: string; name: string };
    warehouse: { id: string; name: string };
  }
>;

export type LoginRequest = {
  tenantSlug: string;
  email: string;
  password: string;
};

export type LoginResponse = {
  accessToken: string;
  expiresAt: string;
  tenantId: string;
  userId: string;
};

export type CurrentUserContext = {
  session: {
    id: string;
    expiresAt: string;
    createdAt: string;
  };
  user: {
    id: string;
    email: string;
    displayName: string | null;
  };
  tenant: {
    id: string;
    name: string;
    slug: string;
    status: string;
    countryCode: string;
    baseCurrency: string;
    marketProfile?: {
      code: string;
      name: string;
    } | null;
    marketSettings?: TenantMarketSettings | null;
    subscription?: unknown;
  };
  permissions: string[];
  membership: {
    id: string;
    status: string;
    roles: Array<{
      id: string;
      name: string;
      description: string | null;
      isSystem: boolean;
    }>;
    branchScopes: Array<{
      id: string;
      name: string;
      code: string;
      isActive: boolean;
    }>;
    warehouseScopes: Array<{
      id: string;
      branchId: string;
      name: string;
      code: string;
      isActive: boolean;
    }>;
  };
};

export type AccessPermission = {
  id: string;
  key: string;
  description?: string | null;
};

export type AccessRole = {
  id: string;
  tenantId: string;
  name: string;
  description?: string | null;
  isSystem: boolean;
  permissions: Array<{
    permission: AccessPermission;
  }>;
  createdAt: string;
  updatedAt: string;
};

export type IdentityMember = {
  invitationExpiresAt?: string | null;
  id: string;
  tenantId: string;
  userId: string;
  status: string;
  createdAt: string;
  updatedAt: string;
  user: {
    id: string;
    email: string;
    displayName: string | null;
  };
  roles: Array<{
    role: {
      id: string;
      name: string;
      description?: string | null;
      isSystem: boolean;
    };
  }>;
  branchScopes: Array<{
    branch: {
      id: string;
      code: string;
      name: string;
      isActive: boolean;
    };
  }>;
  warehouseScopes: Array<{
    warehouse: {
      id: string;
      branchId: string;
      code: string;
      name: string;
      isActive: boolean;
    };
  }>;
};

export type InviteMemberRequest = {
  branchIds?: string[];
  displayName: string;
  email: string;
  roleIds?: string[];
  warehouseIds?: string[];
};

export type AssignMemberRoleRequest = {
  roleId: string;
};

export type CreateAccessRoleRequest = {
  description?: string;
  name: string;
  permissionKeys?: string[];
};

export type GrantRolePermissionRequest = {
  permissionKey: string;
};

export type TenantMarketSettings = {
  countryCode: string;
  baseCurrency: string;
  timezone: string;
  locale: string;
  taxLabel: string;
  market?: {
    id?: string | null;
    code: string;
    name: string;
  } | null;
  supportedCurrencies?: string[];
  enabledPaymentProviders?: string[];
  invoiceCompliance?: Record<string, unknown>;
  marketProfile?: {
    code: string;
    name: string;
  } | null;
};

export type TenantMarketProfile = {
  code: string;
  name: string;
  countryCode: string;
  defaultCurrency: string;
  defaultTimezone: string;
  defaultLocale: string;
  taxLabel: string | null;
  paymentProviders: string[];
};

export type DocumentSequence = {
  documentType: "SALES_ORDER" | "PURCHASE_ORDER" | "INVOICE" | "SUPPLIER_BILL";
  prefix: string;
  padding: number;
  nextValue: number;
  nextReference: string;
};

export type UpdateDocumentSequenceRequest = {
  prefix: string;
  padding: number;
  nextValue: number;
};

export type UpdateTenantMarketSettingsRequest = {
  baseCurrency?: string;
  countryCode?: string;
  enabledPaymentProviders?: string[];
  locale?: string;
  marketCode?: string;
  supportedCurrencyCodes?: string[];
  taxLabel?: string;
  timezone?: string;
};

export type CreateTenantBranchRequest = {
  code: string;
  name: string;
};

export type UpdateTenantBranchRequest = Partial<CreateTenantBranchRequest>;

export type CreateTenantWarehouseRequest = {
  branchId?: string;
  code: string;
  name: string;
};

export type UpdateTenantWarehouseRequest =
  Partial<CreateTenantWarehouseRequest>;

export type TenantHealthSummary = {
  tenant: {
    id: string;
    name: string;
    slug: string;
    status: string;
    countryCode: string;
    baseCurrency: string;
    createdAt: string;
  };
  users: {
    activeMembershipCount: number;
    disabledMembershipCount: number;
  };
  structure: {
    branchCount: number;
    warehouseCount: number;
  };
  jobs: {
    failedJobCount: number;
    queuedJobCount: number;
  };
  communication: {
    failedEmailDispatchCount: number;
  };
  queuedWork: {
    queuedExportCount: number;
    queuedDocumentRenderCount: number;
    queuedReportSnapshotCount: number;
  };
};

export type TenantStructure = {
  id: string;
  name: string;
  slug: string;
  countryCode: string;
  baseCurrency: string;
  branches: Array<{
    id: string;
    code: string;
    name: string;
    isActive: boolean;
  }>;
  warehouses: Array<{
    id: string;
    branchId: string | null;
    code: string;
    name: string;
    isActive: boolean;
  }>;
};

export type MasterDataUnit = {
  id: string;
  code: string;
  name: string;
  baseDimension: string;
  isActive: boolean;
};

export type MasterDataProductCategory = {
  id: string;
  code?: string | null;
  name: string;
  isActive: boolean;
};

export type CreateMasterDataUnitRequest = {
  baseDimension?: string;
  code: string;
  name: string;
};

export type CreateMasterDataProductCategoryRequest = {
  code?: string;
  name: string;
};

export type CreateMasterDataProductRequest = {
  baseUnitId: string;
  categoryId?: string;
  currencyCode?: string;
  name: string;
  reorderLevel?: number;
  sellingPriceMinor?: number;
  sku: string;
};

export type UpdateMasterDataProductRequest =
  Partial<CreateMasterDataProductRequest>;

export type MasterDataCustomer = {
  id: string;
  name: string;
  code?: string | null;
  email?: string | null;
  phone?: string | null;
  taxIdentifier?: string | null;
  addressLine1?: string | null;
  city?: string | null;
  state?: string | null;
  countryCode: string;
  currencyCode: string;
  paymentTermsDays: number;
  isActive: boolean;
};

export type CreateMasterDataPartnerRequest = {
  addressLine1?: string;
  city?: string;
  code?: string;
  countryCode?: string;
  currencyCode?: string;
  email?: string;
  name: string;
  paymentTermsDays?: number;
  phone?: string;
  state?: string;
  taxIdentifier?: string;
};

export type UpdateMasterDataPartnerRequest =
  Partial<CreateMasterDataPartnerRequest>;

export type MasterDataSupplier = MasterDataCustomer;

export type MasterDataProduct = {
  id: string;
  sku: string;
  name: string;
  productType: string;
  sellingPriceMinor?: number | null;
  currencyCode: string;
  reorderLevel: string | number;
  isActive: boolean;
  baseUnitId: string;
  baseUnit: MasterDataUnit;
  category?: {
    id: string;
    code?: string | null;
    name: string;
  } | null;
};

export type MasterDataTaxCode = {
  id: string;
  code: string;
  name: string;
  taxType: string;
  ratePercent?: string | null;
  effectiveFrom: string;
  effectiveTo?: string | null;
  isActive: boolean;
};

export type MasterDataChartAccount = {
  id: string;
  code: string;
  name: string;
  accountType: string;
  parentId?: string | null;
  isPosting: boolean;
  isActive: boolean;
  parent?: {
    id: string;
    code: string;
    name: string;
  } | null;
};

export type PostingAccountReadiness = {
  role: string;
  suggestedCode: string;
  name: string;
  accountType: "ASSET" | "LIABILITY" | "EQUITY" | "INCOME" | "EXPENSE";
  usedFor: string;
  conditional: boolean;
  accountId: string | null;
  accountCode: string | null;
  accountName: string | null;
  status: "READY" | "UNMAPPED" | "INACTIVE" | "NOT_POSTING" | "WRONG_TYPE";
};

export type MasterDataBankAccount = {
  id: string;
  name: string;
  bankName?: string | null;
  accountNumberMasked?: string | null;
  currencyCode: string;
  ledgerAccountId?: string | null;
  isActive: boolean;
  ledgerAccount?: MasterDataChartAccount | null;
};

export type CreateMasterDataChartAccountRequest = {
  accountType: string;
  code: string;
  isPosting?: boolean;
  name: string;
  parentId?: string;
};

export type CreateMasterDataTaxCodeRequest = {
  code: string;
  effectiveFrom: string;
  effectiveTo?: string;
  name: string;
  ratePercent?: number;
  taxType: string;
};

export type CreateMasterDataBankAccountRequest = {
  accountNumberMasked?: string;
  bankName?: string;
  currencyCode?: string;
  ledgerAccountId?: string;
  name: string;
};

export type MasterDataPriceListItem = {
  id: string;
  productId: string;
  unitPriceMinor: number;
  effectiveFrom: string;
  effectiveTo?: string | null;
  product?: MasterDataProduct | null;
};

export type MasterDataPriceList = {
  id: string;
  code: string;
  name: string;
  currencyCode: string;
  isDefault: boolean;
  isActive: boolean;
  items?: MasterDataPriceListItem[];
};

export type CreateMasterDataPriceListRequest = {
  code: string;
  currencyCode?: string;
  isDefault?: boolean;
  name: string;
};

export type CreateMasterDataPriceListItemRequest = {
  effectiveFrom?: string;
  effectiveTo?: string;
  productId: string;
  unitPriceMinor: number;
};

export type InventoryAvailabilityRow = {
  id: string;
  productId: string;
  warehouseId: string;
  onHandQty: string | number;
  reservedQty: string | number;
  quarantinedQty: string | number;
  availableQty: string | number;
  product: {
    id: string;
    sku: string;
    name: string;
    productType: string;
    reorderLevel?: string | number;
    baseUnit?: {
      code: string;
      name: string;
    } | null;
    category?: {
      code: string;
      name: string;
    } | null;
  };
  warehouse: {
    id: string;
    code: string;
    name: string;
    branch?: {
      id: string;
      code: string;
      name: string;
    } | null;
  };
};

export type InventoryUser = {
  id: string;
  email: string;
  displayName: string | null;
};

export type InventoryReservation = {
  id: string;
  productId: string;
  warehouseId: string;
  quantity: string | number;
  releasedQty: string | number;
  consumedQty: string | number;
  status: string;
  sourceType: string;
  sourceId?: string | null;
  sourceLineId?: string | null;
  createdAt: string;
  updatedAt: string;
  releasedAt?: string | null;
  product: {
    id: string;
    sku: string;
    name: string;
  };
  warehouse: {
    id: string;
    code: string;
    name: string;
  };
  createdByUser?: InventoryUser | null;
};

export type InventoryTransfer = {
  id: string;
  reference: string;
  sourceWarehouseId: string;
  destinationWarehouseId: string;
  status: string;
  dispatchedAt?: string | null;
  receivedAt?: string | null;
  createdAt: string;
  updatedAt: string;
  sourceWarehouse: {
    id: string;
    code: string;
    name: string;
  };
  destinationWarehouse: {
    id: string;
    code: string;
    name: string;
  };
  lines: Array<{
    id: string;
    productId: string;
    requestedQty: string | number;
    dispatchedQty: string | number;
    receivedQty: string | number;
    resolvedLossQty: string | number;
    product: {
      id: string;
      sku: string;
      name: string;
    };
  }>;
};

export type InventoryStockCount = {
  id: string;
  reference: string;
  warehouseId: string;
  status: string;
  countStartedAt?: string | null;
  postedAt?: string | null;
  createdAt: string;
  updatedAt: string;
  warehouse: {
    id: string;
    code: string;
    name: string;
  };
  countedByUser?: InventoryUser | null;
  postedByUser?: InventoryUser | null;
  lines: Array<{
    id: string;
    productId: string;
    systemQtySnapshot: string | number;
    physicalQty?: string | number | null;
    varianceQty?: string | number | null;
    reason?: string | null;
    product: {
      id: string;
      sku: string;
      name: string;
    };
  }>;
};

export type PostStockAdjustmentRequest = {
  costDeltaMinor?: number;
  movementType?: string;
  productId: string;
  quantityDelta: number;
  reason?: string;
  sourceId?: string;
  sourceType?: string;
  warehouseId: string;
};

export type CreateStockTransferRequest = {
  destinationWarehouseId: string;
  lines: Array<{
    productId: string;
    requestedQty: number;
  }>;
  note?: string;
  reference: string;
  sourceWarehouseId: string;
};

export type CreateStockCountRequest = {
  productIds: string[];
  reference: string;
  warehouseId: string;
};

export type RecordStockCountLineRequest = {
  physicalQty: number;
  reason?: string;
};

export type QuarantineStockRequest = {
  productId: string;
  quantity: number;
  reason?: string;
  sourceId?: string;
  sourceType?: string;
  warehouseId: string;
};

export type SalesControlSummary = {
  period: string;
  orderCount: number;
  pendingApprovalCount: number;
  approvedAwaitingReservationCount: number;
  dispatchCount: number;
  returnCount: number;
  invoicedMinor: number;
  creditedMinor: number;
  netSalesMinor: number;
  paymentReceivedMinor: number;
  invoiceOutstandingMinor: number;
  openInvoiceCount: number;
  overdueInvoiceCount: number;
};

export type MonthlySales = {
  months: Array<{
    month: string;
    invoicedMinor: number;
    collectedMinor: number;
  }>;
};

export type SalesPartner = {
  id: string;
  name: string;
  code?: string | null;
  currencyCode?: string;
};

export type SalesWarehouse = {
  id: string;
  code: string;
  name: string;
};

export type SalesBranch = {
  id: string;
  code: string;
  name: string;
};

export type SalesOrder = {
  id: string;
  reference: string;
  customerId: string;
  branchId: string;
  warehouseId: string;
  status: string;
  approvalStatus: string;
  reservationStatus: string;
  orderDate: string;
  dueDate?: string | null;
  currencyCode: string;
  subtotalMinor: number;
  taxTotalMinor: number;
  grandTotalMinor: number;
  cancelledAt?: string | null;
  cancelReason?: string | null;
  createdAt: string;
  updatedAt: string;
  createdByUser?: {
    id: string;
    email: string;
    displayName: string | null;
  } | null;
  customer: SalesPartner;
  branch: SalesBranch;
  warehouse: SalesWarehouse;
  lines: Array<{
    id: string;
    productId: string;
    descriptionSnapshot: string;
    orderedQty: string | number;
    reservedQty: string | number;
    dispatchedQty: string | number;
    cancelledQty: string | number;
    unitPriceMinor: number;
    discountMinor: number;
    taxCodeId?: string | null;
    taxTotalMinor: number;
    lineTotalMinor: number;
    product: {
      id: string;
      sku: string;
      name: string;
    };
    unit: {
      id: string;
      code: string;
      name: string;
    };
  }>;
  approvalEvents?: Array<{
    id: string;
    decision: string;
    decisionNote?: string | null;
    createdAt: string;
    decidedByUser?: {
      id: string;
      email: string;
      displayName: string | null;
    } | null;
  }>;
  dispatches?: Array<{
    id: string;
    reference: string;
    status: string;
    postedAt?: string | null;
    lines: Array<{
      id: string;
      productId: string;
      quantity: string | number;
      product: {
        id: string;
        sku: string;
        name: string;
      };
    }>;
  }>;
};

export type SalesInvoice = {
  id: string;
  reference: string;
  status: string;
  paymentStatus: string;
  externalValidationStatus: string;
  invoiceDate: string;
  dueDate: string;
  currencyCode: string;
  grandTotalMinor: number;
  outstandingMinor: number;
  customer: SalesPartner;
  salesOrder: {
    id: string;
    reference: string;
  };
  dispatch: {
    id: string;
    reference: string;
  };
  paymentAllocations?: Array<{
    id: string;
    amountMinor: number;
    customerPayment: SalesPayment;
  }>;
};

export type SalesPayment = {
  id: string;
  reference: string;
  paymentDate: string;
  method: string;
  status: string;
  currencyCode: string;
  amountMinor: number;
  unappliedMinor: number;
  voidReason?: string | null;
  customer: SalesPartner;
  allocations?: Array<{
    id: string;
    amountMinor: number;
    invoice: { id: string; reference: string; outstandingMinor: number };
  }>;
};

export type SalesReturn = {
  id: string;
  reference: string;
  returnType: string;
  sourceType: string;
  sourceId: string;
  status: string;
  reason?: string | null;
  createdAt: string;
  updatedAt: string;
  partner: SalesPartner;
  creditNote?: CreditNote | null;
  lines: Array<{
    id: string;
    sourceLineId: string;
    requestedQty: string | number;
    receivedQty: string | number;
    restockedQty: string | number;
    writtenOffQty: string | number;
    creditedQty: string | number;
    product: {
      id: string;
      sku: string;
      name: string;
    };
  }>;
};

export type CreditNote = {
  id: string;
  reference: string;
  status: string;
  creditNoteDate: string;
  currencyCode: string;
  subtotalMinor: number;
  taxTotalMinor: number;
  grandTotalMinor: number;
  postedAt?: string | null;
  reason?: string | null;
  customer: SalesPartner;
  invoice: SalesInvoice;
  returnRecord: {
    id: string;
    reference: string;
    status: string;
  };
  lines: Array<{
    id: string;
    descriptionSnapshot: string;
    quantity: string | number;
    unitPriceMinor: number;
    lineTotalMinor: number;
    product: {
      id: string;
      sku: string;
      name: string;
    };
  }>;
};

export type CreateCustomerReturnRequest = {
  dispatchId: string;
  lines: Array<{
    dispatchLineId: string;
    requestedQty: number;
  }>;
  reason?: string;
  reference: string;
};

export type ReceiveCustomerReturnRequest = {
  lines: Array<{
    receivedQty: number;
    restockQty: number;
    returnLineId: string;
    writeOffQty: number;
  }>;
  note?: string;
};

export type GenerateCreditNoteRequest = {
  creditNoteDate?: string;
  invoiceId: string;
  reason?: string;
  reference: string;
};

export type SalesFulfilmentExceptions = {
  period: string;
  approvalQueue: Array<{
    orderId: string;
    reference: string;
    customerName: string;
    warehouseName: string;
    grandTotalMinor: number;
    createdAt: string;
  }>;
  reservationQueue: Array<{
    orderId: string;
    reference: string;
    customerName: string;
    warehouseName: string;
    reservationStatus: string;
    grandTotalMinor: number;
    createdAt: string;
  }>;
  shippedNotInvoiced: Array<{
    dispatchId: string;
    reference: string;
    orderReference: string;
    customerName: string;
    warehouseName: string;
    postedAt: string;
  }>;
  returnsAwaitingCredit: Array<{
    returnId: string;
    reference: string;
    customerName: string;
    createdAt: string;
  }>;
};

export type SalesReceivablesAging = {
  asOfDate: string;
  currentMinor: number;
  days1To30Minor: number;
  days31To60Minor: number;
  days61To90Minor: number;
  over90Minor: number;
  totalOutstandingMinor: number;
  invoices: Array<{
    invoiceId: string;
    reference: string;
    customerId: string;
    customerName: string;
    invoiceDate: string;
    dueDate: string;
    currencyCode: string;
    outstandingMinor: number;
    daysOverdue: number;
    paymentStatus: string;
  }>;
};

export type CreateSalesOrderRequest = {
  customerId: string;
  branchId: string;
  warehouseId: string;
  orderDate?: string;
  dueDate?: string;
  currencyCode?: string;
  lines: Array<{
    productId: string;
    orderedQty: number;
    unitId?: string;
    unitPriceMinor: number;
    discountMinor?: number;
    taxCodeId?: string;
  }>;
};

export type UpdateSalesOrderRequest = Partial<CreateSalesOrderRequest>;

export type PurchasingControlSummary = {
  period: string;
  orderCount: number;
  pendingApprovalCount: number;
  approvedAwaitingReceiptCount: number;
  partiallyReceivedCount: number;
  receiptCount: number;
  billedMinor: number;
  paymentMadeMinor: number;
  billOutstandingMinor: number;
  openBillCount: number;
  overdueBillCount: number;
};

export type PurchasePartner = {
  id: string;
  name: string;
  code?: string | null;
  currencyCode?: string;
};

export type PurchaseWarehouse = {
  id: string;
  code: string;
  name: string;
};

export type PurchaseBranch = {
  id: string;
  code: string;
  name: string;
};

export type PurchaseOrder = {
  id: string;
  reference: string;
  supplierId: string;
  branchId: string;
  warehouseId: string;
  status: string;
  approvalStatus: string;
  orderDate: string;
  expectedDate?: string | null;
  currencyCode: string;
  subtotalMinor: number;
  taxTotalMinor: number;
  grandTotalMinor: number;
  cancelledAt?: string | null;
  cancelReason?: string | null;
  createdAt: string;
  updatedAt: string;
  supplier: PurchasePartner;
  branch: PurchaseBranch;
  warehouse: PurchaseWarehouse;
  lines: Array<{
    id: string;
    productId: string;
    descriptionSnapshot: string;
    orderedQty: string | number;
    receivedQty: string | number;
    cancelledQty: string | number;
    unitCostMinor: number;
    taxCodeId?: string | null;
    taxTotalMinor: number;
    lineTotalMinor: number;
    product: {
      id: string;
      sku: string;
      name: string;
    };
    unit: {
      id: string;
      code: string;
      name: string;
    };
  }>;
  receipts?: PurchaseReceipt[];
  approvalEvents?: Array<{
    id: string;
    decision: string;
    decisionNote?: string | null;
    createdAt: string;
    decidedByUser?: {
      id: string;
      email: string;
      displayName: string | null;
    } | null;
  }>;
};

export type PurchaseReceipt = {
  id: string;
  reference: string;
  purchaseOrderId?: string;
  status: string;
  receivedAt: string;
  note?: string | null;
  warehouse: PurchaseWarehouse;
  supplierBill?: SupplierBill | null;
  lines?: Array<{
    id: string;
    productId: string;
    quantity: string | number;
    billedQty: string | number;
    product: {
      id: string;
      sku: string;
      name: string;
    };
  }>;
};

export type SupplierBill = {
  id: string;
  reference: string;
  supplierInvoiceReference?: string | null;
  status: string;
  paymentStatus: string;
  billDate: string;
  dueDate: string;
  currencyCode: string;
  grandTotalMinor: number;
  outstandingMinor: number;
  supplier: PurchasePartner;
  purchaseOrder: {
    id: string;
    reference: string;
    branch?: PurchaseBranch;
    warehouse?: PurchaseWarehouse;
  };
  purchaseReceipt: {
    id: string;
    reference: string;
    warehouse?: PurchaseWarehouse;
  };
};

export type SupplierPayment = {
  id: string;
  reference: string;
  paymentDate: string;
  method: string;
  status: string;
  currencyCode: string;
  amountMinor: number;
  unappliedMinor: number;
  voidReason?: string | null;
  supplier: PurchasePartner;
  allocations?: Array<{
    id: string;
    amountMinor: number;
    supplierBill: SupplierBill;
  }>;
};

export type ReceivePurchaseOrderRequest = {
  reference: string;
  receivedAt?: string;
  note?: string;
  lines: Array<{
    purchaseOrderLineId: string;
    receivedQty: number;
  }>;
};

export type GenerateSupplierBillRequest = {
  supplierInvoiceReference?: string;
  billDate?: string;
  dueDate?: string;
};

export type CreatePurchaseOrderRequest = {
  supplierId: string;
  branchId: string;
  warehouseId: string;
  orderDate?: string;
  expectedDate?: string;
  currencyCode?: string;
  lines: Array<{
    productId: string;
    orderedQty: number;
    unitId?: string;
    unitCostMinor: number;
    taxCodeId?: string;
  }>;
};

export type UpdatePurchaseOrderRequest = Partial<CreatePurchaseOrderRequest>;

export type RecordSupplierPaymentRequest = {
  amountMinor: number;
  bankAccountId?: string;
  method?: string;
  note?: string;
  paymentDate?: string;
  reference: string;
};

export type PurchasingExceptions = {
  period: string;
  approvalQueue: Array<{
    purchaseOrderId: string;
    reference: string;
    supplierName: string;
    warehouseName: string;
    grandTotalMinor: number;
    createdAt: string;
  }>;
  receivingQueue: Array<{
    purchaseOrderId: string;
    reference: string;
    supplierName: string;
    warehouseName: string;
    status: string;
    expectedDate?: string | null;
    grandTotalMinor: number;
    createdAt: string;
  }>;
  receivedNotBilled: Array<{
    purchaseReceiptId: string;
    reference: string;
    purchaseOrderReference: string;
    supplierName: string;
    warehouseName: string;
    receivedAt: string;
  }>;
  overduePayables: Array<{
    supplierBillId: string;
    reference: string;
    supplierName: string;
    dueDate: string;
    outstandingMinor: number;
    daysOverdue: number;
  }>;
};

export type PayablesAging = {
  asOfDate: string;
  currentMinor: number;
  days1To30Minor: number;
  days31To60Minor: number;
  days61To90Minor: number;
  over90Minor: number;
  totalOutstandingMinor: number;
  bills: Array<{
    supplierBillId: string;
    reference: string;
    supplierId: string;
    supplierName: string;
    billDate: string;
    dueDate: string;
    currencyCode: string;
    outstandingMinor: number;
    daysOverdue: number;
    paymentStatus: string;
  }>;
};

export type AccountingPeriod = {
  id: string;
  name: string;
  periodStart: string;
  periodEnd: string;
  status: string;
  lockedAt?: string | null;
  createdAt: string;
  updatedAt: string;
};

export type CreateAccountingPeriodRequest = {
  name: string;
  periodEnd: string;
  periodStart: string;
};

export type Journal = {
  id: string;
  reference: string;
  journalType: string;
  status: string;
  sourceType: string;
  sourceId?: string | null;
  journalDate: string;
  postedAt?: string | null;
  memo?: string | null;
  period: AccountingPeriod;
  reversals?: Array<{
    id: string;
    reference: string;
  }>;
  lines: Array<{
    id: string;
    accountId: string;
    debitMinor: number;
    creditMinor: number;
    memo?: string | null;
    account: {
      id: string;
      code: string;
      name: string;
      accountType: string;
    };
    partner?: SalesPartner | null;
    product?: {
      id: string;
      sku: string;
      name: string;
    } | null;
  }>;
};

export type CreateManualJournalRequest = {
  journalDate: string;
  lines: Array<{
    accountId: string;
    creditMinor?: number;
    debitMinor?: number;
    memo?: string;
  }>;
  memo?: string;
  reference: string;
};

export type ReverseJournalRequest = {
  reason: string;
  reference: string;
  reversalDate?: string;
};

export type TrialBalance = {
  period: {
    startDate: string | null;
    endDate: string | null;
    asOfDate: string | null;
  };
  totalDebitMinor: number;
  totalCreditMinor: number;
  isBalanced: boolean;
  accounts: Array<{
    accountId: string;
    code: string;
    name: string;
    accountType: string;
    debitMinor: number;
    creditMinor: number;
    netDebitMinor: number;
    netCreditMinor: number;
  }>;
};

export type SavedReport = {
  id: string;
  name: string;
  reportKey: string;
  filtersJson: Record<string, unknown>;
  status: string;
  isShared: boolean;
  archivedAt?: string | null;
  createdAt: string;
  updatedAt: string;
  createdByUser?: {
    id: string;
    email: string;
    name?: string | null;
  } | null;
  _count?: {
    snapshots: number;
  };
};

export type ReportSnapshot = {
  id: string;
  savedReportId: string;
  reportKey: string;
  filtersJson: Record<string, unknown>;
  status: string;
  fileId?: string | null;
  jobId: string;
  generatedAt?: string | null;
  expiresAt?: string | null;
  errorMessage?: string | null;
  createdAt: string;
  updatedAt: string;
};

export type CreateSavedReportRequest = {
  filters?: Record<string, unknown>;
  isShared?: boolean;
  name: string;
  reportKey: string;
};

export type UpdateSavedReportRequest = Partial<CreateSavedReportRequest>;

export type RequestReportSnapshotRequest = {
  filters?: Record<string, unknown>;
};

export type DocumentTemplate = {
  id: string;
  documentType: string;
  name: string;
  version: number;
  status: string;
  isDefault: boolean;
  contentJson: Record<string, unknown>;
  archivedAt?: string | null;
  createdAt: string;
  updatedAt: string;
  createdByUser?: {
    id: string;
    email: string;
    displayName?: string | null;
  } | null;
};

export type DocumentRender = {
  id: string;
  entityType: string;
  entityId: string;
  status: string;
  fileId?: string | null;
  jobId: string;
  renderedAt?: string | null;
  errorMessage?: string | null;
  createdAt: string;
  updatedAt: string;
  job?: {
    id: string;
    status: string;
    jobType: string;
  } | null;
  file?: {
    id: string;
    fileName: string;
    mimeType: string;
  } | null;
};

export type CreateDocumentTemplateRequest = {
  content?: Record<string, unknown>;
  documentType: string;
  isDefault?: boolean;
  name: string;
  version?: number;
};

export type UpdateDocumentTemplateRequest =
  Partial<CreateDocumentTemplateRequest>;

export type RequestDocumentRenderRequest = {
  entityId: string;
  entityType: string;
};

export type ExportJob = {
  id: string;
  exportType: string;
  subject: string;
  filtersJson?: Record<string, unknown> | null;
  status: string;
  fileId?: string | null;
  expiresAt?: string | null;
  jobId: string;
  createdAt: string;
  updatedAt: string;
  file?: {
    id: string;
    fileName: string;
    mimeType: string;
  } | null;
  job?: {
    id: string;
    status: string;
    jobType: string;
    progressPercent?: number | null;
    errorMessage?: string | null;
    resultJson?: {
      persisted?: boolean;
      storageProvider?: string;
      artifactKind?: string;
      counts?: Record<string, number>;
    } | null;
  } | null;
};

export type FileDownloadUrl = {
  fileId: string;
  fileName: string;
  downloadUrl: string;
  expiresAt: string;
  provider: string;
};

export type RequestTenantExportRequest = {
  includeFiles?: boolean;
  reason?: string;
  scope?: Record<string, unknown>;
};

export type SupportAccessGrant = {
  id: string;
  supportOperatorEmail?: string | null;
  reason: string;
  scopeJson: Record<string, unknown>;
  status: string;
  expiresAt: string;
  revokedAt?: string | null;
  revokeReason?: string | null;
  createdAt: string;
  updatedAt: string;
  approvedByTenantUser?: {
    id: string;
    email: string;
    displayName?: string | null;
  } | null;
  revokedByTenantUser?: {
    id: string;
    email: string;
    displayName?: string | null;
  } | null;
};

export type CreateSupportAccessGrantRequest = {
  expiresAt: string;
  reason: string;
  scope?: Record<string, unknown>;
  supportOperatorEmail?: string;
};

export type RevokeSupportAccessGrantRequest = {
  reason: string;
};

export type RetentionPolicy = {
  id: string;
  subject: string;
  retainForDays: number;
  isEnabled: boolean;
  legalHold: boolean;
  notes?: string | null;
  createdAt: string;
  updatedAt: string;
  updatedByUser?: {
    id: string;
    email: string;
    displayName?: string | null;
  } | null;
};

export type UpsertRetentionPolicyRequest = {
  isEnabled?: boolean;
  legalHold?: boolean;
  notes?: string;
  retainForDays: number;
  subject: string;
};

export type NotificationItem = {
  id: string;
  notificationType: string;
  title: string;
  body: string;
  entityType?: string | null;
  entityId?: string | null;
  readAt?: string | null;
  createdAt: string;
  updatedAt: string;
};

export type PaginatedNotifications = {
  items: NotificationItem[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
};

export type NotificationPreference = {
  id: string;
  notificationType: string;
  inAppEnabled: boolean;
  emailEnabled: boolean;
  createdAt: string;
  updatedAt: string;
};

export type UpdateNotificationPreferenceRequest = {
  emailEnabled?: boolean;
  inAppEnabled?: boolean;
  notificationType: string;
};

export type EmailDispatch = {
  id: string;
  recipientEmail: string;
  subject: string;
  bodyText?: string | null;
  bodyHtml?: string | null;
  status: string;
  entityType?: string | null;
  entityId?: string | null;
  jobId: string;
  attemptCount: number;
  sentAt?: string | null;
  failedAt?: string | null;
  errorMessage?: string | null;
  createdAt: string;
  updatedAt: string;
  job?: {
    id: string;
    status: string;
    jobType: string;
  } | null;
  requestedByUser?: {
    id: string;
    email: string;
    displayName?: string | null;
  } | null;
};

export type RequestEmailDispatchRequest = {
  bodyHtml?: string;
  bodyText?: string;
  entityId?: string;
  entityType?: string;
  recipientEmail: string;
  subject: string;
};

export type PlatformPlan = {
  id: string;
  code: string;
  name: string;
  description?: string | null;
  status: string;
};

export type TenantSubscription = {
  id: string;
  status: string;
  currentPeriodStart: string;
  currentPeriodEnd: string;
  graceUntil?: string | null;
  createdAt: string;
  updatedAt: string;
  platformPlan: PlatformPlan;
  effectivePrice?: {
    priceMinor: number;
    currencyCode: string;
  } | null;
};

export type PlatformSubscriptionInvoice = {
  id: string;
  reference: string;
  amountMinor: number;
  currencyCode: string;
  status: string;
  dueDate: string;
  confirmedPaidAt?: string | null;
  paymentProvider?: string | null;
  providerReference?: string | null;
  paymentCheckoutUrl?: string | null;
  paymentInitiatedAt?: string | null;
  providerConfirmedAt?: string | null;
  createdAt: string;
  updatedAt: string;
};

export type PlatformPaymentLink = {
  provider: string;
  authorizationUrl: string;
  accessCode: string;
  reference: string;
};

export type PlatformPaymentVerification = {
  verified: boolean;
  confirmed: boolean;
  alreadyConfirmed?: boolean;
  status: string;
  gatewayResponse?: string;
};

export type BankStatement = {
  id: string;
  reference: string;
  periodStart: string;
  periodEnd: string;
  currencyCode: string;
  openingBalanceMinor?: number | null;
  closingBalanceMinor?: number | null;
  status: string;
  bankAccount: {
    id: string;
    name: string;
    bankName?: string | null;
    accountNumberMasked?: string | null;
    currencyCode: string;
  };
  lines: Array<{
    id: string;
    transactionDate: string;
    direction: string;
    amountMinor: number;
    matchedAmountMinor: number;
    status: string;
    description?: string | null;
    externalReference?: string | null;
    matches?: Array<{
      id: string;
      matchedEntityType: string;
      matchedEntityId: string;
      amountMinor: number;
      status: string;
      acceptedAt: string;
      reversedAt?: string | null;
      reverseReason?: string | null;
    }>;
  }>;
};

export type CreateBankStatementRequest = {
  bankAccountId: string;
  closingBalanceMinor?: number;
  currencyCode?: string;
  lines: Array<{
    amountMinor: number;
    description?: string;
    direction: "INFLOW" | "OUTFLOW";
    externalReference?: string;
    transactionDate: string;
  }>;
  openingBalanceMinor?: number;
  periodEnd: string;
  periodStart: string;
  reference: string;
};

export type BankMatchSuggestion = {
  matchedEntityType: string;
  matchedEntityId: string;
  reference: string;
  partnerName: string;
  paymentDate: string;
  amountMinor: number;
  unmatchedAmountMinor: number;
  score: number;
};

export type BankMatchSuggestionResponse = {
  direction: string;
  remainingAmountMinor: number;
  statementLineId: string;
  suggestions: BankMatchSuggestion[];
  toleranceDays: number;
};

export type MatchBankStatementLineRequest = {
  amountMinor: number;
  matchedEntityId: string;
  matchedEntityType: string;
  note: string;
};

export type ReverseBankReconciliationMatchRequest = {
  reason: string;
};

export type UsageSummary = {
  tenantId: string;
  generatedAt: string;
  users: {
    activeMemberships: number;
    invitedMemberships: number;
    disabledMemberships: number;
  };
  structure: {
    activeBranches: number;
    activeWarehouses: number;
  };
  masterData: {
    stockedProducts: number;
    serviceProducts: number;
    activeCustomers: number;
    activeSuppliers: number;
  };
  inventory: {
    stockBalanceRows: number;
    productsWithStockBalances: number;
  };
  operations: {
    openSalesOrders: number;
    openPurchaseOrders: number;
    draftInvoices: number;
    postedInvoices: number;
    draftSupplierBills: number;
    postedSupplierBills: number;
  };
  finance: {
    openAccountingPeriods: number;
    lockedAccountingPeriods: number;
    postedJournals: number;
    accountsReady: boolean;
    currentPeriodOpen: boolean;
  };
  workload: {
    backgroundJobs: Record<string, number>;
    exportJobs: number;
    documentRenders: number;
    emailDispatches: number;
    reportSnapshots: number;
  };
  storage: {
    storedFiles: number;
    storedFileSizeBytes: number;
  };
};

function listQuery({ filter, page, search }: ListAddress<string>) {
  return new URLSearchParams({ page: String(page), search, view: filter });
}

export const ordraApi = {
  login: (body: LoginRequest) =>
    apiFetch<LoginResponse>("/auth/login", { method: "POST", body }),
  forgotPassword: (email: string) =>
    apiFetch<{ message: string }>("/auth/forgot-password", {
      method: "POST",
      body: { email },
    }),
  changePassword: (body: { currentPassword: string; newPassword: string }) =>
    apiFetch<{ message: string }>("/auth/change-password", {
      method: "POST",
      body,
    }),
  resetPassword: (body: { token: string; password: string }) =>
    apiFetch<{ message: string }>("/auth/reset-password", {
      method: "POST",
      body,
    }),
  me: (accessToken: string) =>
    apiFetch<CurrentUserContext>("/auth/me", { accessToken }),
  accessPermissions: (accessToken: string) =>
    apiFetch<AccessPermission[]>("/access/permissions", { accessToken }),
  accessRoles: (accessToken: string) =>
    apiFetch<AccessRole[]>("/access/roles", { accessToken }),
  createAccessRole: (accessToken: string, body: CreateAccessRoleRequest) =>
    apiFetch<AccessRole>("/access/roles", {
      accessToken,
      body,
      method: "POST",
    }),
  grantAccessRolePermission: (
    accessToken: string,
    roleId: string,
    body: GrantRolePermissionRequest,
  ) =>
    apiFetch<unknown>(`/access/roles/${roleId}/permissions`, {
      accessToken,
      body,
      method: "POST",
    }),
  revokeAccessRolePermission: (
    accessToken: string,
    roleId: string,
    permissionKey: string,
  ) =>
    apiFetch<unknown>(
      `/access/roles/${roleId}/permissions/${encodeURIComponent(permissionKey)}`,
      {
        accessToken,
        method: "DELETE",
      },
    ),
  identityMembers: (accessToken: string) =>
    apiFetch<IdentityMember[]>("/identity/members", { accessToken }),
  inviteIdentityMember: (accessToken: string, body: InviteMemberRequest) =>
    apiFetch<IdentityMember>("/identity/members", {
      accessToken,
      body,
      method: "POST",
    }),
  activateIdentityMember: (accessToken: string, membershipId: string) =>
    apiFetch<IdentityMember>(`/identity/members/${membershipId}/activate`, {
      accessToken,
      method: "PATCH",
    }),
  resendMemberInvitation: (accessToken: string, membershipId: string) =>
    apiFetch<{ message: string }>(
      `/identity/members/${membershipId}/resend-invitation`,
      { accessToken, method: "POST" },
    ),
  disableIdentityMember: (accessToken: string, membershipId: string) =>
    apiFetch<IdentityMember>(`/identity/members/${membershipId}/disable`, {
      accessToken,
      method: "PATCH",
    }),
  assignIdentityMemberRole: (
    accessToken: string,
    membershipId: string,
    body: AssignMemberRoleRequest,
  ) =>
    apiFetch<unknown>(`/identity/members/${membershipId}/roles`, {
      accessToken,
      body,
      method: "POST",
    }),
  removeIdentityMemberRole: (
    accessToken: string,
    membershipId: string,
    roleId: string,
  ) =>
    apiFetch<unknown>(`/identity/members/${membershipId}/roles/${roleId}`, {
      accessToken,
      method: "DELETE",
    }),
  tenantHealth: (accessToken: string) =>
    apiFetch<TenantHealthSummary>("/tenants/current/health-summary", {
      accessToken,
    }),
  tenantMarketSettings: (accessToken: string) =>
    apiFetch<TenantMarketSettings>("/tenants/current/market-settings", {
      accessToken,
    }),
  tenantMarketProfiles: (accessToken: string) =>
    apiFetch<TenantMarketProfile[]>("/tenants/current/market-profiles", {
      accessToken,
    }),
  documentSequences: (accessToken: string) =>
    apiFetch<DocumentSequence[]>("/tenants/current/document-sequences", {
      accessToken,
    }),
  updateDocumentSequence: (
    accessToken: string,
    documentType: DocumentSequence["documentType"],
    body: UpdateDocumentSequenceRequest,
  ) =>
    apiFetch<DocumentSequence>(
      `/tenants/current/document-sequences/${documentType}`,
      {
        accessToken,
        body,
        method: "PATCH",
      },
    ),
  updateTenantMarketSettings: (
    accessToken: string,
    body: UpdateTenantMarketSettingsRequest,
  ) =>
    apiFetch<TenantMarketSettings>("/tenants/current/market-settings", {
      accessToken,
      body,
      method: "PATCH",
    }),
  tenantStructure: (accessToken: string) =>
    apiFetch<TenantStructure>("/tenants/current/structure", { accessToken }),
  createTenantBranch: (accessToken: string, body: CreateTenantBranchRequest) =>
    apiFetch<TenantStructure["branches"][number]>("/tenants/current/branches", {
      accessToken,
      body,
      method: "POST",
    }),
  updateTenantBranch: (
    accessToken: string,
    branchId: string,
    body: UpdateTenantBranchRequest,
  ) =>
    apiFetch<TenantStructure["branches"][number]>(
      `/tenants/current/branches/${branchId}`,
      {
        accessToken,
        body,
        method: "PATCH",
      },
    ),
  deactivateTenantBranch: (accessToken: string, branchId: string) =>
    apiFetch<TenantStructure["branches"][number]>(
      `/tenants/current/branches/${branchId}/deactivate`,
      {
        accessToken,
        method: "PATCH",
      },
    ),
  createTenantWarehouse: (
    accessToken: string,
    body: CreateTenantWarehouseRequest,
  ) =>
    apiFetch<TenantStructure["warehouses"][number]>(
      "/tenants/current/warehouses",
      {
        accessToken,
        body,
        method: "POST",
      },
    ),
  updateTenantWarehouse: (
    accessToken: string,
    warehouseId: string,
    body: UpdateTenantWarehouseRequest,
  ) =>
    apiFetch<TenantStructure["warehouses"][number]>(
      `/tenants/current/warehouses/${warehouseId}`,
      {
        accessToken,
        body,
        method: "PATCH",
      },
    ),
  deactivateTenantWarehouse: (accessToken: string, warehouseId: string) =>
    apiFetch<TenantStructure["warehouses"][number]>(
      `/tenants/current/warehouses/${warehouseId}/deactivate`,
      {
        accessToken,
        method: "PATCH",
      },
    ),
  masterDataCustomers: (accessToken: string) =>
    apiFetch<MasterDataCustomer[]>("/master-data/customers", { accessToken }),
  createMasterDataCustomer: (
    accessToken: string,
    body: CreateMasterDataPartnerRequest,
  ) =>
    apiFetch<MasterDataCustomer>("/master-data/customers", {
      accessToken,
      body,
      method: "POST",
    }),
  updateMasterDataCustomer: (
    accessToken: string,
    customerId: string,
    body: UpdateMasterDataPartnerRequest,
  ) =>
    apiFetch<MasterDataCustomer>(`/master-data/customers/${customerId}`, {
      accessToken,
      body,
      method: "PATCH",
    }),
  deactivateMasterDataCustomer: (accessToken: string, customerId: string) =>
    apiFetch<MasterDataCustomer>(
      `/master-data/customers/${customerId}/deactivate`,
      {
        accessToken,
        method: "PATCH",
      },
    ),
  masterDataSuppliers: (accessToken: string) =>
    apiFetch<MasterDataSupplier[]>("/master-data/suppliers", { accessToken }),
  createMasterDataSupplier: (
    accessToken: string,
    body: CreateMasterDataPartnerRequest,
  ) =>
    apiFetch<MasterDataSupplier>("/master-data/suppliers", {
      accessToken,
      body,
      method: "POST",
    }),
  updateMasterDataSupplier: (
    accessToken: string,
    supplierId: string,
    body: UpdateMasterDataPartnerRequest,
  ) =>
    apiFetch<MasterDataSupplier>(`/master-data/suppliers/${supplierId}`, {
      accessToken,
      body,
      method: "PATCH",
    }),
  deactivateMasterDataSupplier: (accessToken: string, supplierId: string) =>
    apiFetch<MasterDataSupplier>(
      `/master-data/suppliers/${supplierId}/deactivate`,
      {
        accessToken,
        method: "PATCH",
      },
    ),
  masterDataProducts: (accessToken: string) =>
    apiFetch<MasterDataProduct[]>("/master-data/products", { accessToken }),
  createMasterDataProduct: (
    accessToken: string,
    body: CreateMasterDataProductRequest,
  ) =>
    apiFetch<MasterDataProduct>("/master-data/products", {
      accessToken,
      body,
      method: "POST",
    }),
  updateMasterDataProduct: (
    accessToken: string,
    productId: string,
    body: UpdateMasterDataProductRequest,
  ) =>
    apiFetch<MasterDataProduct>(`/master-data/products/${productId}`, {
      accessToken,
      body,
      method: "PATCH",
    }),
  deactivateMasterDataProduct: (accessToken: string, productId: string) =>
    apiFetch<MasterDataProduct>(
      `/master-data/products/${productId}/deactivate`,
      {
        accessToken,
        method: "PATCH",
      },
    ),
  masterDataUnits: (accessToken: string) =>
    apiFetch<MasterDataUnit[]>("/master-data/units", { accessToken }),
  createMasterDataUnit: (
    accessToken: string,
    body: CreateMasterDataUnitRequest,
  ) =>
    apiFetch<MasterDataUnit>("/master-data/units", {
      accessToken,
      body,
      method: "POST",
    }),
  masterDataProductCategories: (accessToken: string) =>
    apiFetch<MasterDataProductCategory[]>("/master-data/product-categories", {
      accessToken,
    }),
  createMasterDataProductCategory: (
    accessToken: string,
    body: CreateMasterDataProductCategoryRequest,
  ) =>
    apiFetch<MasterDataProductCategory>("/master-data/product-categories", {
      accessToken,
      body,
      method: "POST",
    }),
  masterDataPriceLists: (accessToken: string) =>
    apiFetch<MasterDataPriceList[]>("/master-data/price-lists", {
      accessToken,
    }),
  createMasterDataPriceList: (
    accessToken: string,
    body: CreateMasterDataPriceListRequest,
  ) =>
    apiFetch<MasterDataPriceList>("/master-data/price-lists", {
      accessToken,
      body,
      method: "POST",
    }),
  createMasterDataPriceListItem: (
    accessToken: string,
    priceListId: string,
    body: CreateMasterDataPriceListItemRequest,
  ) =>
    apiFetch<MasterDataPriceListItem>(
      `/master-data/price-lists/${priceListId}/items`,
      {
        accessToken,
        body,
        method: "POST",
      },
    ),
  masterDataTaxCodes: (accessToken: string) =>
    apiFetch<MasterDataTaxCode[]>("/master-data/tax-codes", { accessToken }),
  updateMasterDataTaxCode: (
    accessToken: string,
    taxCodeId: string,
    body: { isActive: boolean },
  ) =>
    apiFetch<MasterDataTaxCode>(`/master-data/tax-codes/${taxCodeId}`, {
      accessToken,
      body,
      method: "PATCH",
    }),
  createMasterDataTaxCode: (
    accessToken: string,
    body: CreateMasterDataTaxCodeRequest,
  ) =>
    apiFetch<MasterDataTaxCode>("/master-data/tax-codes", {
      accessToken,
      body,
      method: "POST",
    }),
  masterDataChartAccounts: (accessToken: string) =>
    apiFetch<MasterDataChartAccount[]>("/master-data/chart-accounts", {
      accessToken,
    }),
  createMasterDataChartAccount: (
    accessToken: string,
    body: CreateMasterDataChartAccountRequest,
  ) =>
    apiFetch<MasterDataChartAccount>("/master-data/chart-accounts", {
      accessToken,
      body,
      method: "POST",
    }),
  masterDataBankAccounts: (accessToken: string) =>
    apiFetch<MasterDataBankAccount[]>("/master-data/bank-accounts", {
      accessToken,
    }),
  createMasterDataBankAccount: (
    accessToken: string,
    body: CreateMasterDataBankAccountRequest,
  ) =>
    apiFetch<MasterDataBankAccount>("/master-data/bank-accounts", {
      accessToken,
      body,
      method: "POST",
    }),
  inventoryAvailability: (accessToken: string) =>
    apiFetch<InventoryAvailabilityRow[]>("/inventory/availability", {
      accessToken,
    }),
  inventoryReservations: (accessToken: string) =>
    apiFetch<InventoryReservation[]>("/inventory/reservations", {
      accessToken,
    }),
  inventoryTransfers: (accessToken: string) =>
    apiFetch<InventoryTransfer[]>("/inventory/transfers", { accessToken }),
  postStockAdjustment: (
    accessToken: string,
    body: PostStockAdjustmentRequest,
  ) =>
    apiFetch<unknown>("/inventory/adjustments", {
      accessToken,
      body,
      method: "POST",
    }),
  createStockTransfer: (
    accessToken: string,
    body: CreateStockTransferRequest,
  ) =>
    apiFetch<InventoryTransfer>("/inventory/transfers", {
      accessToken,
      body,
      method: "POST",
    }),
  dispatchStockTransfer: (accessToken: string, transferId: string) =>
    apiFetch<InventoryTransfer>(`/inventory/transfers/${transferId}/dispatch`, {
      accessToken,
      method: "POST",
    }),
  receiveStockTransfer: (accessToken: string, transferId: string) =>
    apiFetch<InventoryTransfer>(`/inventory/transfers/${transferId}/receive`, {
      accessToken,
      method: "POST",
    }),
  inventoryCounts: (accessToken: string) =>
    apiFetch<InventoryStockCount[]>("/inventory/counts", { accessToken }),
  createStockCount: (accessToken: string, body: CreateStockCountRequest) =>
    apiFetch<InventoryStockCount>("/inventory/counts", {
      accessToken,
      body,
      method: "POST",
    }),
  recordStockCountLine: (
    accessToken: string,
    countId: string,
    lineId: string,
    body: RecordStockCountLineRequest,
  ) =>
    apiFetch<InventoryStockCount>(
      `/inventory/counts/${countId}/lines/${lineId}`,
      {
        accessToken,
        body,
        method: "PATCH",
      },
    ),
  submitStockCount: (accessToken: string, countId: string) =>
    apiFetch<InventoryStockCount>(`/inventory/counts/${countId}/submit`, {
      accessToken,
      method: "POST",
    }),
  postStockCount: (accessToken: string, countId: string) =>
    apiFetch<InventoryStockCount>(`/inventory/counts/${countId}/post`, {
      accessToken,
      method: "POST",
    }),
  quarantineStock: (accessToken: string, body: QuarantineStockRequest) =>
    apiFetch<unknown>("/inventory/quarantine", {
      accessToken,
      body,
      method: "POST",
    }),
  releaseQuarantinedStock: (
    accessToken: string,
    body: QuarantineStockRequest,
  ) =>
    apiFetch<unknown>("/inventory/quarantine/release", {
      accessToken,
      body,
      method: "POST",
    }),
  salesControlSummary: (
    accessToken: string,
    query?: ApiFetchOptions["query"],
  ) =>
    apiFetch<SalesControlSummary>("/sales/reports/control-summary", {
      accessToken,
      query,
    }),
  monthlySales: (accessToken: string) =>
    apiFetch<MonthlySales>("/sales/reports/monthly", { accessToken }),
  salesOrders: (accessToken: string) =>
    apiFetch<SalesOrder[]>("/sales/orders", { accessToken }),
  searchSalesOrders: (accessToken: string, address: ListAddress<string>) =>
    apiFetch<SalesOrderSearch>(`/sales/orders/search?${listQuery(address)}`, {
      accessToken,
    }),
  salesOrder: (accessToken: string, orderId: string) =>
    apiFetch<SalesOrder>(`/sales/orders/${orderId}`, { accessToken }),
  createSalesOrder: (accessToken: string, body: CreateSalesOrderRequest) =>
    apiFetch<SalesOrder>("/sales/orders", {
      accessToken,
      body,
      method: "POST",
    }),
  updateSalesOrder: (
    accessToken: string,
    orderId: string,
    body: UpdateSalesOrderRequest,
  ) =>
    apiFetch<SalesOrder>(`/sales/orders/${orderId}`, {
      accessToken,
      body,
      method: "PATCH",
    }),
  submitSalesOrder: (accessToken: string, orderId: string) =>
    apiFetch<SalesOrder>(`/sales/orders/${orderId}/submit`, {
      accessToken,
      method: "POST",
    }),
  cancelSalesOrder: (
    accessToken: string,
    orderId: string,
    body: { reason?: string },
  ) =>
    apiFetch<SalesOrder>(`/sales/orders/${orderId}/cancel`, {
      accessToken,
      body,
      method: "POST",
    }),
  approveSalesOrder: (
    accessToken: string,
    orderId: string,
    body: { decisionNote?: string },
  ) =>
    apiFetch<SalesOrder>(`/sales/orders/${orderId}/approve`, {
      accessToken,
      body,
      method: "POST",
    }),
  rejectSalesOrder: (
    accessToken: string,
    orderId: string,
    body: { decisionNote?: string },
  ) =>
    apiFetch<SalesOrder>(`/sales/orders/${orderId}/reject`, {
      accessToken,
      body,
      method: "POST",
    }),
  returnSalesOrder: (
    accessToken: string,
    orderId: string,
    body: { decisionNote?: string },
  ) =>
    apiFetch<SalesOrder>(`/sales/orders/${orderId}/return`, {
      accessToken,
      body,
      method: "POST",
    }),
  reserveSalesOrder: (accessToken: string, orderId: string) =>
    apiFetch<{
      order: SalesOrder;
      reservations: unknown[];
      shortages: Array<{
        availableQty: string;
        productId: string;
        requiredQty: string;
        salesOrderLineId: string;
      }>;
    }>(`/sales/orders/${orderId}/reserve`, {
      accessToken,
      method: "POST",
    }),
  dispatchSalesOrder: (
    accessToken: string,
    orderId: string,
    body: { note?: string; reference: string },
  ) =>
    apiFetch<unknown>(`/sales/orders/${orderId}/dispatch`, {
      accessToken,
      body,
      method: "POST",
    }),
  generateInvoiceFromDispatch: (
    accessToken: string,
    dispatchId: string,
    body: { dueDate?: string; invoiceDate?: string },
  ) =>
    apiFetch<SalesInvoice>(`/sales/dispatches/${dispatchId}/invoice`, {
      accessToken,
      body,
      method: "POST",
    }),
  salesInvoices: (accessToken: string) =>
    apiFetch<SalesInvoice[]>("/sales/invoices", { accessToken }),
  postSalesInvoice: (accessToken: string, invoiceId: string) =>
    apiFetch<{ invoice: SalesInvoice; journal: unknown }>(
      `/sales/invoices/${invoiceId}/post`,
      {
        accessToken,
        method: "POST",
      },
    ),
  recordInvoicePayment: (
    accessToken: string,
    invoiceId: string,
    body: {
      amountMinor: number;
      bankAccountId?: string;
      method?: string;
      note?: string;
      paymentDate?: string;
      reference: string;
    },
  ) =>
    apiFetch<{
      invoice: SalesInvoice;
      journal: unknown;
      payment: SalesPayment;
    }>(`/sales/invoices/${invoiceId}/payments`, {
      accessToken,
      body,
      method: "POST",
    }),
  reverseCustomerPayment: (
    accessToken: string,
    paymentId: string,
    body: { reason: string },
  ) =>
    apiFetch<{ payment: SalesPayment }>(
      `/sales/payments/${paymentId}/reverse`,
      { accessToken, body, method: "POST" },
    ),
  salesPayments: (accessToken: string) =>
    apiFetch<SalesPayment[]>("/sales/payments", { accessToken }),
  salesReturns: (accessToken: string) =>
    apiFetch<SalesReturn[]>("/sales/returns", { accessToken }),
  salesCreditNotes: (accessToken: string) =>
    apiFetch<CreditNote[]>("/sales/credit-notes", { accessToken }),
  createCustomerReturn: (
    accessToken: string,
    body: CreateCustomerReturnRequest,
  ) =>
    apiFetch<SalesReturn>("/sales/returns/customer", {
      accessToken,
      body,
      method: "POST",
    }),
  receiveCustomerReturn: (
    accessToken: string,
    returnId: string,
    body: ReceiveCustomerReturnRequest,
  ) =>
    apiFetch<SalesReturn>(`/sales/returns/${returnId}/receive`, {
      accessToken,
      body,
      method: "POST",
    }),
  generateCreditNoteFromReturn: (
    accessToken: string,
    returnId: string,
    body: GenerateCreditNoteRequest,
  ) =>
    apiFetch<CreditNote>(`/sales/returns/${returnId}/credit-note`, {
      accessToken,
      body,
      method: "POST",
    }),
  postCreditNote: (accessToken: string, creditNoteId: string) =>
    apiFetch<{ creditNote: CreditNote; journal: unknown }>(
      `/sales/credit-notes/${creditNoteId}/post`,
      {
        accessToken,
        method: "POST",
      },
    ),
  salesFulfilmentExceptions: (
    accessToken: string,
    query?: ApiFetchOptions["query"],
  ) =>
    apiFetch<SalesFulfilmentExceptions>(
      "/sales/reports/fulfilment-exceptions",
      { accessToken, query },
    ),
  salesReceivablesAging: (
    accessToken: string,
    query?: ApiFetchOptions["query"],
  ) =>
    apiFetch<SalesReceivablesAging>("/sales/reports/receivables-aging", {
      accessToken,
      query,
    }),
  purchasingControlSummary: (
    accessToken: string,
    query?: ApiFetchOptions["query"],
  ) =>
    apiFetch<PurchasingControlSummary>("/purchasing/reports/control-summary", {
      accessToken,
      query,
    }),
  purchaseOrders: (accessToken: string) =>
    apiFetch<PurchaseOrder[]>("/purchasing/orders", { accessToken }),
  searchPurchaseOrders: (accessToken: string, address: ListAddress<string>) =>
    apiFetch<PurchaseOrderSearch>(
      `/purchasing/orders/search?${listQuery(address)}`,
      { accessToken },
    ),
  createPurchaseOrder: (
    accessToken: string,
    body: CreatePurchaseOrderRequest,
  ) =>
    apiFetch<PurchaseOrder>("/purchasing/orders", {
      accessToken,
      body,
      method: "POST",
    }),
  updatePurchaseOrder: (
    accessToken: string,
    orderId: string,
    body: UpdatePurchaseOrderRequest,
  ) =>
    apiFetch<PurchaseOrder>(`/purchasing/orders/${orderId}`, {
      accessToken,
      body,
      method: "PATCH",
    }),
  purchaseOrder: (accessToken: string, orderId: string) =>
    apiFetch<PurchaseOrder>(`/purchasing/orders/${orderId}`, { accessToken }),
  submitPurchaseOrder: (accessToken: string, orderId: string) =>
    apiFetch<PurchaseOrder>(`/purchasing/orders/${orderId}/submit`, {
      accessToken,
      method: "POST",
    }),
  cancelPurchaseOrder: (
    accessToken: string,
    orderId: string,
    body: { reason?: string },
  ) =>
    apiFetch<PurchaseOrder>(`/purchasing/orders/${orderId}/cancel`, {
      accessToken,
      body,
      method: "POST",
    }),
  approvePurchaseOrder: (
    accessToken: string,
    orderId: string,
    body: { decisionNote?: string },
  ) =>
    apiFetch<PurchaseOrder>(`/purchasing/orders/${orderId}/approve`, {
      accessToken,
      body,
      method: "POST",
    }),
  rejectPurchaseOrder: (
    accessToken: string,
    orderId: string,
    body: { decisionNote?: string },
  ) =>
    apiFetch<PurchaseOrder>(`/purchasing/orders/${orderId}/reject`, {
      accessToken,
      body,
      method: "POST",
    }),
  returnPurchaseOrder: (
    accessToken: string,
    orderId: string,
    body: { decisionNote?: string },
  ) =>
    apiFetch<PurchaseOrder>(`/purchasing/orders/${orderId}/return`, {
      accessToken,
      body,
      method: "POST",
    }),
  receivePurchaseOrder: (
    accessToken: string,
    orderId: string,
    body: ReceivePurchaseOrderRequest,
  ) =>
    apiFetch<{ order: PurchaseOrder; receipt: PurchaseReceipt }>(
      `/purchasing/orders/${orderId}/receive`,
      {
        accessToken,
        body,
        method: "POST",
      },
    ),
  supplierBills: (accessToken: string) =>
    apiFetch<SupplierBill[]>("/purchasing/supplier-bills", { accessToken }),
  generateSupplierBillFromReceipt: (
    accessToken: string,
    receiptId: string,
    body: GenerateSupplierBillRequest,
  ) =>
    apiFetch<SupplierBill>(`/purchasing/receipts/${receiptId}/bill`, {
      accessToken,
      body,
      method: "POST",
    }),
  postSupplierBill: (accessToken: string, billId: string) =>
    apiFetch<{ supplierBill: SupplierBill; journal: unknown }>(
      `/purchasing/supplier-bills/${billId}/post`,
      {
        accessToken,
        method: "POST",
      },
    ),
  recordSupplierPayment: (
    accessToken: string,
    billId: string,
    body: RecordSupplierPaymentRequest,
  ) =>
    apiFetch<{
      journal: unknown;
      payment: SupplierPayment;
      supplierBill: SupplierBill;
    }>(`/purchasing/supplier-bills/${billId}/payments`, {
      accessToken,
      body,
      method: "POST",
    }),
  reverseSupplierPayment: (
    accessToken: string,
    paymentId: string,
    body: { reason: string },
  ) =>
    apiFetch<{ payment: SupplierPayment }>(
      `/purchasing/payments/${paymentId}/reverse`,
      { accessToken, body, method: "POST" },
    ),
  supplierPayments: (accessToken: string) =>
    apiFetch<SupplierPayment[]>("/purchasing/payments", { accessToken }),
  purchasingExceptions: (
    accessToken: string,
    query?: ApiFetchOptions["query"],
  ) =>
    apiFetch<PurchasingExceptions>(
      "/purchasing/reports/purchasing-exceptions",
      { accessToken, query },
    ),
  payablesAging: (accessToken: string, query?: ApiFetchOptions["query"]) =>
    apiFetch<PayablesAging>("/purchasing/reports/payables-aging", {
      accessToken,
      query,
    }),
  postingAccountReadiness: (accessToken: string) =>
    apiFetch<PostingAccountReadiness[]>("/finance/setup/posting-accounts", {
      accessToken,
    }),
  addStandardAccounts: (accessToken: string) =>
    apiFetch<{ accountsAdded: number; rolesConnected: number }>(
      "/finance/setup/standard-accounts",
      { accessToken, method: "POST" },
    ),
  setPostingAccount: (accessToken: string, role: string, accountId: string) =>
    apiFetch<unknown>(
      `/finance/setup/posting-accounts/${encodeURIComponent(role)}`,
      {
        accessToken,
        body: { accountId },
        method: "PUT",
      },
    ),
  accountingPeriods: (accessToken: string) =>
    apiFetch<AccountingPeriod[]>("/finance/periods", { accessToken }),
  createAccountingPeriod: (
    accessToken: string,
    body: CreateAccountingPeriodRequest,
  ) =>
    apiFetch<AccountingPeriod>("/finance/periods", {
      accessToken,
      body,
      method: "POST",
    }),
  createAccountingYear: (accessToken: string, body: { startMonth?: number }) =>
    apiFetch<{ periodsAdded: number }>("/finance/periods/year", {
      accessToken,
      body,
      method: "POST",
    }),
  lockAccountingPeriod: (accessToken: string, periodId: string) =>
    apiFetch<AccountingPeriod>(`/finance/periods/${periodId}/lock`, {
      accessToken,
      method: "POST",
    }),
  financeJournals: (accessToken: string) =>
    apiFetch<Journal[]>("/finance/journals", { accessToken }),
  createManualJournal: (
    accessToken: string,
    body: CreateManualJournalRequest,
  ) =>
    apiFetch<Journal>("/finance/journals/manual", {
      accessToken,
      body,
      method: "POST",
    }),
  postJournal: (accessToken: string, journalId: string) =>
    apiFetch<Journal>(`/finance/journals/${journalId}/post`, {
      accessToken,
      method: "POST",
    }),
  reverseJournal: (
    accessToken: string,
    journalId: string,
    body: ReverseJournalRequest,
  ) =>
    apiFetch<Journal>(`/finance/journals/${journalId}/reverse`, {
      accessToken,
      body,
      method: "POST",
    }),
  trialBalance: (accessToken: string, query?: ApiFetchOptions["query"]) =>
    apiFetch<TrialBalance>("/finance/reports/trial-balance", {
      accessToken,
      query,
    }),
  savedReports: (accessToken: string) =>
    apiFetch<SavedReport[]>("/reports/saved", { accessToken }),
  createSavedReport: (accessToken: string, body: CreateSavedReportRequest) =>
    apiFetch<SavedReport>("/reports/saved", {
      accessToken,
      body,
      method: "POST",
    }),
  updateSavedReport: (
    accessToken: string,
    savedReportId: string,
    body: UpdateSavedReportRequest,
  ) =>
    apiFetch<SavedReport>(`/reports/saved/${savedReportId}`, {
      accessToken,
      body,
      method: "PATCH",
    }),
  archiveSavedReport: (accessToken: string, savedReportId: string) =>
    apiFetch<SavedReport>(`/reports/saved/${savedReportId}/archive`, {
      accessToken,
      method: "POST",
    }),
  reportSnapshots: (accessToken: string, savedReportId: string) =>
    apiFetch<ReportSnapshot[]>(`/reports/saved/${savedReportId}/snapshots`, {
      accessToken,
    }),
  requestReportSnapshot: (
    accessToken: string,
    savedReportId: string,
    body: RequestReportSnapshotRequest,
  ) =>
    apiFetch<ReportSnapshot>(`/reports/saved/${savedReportId}/snapshots`, {
      accessToken,
      body,
      method: "POST",
    }),
  documentTemplates: (accessToken: string) =>
    apiFetch<DocumentTemplate[]>("/document-renders/templates/list", {
      accessToken,
    }),
  createDocumentTemplate: (
    accessToken: string,
    body: CreateDocumentTemplateRequest,
  ) =>
    apiFetch<DocumentTemplate>("/document-renders/templates", {
      accessToken,
      body,
      method: "POST",
    }),
  updateDocumentTemplate: (
    accessToken: string,
    templateId: string,
    body: UpdateDocumentTemplateRequest,
  ) =>
    apiFetch<DocumentTemplate>(`/document-renders/templates/${templateId}`, {
      accessToken,
      body,
      method: "PATCH",
    }),
  archiveDocumentTemplate: (accessToken: string, templateId: string) =>
    apiFetch<DocumentTemplate>(
      `/document-renders/templates/${templateId}/archive`,
      {
        accessToken,
        method: "POST",
      },
    ),
  documentRenders: (accessToken: string) =>
    apiFetch<DocumentRender[]>("/document-renders", { accessToken }),
  requestDocumentRender: (
    accessToken: string,
    body: RequestDocumentRenderRequest,
  ) =>
    apiFetch<DocumentRender>("/document-renders", {
      accessToken,
      body,
      method: "POST",
    }),
  exportJobs: (accessToken: string) =>
    apiFetch<PaginatedResponse<ExportJob>>("/exports", {
      accessToken,
      query: { page: 1, pageSize: 20 },
    }),
  exportJobsPage: (accessToken: string, page: number) =>
    apiFetch<PaginatedResponse<ExportJob>>("/exports", {
      accessToken,
      query: { page, pageSize: 20 },
    }),
  tenantExportJobsPage: (accessToken: string, page: number) =>
    apiFetch<PaginatedResponse<ExportJob>>("/operations/tenant-export-jobs", {
      accessToken,
      query: { page, pageSize: 20 },
    }),
  fileDownloadUrl: (accessToken: string, fileId: string) =>
    apiFetch<FileDownloadUrl>(
      `/files/${encodeURIComponent(fileId)}/download-url`,
      { accessToken },
    ),
  auditEvents: (
    accessToken: string,
    query: {
      page?: number;
      pageSize?: number;
      action?: string;
      entityType?: string;
      entityId?: string;
    },
    signal?: AbortSignal,
  ) =>
    apiFetch<PaginatedAuditEvents>("/audit/events", {
      accessToken,
      query,
      signal,
    }),
  requestTenantExport: (
    accessToken: string,
    body: RequestTenantExportRequest,
  ) =>
    apiFetch<ExportJob>("/operations/tenant-export", {
      accessToken,
      body,
      method: "POST",
    }),
  supportAccessGrants: (accessToken: string) =>
    apiFetch<SupportAccessGrant[]>("/operations/support-access/grants", {
      accessToken,
    }),
  createSupportAccessGrant: (
    accessToken: string,
    body: CreateSupportAccessGrantRequest,
  ) =>
    apiFetch<SupportAccessGrant>("/operations/support-access/grants", {
      accessToken,
      body,
      method: "POST",
    }),
  revokeSupportAccessGrant: (
    accessToken: string,
    grantId: string,
    body: RevokeSupportAccessGrantRequest,
  ) =>
    apiFetch<SupportAccessGrant>(
      `/operations/support-access/grants/${grantId}/revoke`,
      {
        accessToken,
        body,
        method: "POST",
      },
    ),
  retentionPolicies: (accessToken: string) =>
    apiFetch<RetentionPolicy[]>("/operations/retention-policies", {
      accessToken,
    }),
  upsertRetentionPolicy: (
    accessToken: string,
    body: UpsertRetentionPolicyRequest,
  ) =>
    apiFetch<RetentionPolicy>("/operations/retention-policies", {
      accessToken,
      body,
      method: "POST",
    }),
  notifications: (accessToken: string, query?: ApiFetchOptions["query"]) =>
    apiFetch<PaginatedNotifications>("/notifications", {
      accessToken,
      query,
    }),
  unreadNotificationCount: (accessToken: string) =>
    apiFetch<{ unreadCount: number }>("/notifications/unread-count", {
      accessToken,
    }),
  notificationPreferences: (accessToken: string) =>
    apiFetch<NotificationPreference[]>("/notifications/preferences", {
      accessToken,
    }),
  updateNotificationPreference: (
    accessToken: string,
    body: UpdateNotificationPreferenceRequest,
  ) =>
    apiFetch<NotificationPreference>("/notifications/preferences", {
      accessToken,
      body,
      method: "POST",
    }),
  markNotificationRead: (accessToken: string, notificationId: string) =>
    apiFetch<NotificationItem>(`/notifications/${notificationId}/read`, {
      accessToken,
      method: "POST",
    }),
  markAllNotificationsRead: (accessToken: string) =>
    apiFetch<{ readAt: string; updatedCount: number }>(
      "/notifications/read-all",
      {
        accessToken,
        method: "POST",
      },
    ),
  emailDispatches: (accessToken: string) =>
    apiFetch<EmailDispatch[]>("/email-dispatches", { accessToken }),
  requestEmailDispatch: (
    accessToken: string,
    body: RequestEmailDispatchRequest,
  ) =>
    apiFetch<EmailDispatch>("/email-dispatches", {
      accessToken,
      body,
      method: "POST",
    }),
  currentSubscription: (accessToken: string) =>
    apiFetch<TenantSubscription>("/operations/subscription/current", {
      accessToken,
    }),
  platformInvoices: (accessToken: string) =>
    apiFetch<PlatformSubscriptionInvoice[]>(
      "/operations/subscription/invoices",
      {
        accessToken,
      },
    ),
  initializePlatformInvoicePayment: (accessToken: string, invoiceId: string) =>
    apiFetch<PlatformPaymentLink>(
      `/operations/subscription/invoices/${invoiceId}/payment-link`,
      {
        accessToken,
        method: "POST",
      },
    ),
  verifyPlatformInvoicePayment: (accessToken: string, invoiceId: string) =>
    apiFetch<PlatformPaymentVerification>(
      `/operations/subscription/invoices/${invoiceId}/verify-payment`,
      {
        accessToken,
        method: "POST",
      },
    ),
  bankStatements: (accessToken: string) =>
    apiFetch<BankStatement[]>("/finance/bank-statements", { accessToken }),
  createBankStatement: (
    accessToken: string,
    body: CreateBankStatementRequest,
  ) =>
    apiFetch<BankStatement>("/finance/bank-statements", {
      accessToken,
      body,
      method: "POST",
    }),
  bankStatementLineSuggestions: (
    accessToken: string,
    statementId: string,
    lineId: string,
    query?: ApiFetchOptions["query"],
  ) =>
    apiFetch<BankMatchSuggestionResponse>(
      `/finance/bank-statements/${statementId}/lines/${lineId}/suggestions`,
      { accessToken, query },
    ),
  matchBankStatementLine: (
    accessToken: string,
    statementId: string,
    lineId: string,
    body: MatchBankStatementLineRequest,
  ) =>
    apiFetch<BankStatement>(
      `/finance/bank-statements/${statementId}/lines/${lineId}/matches`,
      {
        accessToken,
        body,
        method: "POST",
      },
    ),
  reverseBankReconciliationMatch: (
    accessToken: string,
    statementId: string,
    lineId: string,
    matchId: string,
    body: ReverseBankReconciliationMatchRequest,
  ) =>
    apiFetch<BankStatement>(
      `/finance/bank-statements/${statementId}/lines/${lineId}/matches/${matchId}/reverse`,
      {
        accessToken,
        body,
        method: "POST",
      },
    ),
  usageSummary: (accessToken: string) =>
    apiFetch<UsageSummary>("/operations/usage-summary", { accessToken }),
};
