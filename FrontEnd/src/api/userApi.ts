
import { httpRequest, HttpMethods } from "../services";
export const getusersData = () => {
  return httpRequest({
    url: "/users",
    method: HttpMethods.GET,
  });
};

export const createUserData = <T extends object>(userData: T) => {
  return httpRequest<undefined, T>({
    url: "/users",
   method: HttpMethods.POST,
    payload: userData,
  });
};

export const updateUserData = <T extends object>(
  userId: number | string,
  userData: T
) => {
  return httpRequest<undefined, T>({
    url: `/users/${userId}`,
   method: HttpMethods.PUT,
    payload: userData,
  });
};
