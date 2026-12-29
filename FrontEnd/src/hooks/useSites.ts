import { createSiteData, getsitesData, updateSiteData } from "../api/siteApi";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

type UpdateSiteVariables = {
  siteId: Parameters<typeof updateSiteData>[0];
  siteData: Parameters<typeof updateSiteData>[1];
};

export const useSites = () => {
  return useQuery({
    queryKey: ["/sites"],
    queryFn: getsitesData,
  });
};

export const useCreateSite = () =>
  useMutation({
    mutationFn: (siteData: Record<string, unknown>) =>
      createSiteData(siteData),
  });

export const useUpdateSite = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ siteId, siteData }: UpdateSiteVariables) =>
      updateSiteData(siteId, siteData),

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["/sites"],
      });
    },
  });
};