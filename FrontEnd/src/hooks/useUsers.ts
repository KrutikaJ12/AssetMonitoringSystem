
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createUserData,
  getusersData,
  updateUserData,
} from "../api/userApi";

type CreateUserVariables = object;

type UpdateUserVariables = {
  userId: Parameters<typeof updateUserData>[0];
  userData: Parameters<typeof updateUserData>[1];
};

export const useUsers = () => {
  return useQuery({
    queryKey: ["/users"],
    queryFn: getusersData,
  });
};

export const useCreateUser = () => {
  return useMutation({
    mutationFn: (userData: CreateUserVariables) =>
      createUserData(userData),
  });
};

export const useUpdateUser = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ userId, userData }: UpdateUserVariables) =>
      updateUserData(userId, userData),

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["/users"],
      });
    },
  });
};
