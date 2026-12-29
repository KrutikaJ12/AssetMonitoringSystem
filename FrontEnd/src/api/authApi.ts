
import { httpRequest, HttpMethods } from "../services";

export interface LoginPayload {
  loginId: string;
  password: string;
}

export const login = (data: LoginPayload) => {
  return httpRequest<undefined, LoginPayload>({
    url: "/auth/login",
    method: HttpMethods.POST,
    payload: data,
  });
};

export const logout = () => {
  return httpRequest({
    url: "/auth/logout",
    method: HttpMethods.POST,
  });
};
