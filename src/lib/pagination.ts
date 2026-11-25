export interface Page<T> {
  rows: T[];
  count: number | null;
}
// The server may enforce a smaller row limit than our requested page size.
export async function collectPages<T>(
  fetchPage: (offset: number, limit: number) => Promise<Page<T>>,
  limit = 500,
): Promise<T[]> {
  const rows: T[] = [];
  let total: number | null = null;
  for (let request = 0; request < 10000; request++) {
    const page = await fetchPage(rows.length, limit);
    if (page.count !== null) total = page.count;
    if (page.rows.length === 0) {
      if (total !== null && rows.length < total)
        throw new Error("Respons database terpotong.");
      return rows;
    }
    rows.push(...page.rows);
    if (total !== null && rows.length >= total) return rows;
    if (total === null && page.rows.length < limit) return rows;
  }
  throw new Error("Pagination database melebihi batas.");
}
