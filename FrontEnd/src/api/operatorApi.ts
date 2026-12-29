
import { httpRequest, HttpMethods } from "../services";

export const getoperatorsData = () => {
  return httpRequest({
    url: "/operators",
    method: HttpMethods.GET,
  });
};

export const createOperatorData = <T extends object>(operatorData: T) => {
  return httpRequest<undefined, T>({
    url: "/operators",
    method: HttpMethods.POST,
    payload: operatorData,
  });
};

export const updateOperatorData = <T extends object>(
  operatorId: number | string,
  operatorData: T
) => {
  return httpRequest<undefined, T>({
    url: `/operators/${operatorId}`,
    method: HttpMethods.PUT,
    payload: operatorData,
  });
};
