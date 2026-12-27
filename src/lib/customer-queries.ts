import { queryOptions } from "@tanstack/react-query";
import { getCustomerProfile, getCustomerOrders } from "./customer.functions";
export const customerProfileOptions = (userId: string) =>
  queryOptions({ queryKey: ["customer", userId, "profile"], queryFn: () => getCustomerProfile() });
export const customerOrdersOptions = (userId: string, page: number) =>
  queryOptions({
    queryKey: ["customer", userId, "orders", page],
    queryFn: () => getCustomerOrders({ data: { page } }),
  });
