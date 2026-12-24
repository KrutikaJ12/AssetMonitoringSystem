
import { httpMethods, httpRequest } from "../services";

export const getusersData = () => {
  return httpRequest({
    url: "/users",
    method: httpMethods.get,
  });
};

export const createUserData = <T extends object>(userData: T) => {
  return httpRequest<undefined, T>({
    url: "/users",
    method: httpMethods.post,
    payload: userData,
  });
};

export const updateUserData = <T extends object>(
  userId: number | string,
  userData: T
) => {
  return httpRequest<undefined, T>({
    url: `/users/${userId}`,
    method: httpMethods.put,
    payload: userData,
  });
};
