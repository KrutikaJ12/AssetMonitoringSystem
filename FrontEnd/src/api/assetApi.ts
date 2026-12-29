
import { httpRequest, HttpMethods } from "../services";

export const getAssetsData = (siteId?: string | number | null) => {
  return httpRequest({
    url: "/assets",
    method: HttpMethods.GET,
    params: siteId ? { siteId } : {},
  });
};

export const createAssetData = <T extends object>(assetData: T) => {
  return httpRequest<undefined, T>({
    url: "/assets",
    method: HttpMethods.POST,
    payload: assetData,
  });
};

export const updateAssetData = <T extends object>(
  assetId: number | string,
  assetData: T
) => {
  return httpRequest<undefined, T>({
    url: `/assets/${assetId}`,
    method: HttpMethods.PUT,
    payload: assetData,
  });
};
