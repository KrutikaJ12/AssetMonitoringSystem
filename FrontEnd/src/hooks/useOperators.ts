import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import {
  createOperatorData,
  getoperatorsData,
  updateOperatorData,
} from "../api/operatorApi";

import type {
  OperatorResponse,
  OperatorFormData,
} from "../types/operator";

interface UpdateOperatorVariables {
  operatorId: string;
  operatorData: OperatorFormData;
}

export const useOperators = () => {
  return useQuery<OperatorResponse>({
    queryKey: ["operators"],
    queryFn: getoperatorsData,
  });
};

export const useCreateOperator = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (operatorData: OperatorFormData) =>
      createOperatorData(operatorData),

    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["operators"] });
    },
  });
};

export const useUpdateOperator = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ operatorId, operatorData }: UpdateOperatorVariables) =>
      updateOperatorData(operatorId, operatorData),

    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["operators"] });
    },
  });
};