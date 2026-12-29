import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createAssetData,
  getAssetsData,
  updateAssetData,
} from "../api/assetApi";
interface AssetFormData {
  assetCode: string;
  assetName: string;
  assetTypeId: string;
  regNo: string;
  siteId: string;
  status: string;
  operator: string;
}

interface UpdateAssetParams {
  assetId: string;
  assetData: AssetFormData;
}
export const useGetAssets = (siteId: string | number | null = null) => {
  const { data, isLoading, error } = useQuery({
    queryKey: ["assets", siteId],
    queryFn: () => getAssetsData(siteId),
  });

  return {
    data,
    isLoading,
    error,
  };
};

export const useCreateAsset = () =>
  useMutation({
    mutationFn: (assetData: AssetFormData) => createAssetData(assetData),
  });

export const useUpdateAsset = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ assetId, assetData }: UpdateAssetParams) =>
      updateAssetData(assetId, assetData),

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["assets"],
      });
    },
  });
};
