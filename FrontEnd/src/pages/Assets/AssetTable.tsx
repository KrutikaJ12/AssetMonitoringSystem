import { useState } from "react";
import Badge from "../../components/ui/badge/Badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
} from "../../components/ui/table";
import { Download, Eye, Search, SquarePen, Trash2, Bell } from "lucide-react";
import Button from "../../components/ui/button/Button";
// import Drawer from "../../ui/Drawer/Drawer";
import { Modal } from "../../components/ui/modal";
import AssetDetails from "./AssetDetails";
import { useAuth } from "../../hooks/useAuth";
import { useGetAssets } from "../../hooks/useAssets";
import AssetModal from "./AssetModal";
import { useSearchParams } from "react-router";
import { useNavigate } from "react-router";
import type { Asset } from "../../types/asset";
// const assetsData = [
//   {
//     assetId: "EX001",
//     assetName: "Excavator",
//     category: "Earth Moving",
//     site: "Mumbai",
//     status: "Active",
//     operator: "John",
//     engineHours: 1250,
//     idleHours: 180,
//     fuelLevel: 75,
//   },
//   {
//     assetId: "DT002",
//     assetName: "Dump Truck",
//     category: "Transport",
//     site: "Pune",
//     status: "Idle",
//     operator: "Mike",
//     engineHours: 980,
//     idleHours: 245,
//     fuelLevel: 58,
//   },
//   {
//     assetId: "CR003",
//     assetName: "Crane",
//     category: "Lifting Equipment",
//     site: "Delhi",
//     status: "Active",
//     operator: "David",
//     engineHours: 1540,
//     idleHours: 120,
//     fuelLevel: 82,
//   },
//   {
//     assetId: "BL004",
//     assetName: "Backhoe Loader",
//     category: "Earth Moving",
//     site: "Mumbai",
//     status: "Maintenance",
//     operator: "Rajesh",
//     engineHours: 2100,
//     idleHours: 340,
//     fuelLevel: 35,
//   },
//   {
//     assetId: "GR005",
//     assetName: "Motor Grader",
//     category: "Transport",
//     site: "Nagpur",
//     status: "Active",
//     operator: "Amit",
//     engineHours: 1320,
//     idleHours: 95,
//     fuelLevel: 68,
//   },
// ];

export function AssetTable() {
  // Read siteId on the Assets page
  const [searchParams] = useSearchParams();
  const siteId = searchParams.get("siteId");
  const { data } = useGetAssets(siteId);
  console.log("assetData", data);
  const [search, setSearch] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedSiteFilter, setSelectedSiteFilter] = useState("");
  const [status, setStatus] = useState("");
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [mode, setMode] = useState<"add" | "edit" | "view">("add");
  const [selectedAsset, setSelectedAsset] = useState<Asset | null>(null);
  const navigate = useNavigate();
  const hasFilters =
    search.trim() !== "" || selectedSiteFilter !== "" || status !== "";

  const assets: Asset[] = data?.assetData ?? [];

  const sites = Array.from(
    new Map<number, { id: number; name: string }>(
      assets
        .filter((asset) => asset.SiteID !== null && asset.SiteName !== null)
        .map((asset) => [
          asset.SiteID as number,
          {
            id: asset.SiteID as number,
            name: asset.SiteName as string,
          },
        ]),
    ).values(),
  );

  const filteredData: Asset[] = assets.filter((asset: Asset) => {
    const searchText = search.trim().toLowerCase();

    const matchesSearch = [
      asset.AssetCode,
      asset.AssetName,
      asset.AssetTypeName,
      asset.OperatorName,
    ].some((value) => value?.toLowerCase().includes(searchText));

    const matchesSite = selectedSiteFilter
      ? String(asset.SiteID) === selectedSiteFilter
      : true;

    const matchesStatus = status ? asset.Status === status : true;

    return matchesSearch && matchesSite && matchesStatus;
  });
  console.log(filteredData, "filter");
  const clearFilters = () => {
    setSearch("");
    setSelectedSiteFilter("");
    setStatus("");
  };
  const { hasPermission } = useAuth();
  const handleExport = () => {
    const headers = [
      "Asset ID",
      "Name",
      "Asset Type",
      "Site",
      "Status",
      "Operator",
      "Engine Hours",
      "Idle Hours",
      "Fuel",
    ];

    const csvData = filteredData
      .map((asset) =>
        [
          asset.AssetCode,
          asset.AssetName,
          asset.AssetTypeName,
          asset.SiteName,
          asset.Status ?? "N/A",
          asset.OperatorName ?? "N/A",
          asset.EngineHours ?? "",
          asset.IdleHours ?? "",
          asset.FuelPercentage ?? "",
        ].join(","),
      )
      .join("\n");

    const blob = new Blob([[headers.join(","), csvData].join("\n")], {
      type: "text/csv",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "assets_data.csv";
    link.click();

    // setToastType("success");
    // setToastMessage("Data exported successfully!");
    // setTimeout(() => setToastMessage(null), 3000);
  };

  const handleNavigateToLiveMap = (asset: Asset) => {
    if (!asset.SiteID) return;

    navigate("/admin/live-tracking", {
      state: {
        siteId: asset.SiteID,
        siteName: asset.SiteName,
        locationName: asset.SiteName,
      },
    });
  };
  const handleDelete = (asset: Asset) => {
    setSelectedAsset(asset);
    // Open your delete confirmation modal here.
  };

  const handleNotification = (asset: Asset) => {
    setSelectedAsset(asset);
    // Open your existing notification workflow here.
  };
  const getAssetTypeIcon = (assetTypeName: string) => {
    switch (assetTypeName.toLowerCase()) {
      case "diesel forklift":
        return "🚜";
      case "electric forklift":
        return "🔋";
      case "excavator":
        return "🏗️";
      default:
        return "🚘";
    }
  };
  return (
    <>
      <div className=" h-10 flex justify-end gap-4 mb-4  ">
        <Button
          onClick={() => {
            setIsModalOpen(true);
            setMode("add");
          }}
        >
          {" "}
          + Add Asset
        </Button>
        {hasPermission("ASSET_EXPORT") && (
          <button
            onClick={handleExport}
            className="inline-flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:bg-white/[0.03] dark:text-gray-400 transition"
          >
            <Download size={16} />
            Export
          </button>
        )}
      </div>
      <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white px-4 pb-3 pt-4 dark:border-gray-800 dark:bg-white/[0.03] sm:px-6">
        {/* Search + City/Branch Filters */}
        <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:flex-wrap">
          {/* Search */}
          <div className="relative flex-1 min-w-[200px]">
            <Search
              className="absolute left-3 top-2.5 text-gray-400"
              size={18}
            />
            <input
              type="text"
              placeholder="Search assets by AssetNo..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 rounded-lg border border-gray-300 bg-gray-50 text-sm focus:border-brand-500 focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-white"
            />
          </div>
          <Button size="sm" variant="outline">
            Status
          </Button>

          {/* Sites Filter */}
          <select
            value={selectedSiteFilter}
            onChange={(e) => setSelectedSiteFilter(e.target.value)}
            className="rounded-lg border border-gray-300 bg-gray-50 px-3 py-2 text-sm text-gray-700 min-w-[150px]"
          >
            <option value="">All sites</option>
            {sites.map((site) => (
              <option key={site.id} value={String(site.id)}>
                {site.name}
              </option>
            ))}
          </select>

          {/* Clear filters */}
          {hasFilters && (
            <button
              onClick={clearFilters}
              className="text-sm font-medium text-brand-600 hover:text-brand-700 dark:text-brand-400 whitespace-nowrap"
            >
              Clear filters
            </button>
          )}
        </div>

        <div className="flex flex-col gap-2 mb-4 sm:flex-row sm:items-center sm:justify-between">
          {/* <div>
            <h3 className="text-lg font-semibold text-gray-800 dark:text-white/90">
              Asset Allocation
            </h3>
          </div> */}
        </div>
        <div className="max-w-full overflow-x-auto">
          <Table>
            {/* Table Header */}
            <TableHeader className="border-y border-gray-100 dark:border-gray-800">
              <TableRow>
                <TableCell
                  isHeader
                  className="py-3 text-left font-medium text-gray-500 text-theme-xs dark:text-gray-400"
                >
                  Asset No.
                </TableCell>

                {/* Corrected Asset Type Header - Indented to align with icon + text */}
                <TableCell
                  isHeader
                  className="py-3 px-3 text-left font-medium text-gray-500 text-theme-xs dark:text-gray-400"
                >
                  Asset Type
                </TableCell>

                {/* <TableCell
      isHeader
      className="py-3 text-left font-medium text-gray-500 text-theme-xs dark:text-gray-400"
    >
      Category
    </TableCell> */}
                <TableCell
                  isHeader
                  className="py-3 text-left font-medium text-gray-500 text-theme-xs dark:text-gray-400"
                >
                  Assigned Site
                </TableCell>
                <TableCell
                  isHeader
                  className="py-3 text-left font-medium text-gray-500 text-theme-xs dark:text-gray-400"
                >
                  Operator
                </TableCell>
                <TableCell
                  isHeader
                  className="py-3 text-left font-medium text-gray-500 text-theme-xs dark:text-gray-400"
                >
                  LastReporting Time
                </TableCell>
                <TableCell
                  isHeader
                  className="py-3 text-left font-medium text-gray-500 text-theme-xs dark:text-gray-400"
                >
                  Speed
                </TableCell>
                <TableCell
                  isHeader
                  className="py-3 text-left font-medium text-gray-500 text-theme-xs dark:text-gray-400"
                >
                  Status
                </TableCell>
                <TableCell
                  isHeader
                  className="py-3 text-left font-medium text-gray-500 text-theme-xs dark:text-gray-400"
                >
                  Status Duration
                </TableCell>
                <TableCell
                  isHeader
                  className="py-3 text-left font-medium text-gray-500 text-theme-xs dark:text-gray-400"
                >
                  Engine Hours
                </TableCell>
                <TableCell
                  isHeader
                  className="py-3 text-left font-medium text-gray-500 text-theme-xs dark:text-gray-400"
                >
                  Idle Hours
                </TableCell>
                <TableCell
                  isHeader
                  className="py-3 text-left font-medium text-gray-500 text-theme-xs dark:text-gray-400"
                >
                  Fuel %
                </TableCell>
                {hasPermission("ASSET_VIEW") && (
                  <TableCell
                    isHeader
                    className="py-3 text-left font-medium text-gray-500 text-theme-xs dark:text-gray-400"
                  >
                    Actions
                  </TableCell>
                )}
              </TableRow>
            </TableHeader>

            {/* Table Body */}
            <TableBody className="divide-y divide-gray-100 dark:divide-gray-800">
              {filteredData?.map((asset, index) => (
                <TableRow key={asset.AssetCode || index}>
                  <TableCell className="py-3 text-left text-gray-500 text-theme-sm dark:text-gray-400">
                    {asset.AssetCode}
                  </TableCell>

                  {/* Asset Type Body Cell with Matching Padding */}
                  <TableCell className="py-3 px-3 text-left text-gray-500 text-theme-sm dark:text-gray-400">
                    <div className="flex items-center">
                      (
                      <span className="flex h-6 w-6 items-center justify-center text-lg leading-none">
                        {getAssetTypeIcon(asset.AssetTypeName)}
                      </span>
                      ): (
                      <span className="flex h-6 w-6 items-center justify-center text-lg leading-none">
                        🚜
                      </span>
                      )<span>{asset.AssetTypeName}</span>
                    </div>
                  </TableCell>

                  <TableCell className="py-3 text-left text-theme-sm">
                    <button
                      onClick={() => handleNavigateToLiveMap(asset)}
                      className="cursor-pointer text-left font-medium text-brand-600 underline underline-offset-2 transition-colors hover:text-brand-500 dark:text-gray-300 dark:hover:text-brand-400"
                    >
                      {asset.SiteName}
                    </button>
                  </TableCell>
                  <TableCell className="py-3 text-left text-gray-500 text-theme-sm dark:text-gray-400">
                    {asset.OperatorName ?? "-"}
                  </TableCell>
                  <TableCell className="py-3 text-left text-gray-500 text-theme-sm dark:text-gray-400">
                    {asset.LastReportingTime ?? "-"}
                  </TableCell>
                  <TableCell className="py-3 text-left text-gray-500 text-theme-sm dark:text-gray-400">
                    {asset.SpeedKph ?? "-"}
                  </TableCell>
                  <TableCell className="py-3 text-left text-gray-500 text-theme-sm dark:text-gray-400">
                    <Badge
                      size="sm"
                      color={
                        asset.Status === "RUNNING"
                          ? "success"
                          : asset.Status === "IDLE"
                            ? "warning"
                            : "error"
                      }
                    >
                      {asset.Status}
                    </Badge>
                  </TableCell>
                  <TableCell className="py-3 text-left text-gray-500 text-theme-sm dark:text-gray-400">
                    {"-"}
                  </TableCell>
                  <TableCell className="py-3 text-left text-gray-500 text-theme-sm dark:text-gray-400">
                    {asset.EngineHours}
                  </TableCell>
                  <TableCell className="py-3 text-left text-gray-500 text-theme-sm dark:text-gray-400">
                    {asset.IdleHours}
                  </TableCell>
                  <TableCell className="py-3 text-left text-gray-500 text-theme-sm dark:text-gray-400">
                    {asset.FuelPercentage}%
                  </TableCell>
                  {hasPermission("ASSET_VIEW") && (
                    <TableCell className="py-3 text-left text-gray-500 text-theme-sm dark:text-gray-400">
                      <div className="flex items-center gap-3">
                        <button
                          onClick={() => {
                            setSelectedAsset(asset);
                            setIsDrawerOpen(true);
                            setMode("view");
                          }}
                        >
                          <Eye />
                        </button>
                        <button
                          onClick={() => {
                            setSelectedAsset(asset);
                            setIsModalOpen(true);
                            setMode("edit");
                          }}
                        >
                          <SquarePen />
                        </button>
                        <button onClick={() => handleDelete(asset)}>
                          <Trash2 />
                        </button>
                        <button
                          type="button"
                          title="Notifications"
                          onClick={() => handleNotification(asset)}
                        >
                          <Bell />
                        </button>
                      </div>
                    </TableCell>
                  )}
                </TableRow>
              ))}
            </TableBody>
          </Table>

          {isDrawerOpen && (
            <Modal isOpen={isDrawerOpen} onClose={() => setIsDrawerOpen(false)}>
              {selectedAsset && <AssetDetails asset={selectedAsset} />}
            </Modal>
          )}
          <AssetModal
            isOpen={isModalOpen}
            onClose={() => setIsModalOpen(false)}
            mode={mode}
            assets={filteredData}
            selectedAsset={selectedAsset}
          />
        </div>
      </div>
    </>
  );
}

export default AssetTable;
