import { queryOptions } from "@tanstack/react-query";
import { getAdminCustomers } from "./admin-customers.functions";
export function adminCustomersQuery(q: string, filter: string, offset: number) {
  return queryOptions({
    queryKey: ["admin", "customers", q, filter, offset],
    queryFn: () => getAdminCustomers({ data: { q, filter, offset, limit: 25 } }),
    staleTime: 0,
  });
}
