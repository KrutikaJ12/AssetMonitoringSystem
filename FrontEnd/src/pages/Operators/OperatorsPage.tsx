
import { Eye, Search, SquarePen, Trash2 } from "lucide-react";
import { useState } from "react";

import Button from "../../components/ui/button/Button";
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
} from "../../components/ui/table";
import Badge from "../../components/ui/badge/Badge";

import DeleteConfirmationModal from "../../components/common/DeleteConfirmationModal";
import OperatorModal from "./OperatorModal";

import { useOperators } from "../../hooks/useOperators";
import { useAuth } from "../../hooks/useAuth";
import type { Operator } from "../../types/operator";

const OperatorsPage = () => {
  const { data } = useOperators();
  const operators: Operator[] = data?.data ?? [];

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);

  const [mode, setMode] = useState<"add" | "edit" | "view">("add");
  const [search, setSearch] = useState("");
  const [selectedSiteFilter, setSelectedSiteFilter] = useState("");
  const [status, setStatus] = useState("");
  const [selectedOperator, setSelectedOperator] =
    useState<Operator | null>(null);

  const { hasPermission } = useAuth();

  // Get unique sites from the actual operator data.
  const sites = Array.from(
    new Map(
      operators.map((operator) => [
        operator.SiteID,
        {
          id: String(operator.SiteID),
          name: operator.SiteName,
        },
      ]),
    ).values(),
  );

  const filteredData = operators.filter((operator) => {
    const matchesSite = selectedSiteFilter
      ? String(operator.SiteID) === selectedSiteFilter
      : true;

    const searchText = search.toLowerCase();

    const matchesSearch =
      operator.OperatorName.toLowerCase().includes(searchText) ||
      (operator.MobileNo ?? "").toLowerCase().includes(searchText) ||
      (operator.LicenseNo ?? "").toLowerCase().includes(searchText);

    const matchesStatus =
      status === ""
        ? true
        : status === "Active"
          ? operator.IsActive
          : !operator.IsActive;

    return matchesSite && matchesSearch && matchesStatus;
  });

  const hasFilters = Boolean(search || selectedSiteFilter || status);

  const clearFilters = () => {
    setSearch("");
    setSelectedSiteFilter("");
    setStatus("");
  };

  const handleDelete = (operator: Operator) => {
    setSelectedOperator(operator);
    setIsDeleteModalOpen(true);
  };

  const onDelete = () => {
    // Existing placeholder behavior. Actual deletion requires a delete API.
    console.log("Delete requested for:", selectedOperator?.OperatorID);
    setIsDeleteModalOpen(false);
  };

  return (
    <>
      <div className="mb-4 flex h-10 justify-between">
        <div>Operators</div>

        <Button
          onClick={() => {
            setSelectedOperator(null);
            setMode("add");
            setIsModalOpen(true);
          }}
        >
          + Add Operator
        </Button>
      </div>

      <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white px-4 pb-3 pt-4 dark:border-gray-800 dark:bg-white/[0.03] sm:px-6">
        {/* Search and filters */}
        <div className="mb-5 flex flex-col flex-wrap gap-3 sm:flex-row sm:items-center">
          <div className="relative min-w-[200px] flex-1">
            <Search
              className="absolute left-3 top-2.5 text-gray-400"
              size={18}
            />

            <input
              type="text"
              placeholder="Search operator..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-lg border border-gray-300 bg-gray-50 py-2 pl-10 pr-4 text-sm focus:border-brand-500 focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-white"
            />
          </div>

          <select
            value={selectedSiteFilter}
            onChange={(e) => setSelectedSiteFilter(e.target.value)}
            className="min-w-[150px] rounded-lg border border-gray-300 bg-gray-50 px-3 py-2 text-sm text-gray-700 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
          >
            <option value="">All sites</option>
            {sites.map((site) => (
              <option key={site.id} value={site.id}>
                {site.name}
              </option>
            ))}
          </select>

          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="min-w-[130px] rounded-lg border border-gray-300 bg-gray-50 px-3 py-2 text-sm text-gray-700 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
          >
            <option value="">All statuses</option>
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
          </select>

          {hasFilters && (
            <button
              onClick={clearFilters}
              className="whitespace-nowrap text-sm font-medium text-brand-600 hover:text-brand-700 dark:text-brand-400"
            >
              Clear filters
            </button>
          )}
        </div>

        {/* Operators table */}
        <div className="max-w-full overflow-x-auto">
          <Table>
            <TableHeader className="border-y border-gray-100 dark:border-gray-800">
              <TableRow>
                <TableCell isHeader className="py-3 text-start text-theme-xs font-medium text-gray-500 dark:text-gray-400">
                  Operator
                </TableCell>

                <TableCell isHeader className="py-3 text-start text-theme-xs font-medium text-gray-500 dark:text-gray-400">
                  Mobile
                </TableCell>

                <TableCell isHeader className="py-3 text-start text-theme-xs font-medium text-gray-500 dark:text-gray-400">
                  License No
                </TableCell>

                <TableCell isHeader className="py-3 text-start text-theme-xs font-medium text-gray-500 dark:text-gray-400">
                  Asset Code
                </TableCell>

                <TableCell isHeader className="py-3 text-start text-theme-xs font-medium text-gray-500 dark:text-gray-400">
                  Asset Type
                </TableCell>

                <TableCell isHeader className="py-3 text-start text-theme-xs font-medium text-gray-500 dark:text-gray-400">
                  Status
                </TableCell>

                <TableCell isHeader className="py-3 text-start text-theme-xs font-medium text-gray-500 dark:text-gray-400">
                  Assigned Site
                </TableCell>

                {hasPermission("ASSET_VIEW") && (
                  <TableCell isHeader className="py-3 text-start text-theme-xs font-medium text-gray-500 dark:text-gray-400">
                    Actions
                  </TableCell>
                )}
              </TableRow>
            </TableHeader>

            <TableBody className="divide-y divide-gray-100 dark:divide-gray-800">
              {filteredData.map((operator) => (
                <TableRow key={operator.OperatorID}>
                  <TableCell className="py-3">
                    <p className="font-medium text-gray-800 text-theme-sm dark:text-white/90">
                      {operator.OperatorName}
                    </p>
                  </TableCell>

                  <TableCell className="py-3 text-theme-sm text-gray-500 dark:text-gray-400">
                    {operator.MobileNo ?? "-"}
                  </TableCell>

                  <TableCell className="py-3 text-theme-sm text-gray-500 dark:text-gray-400">
                    {operator.LicenseNo ?? "-"}
                  </TableCell>

                  <TableCell className="py-3 text-theme-sm text-gray-500 dark:text-gray-400">
                    {operator.AssetCode ?? "-"}
                  </TableCell>

                  <TableCell className="py-3 text-theme-sm text-gray-500 dark:text-gray-400">
                    {operator.AssetTypeName ?? "-"}
                  </TableCell>

                  <TableCell className="py-3 text-theme-sm text-gray-500 dark:text-gray-400">
                    <Badge
                      size="sm"
                      color={operator.IsActive ? "success" : "error"}
                    >
                      {operator.IsActive ? "Active" : "Inactive"}
                    </Badge>
                  </TableCell>

                  <TableCell className="py-3 text-theme-sm text-gray-500 dark:text-gray-400">
                    {operator.SiteName}
                  </TableCell>

                  {hasPermission("ASSET_VIEW") && (
                    <TableCell className="flex gap-3 py-3 text-theme-sm text-gray-500 dark:text-gray-400">
                      <button
                        onClick={() => {
                          setSelectedOperator(operator);
                          setMode("view");
                          setIsModalOpen(true);
                        }}
                        title="View operator"
                      >
                        <Eye />
                      </button>

                      <button
                        onClick={() => {
                          setSelectedOperator(operator);
                          setMode("edit");
                          setIsModalOpen(true);
                        }}
                        title="Edit operator"
                      >
                        <SquarePen />
                      </button>

                      <button
                        onClick={() => handleDelete(operator)}
                        title="Delete operator"
                      >
                        <Trash2 />
                      </button>
                    </TableCell>
                  )}
                </TableRow>
              ))}

              {filteredData.length === 0 && (
                <TableRow>
                  <TableCell className="py-6 text-center text-gray-500">
                    No operators found.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>

          <OperatorModal
            isOpen={isModalOpen}
            onClose={() => setIsModalOpen(false)}
            mode={mode}
            operators={operators}
            selectedOperator={selectedOperator}
          />

          <DeleteConfirmationModal
            isOpen={isDeleteModalOpen}
            onClose={() => setIsDeleteModalOpen(false)}
            title="Delete Operator"
            message="Are you sure you want to delete this operator?"
            itemName={selectedOperator?.OperatorName ?? ""}
            onDelete={onDelete}
          />
        </div>
      </div>
    </>
  );
};

export default OperatorsPage;
