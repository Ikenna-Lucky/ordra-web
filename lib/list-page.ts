export const pageSize = 50;

export type ListAddress<F extends string> = {
  filter: F;
  page: number;
  search: string;
};

export function pageOf<T>(rows: T[], wantedPage: number) {
  const totalPages = Math.max(1, Math.ceil(rows.length / pageSize));
  const page = Math.min(wantedPage, totalPages);

  return {
    page,
    pageSize,
    rows: rows.slice((page - 1) * pageSize, page * pageSize),
    total: rows.length,
    totalPages,
  };
}

// Anyone can edit the address, so only accept values the list can use.
export function readAddress<F extends string>(
  params: { get(name: string): string | null },
  filters: readonly F[],
): ListAddress<F> {
  const page = Number.parseInt(params.get("page") ?? "", 10);

  return {
    filter: filters.find((name) => name === params.get("filter")) ?? filters[0],
    page: page > 0 ? Math.min(page, 100000) : 1,
    search: (params.get("search") ?? "").slice(0, 120),
  };
}

export function changeAddress(
  current: string,
  changes: { filter?: string; page?: string; search?: string },
) {
  const params = new URLSearchParams(current);
  params.delete("page");

  for (const [name, value] of Object.entries(changes)) {
    if (value) params.set(name, value);
    else params.delete(name);
  }

  const query = params.toString();
  return query ? `?${query}` : "";
}
