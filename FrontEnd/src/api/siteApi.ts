
import { HttpMethods, httpRequest } from "../services";

export const getsitesData = () => {
  return httpRequest({
    url: "/sites",
    method: HttpMethods.GET,
  });
};

export const createSiteData = <T extends object>(siteData: T) => {
  return httpRequest<undefined, T>({
    url: "/sites",
    method: HttpMethods.POST,
    payload: siteData,
  });
};

export const updateSiteData = <T extends object>(
  siteId: number | string,
  siteData: T
) => {
  return httpRequest<undefined, T>({
    url: `/sites/${siteId}`,
    method: HttpMethods.PUT,
    payload: siteData,
  });
};
