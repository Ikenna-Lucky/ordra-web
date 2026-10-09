export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:4000/api";

export type ApiFetchOptions = Omit<RequestInit, "body" | "headers"> & {
  accessToken?: string;
  body?: unknown;
  headers?: HeadersInit;
  query?: Record<string, boolean | number | string | undefined>;
};

export type ApiEnvelope<T> = {
  data: T;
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

  if (accessToken) {
    requestHeaders.set("Authorization", `Bearer ${accessToken}`);
  }

  if (body !== undefined && !requestHeaders.has("Content-Type")) {
    requestHeaders.set("Content-Type", "application/json");
  }

  const response = await fetch(url, {
    ...init,
    body: body === undefined ? undefined : JSON.stringify(body),
    headers: requestHeaders,
  });

  if (!response.ok) {
    const payload = (await response.json().catch(() => ({
      error: {
        code: "HTTP_ERROR",
        message: `Request failed with status ${response.status}`,
      },
    }))) as ApiErrorPayload;

    throw new ApiError(response.status, payload);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

export function apiUrl(
  path: string,
  query?: ApiFetchOptions["query"],
): string {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const url = new URL(`${API_BASE_URL}${normalizedPath}`);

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
    branchId: string;
    code: string;
    name: string;
    isActive: boolean;
  }>;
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

export const ordraApi = {
  login: (body: LoginRequest) =>
    apiFetch<LoginResponse>("/auth/login", { method: "POST", body }),
  me: (accessToken: string) =>
    apiFetch<CurrentUserContext>("/auth/me", { accessToken }),
  tenantHealth: (accessToken: string) =>
    apiFetch<TenantHealthSummary>("/tenants/current/health-summary", {
      accessToken,
    }),
  tenantMarketSettings: (accessToken: string) =>
    apiFetch<TenantMarketSettings>("/tenants/current/market-settings", {
      accessToken,
    }),
  tenantStructure: (accessToken: string) =>
    apiFetch<TenantStructure>("/tenants/current/structure", { accessToken }),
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
  inventoryCounts: (accessToken: string) =>
    apiFetch<InventoryStockCount[]>("/inventory/counts", { accessToken }),
  salesControlSummary: (
    accessToken: string,
    query?: ApiFetchOptions["query"],
  ) =>
    apiFetch<SalesControlSummary>("/sales/reports/control-summary", {
      accessToken,
      query,
    }),
  purchasingControlSummary: (
    accessToken: string,
    query?: ApiFetchOptions["query"],
  ) =>
    apiFetch<PurchasingControlSummary>(
      "/purchasing/reports/control-summary",
      {
        accessToken,
        query,
      },
    ),
  usageSummary: (accessToken: string) =>
    apiFetch<UsageSummary>("/operations/usage-summary", { accessToken }),
};
