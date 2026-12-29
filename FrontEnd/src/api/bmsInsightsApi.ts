
import { HttpMethods, httpRequest } from "../services";

export const getBmsData = (assetId: number | string) => {
  return httpRequest({
    url: `/bms/${assetId}`,
    method: HttpMethods.GET,
  });
};
