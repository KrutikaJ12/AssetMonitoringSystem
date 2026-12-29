
import { httpRequest, HttpMethods } from "../services";
import type { DashboardResponse } from "../types/dashboard";

export const getDashboard = () => {
  return httpRequest<undefined, undefined>({
    url: "/dashboard",
    method: HttpMethods.GET,
  }) as Promise<DashboardResponse>;
};
