
import { useState } from "react";
import {
  UserRound,
  User,
  Settings,
  CircleHelp,
  LogOut,
  ChevronDown,
} from "lucide-react";
import { DropdownItem } from "../ui/dropdown/DropdownItem";
import { Dropdown } from "../ui/dropdown/Dropdown";
import { Link } from "react-router";
import { useAuth } from "../../hooks/useAuth";

export default function UserDropdown() {
  const [isOpen, setIsOpen] = useState(false);
  const { user } = useAuth();

  function toggleDropdown() {
    setIsOpen(!isOpen);
  }

  function closeDropdown() {
    setIsOpen(false);
  }

  return (
    <div className="relative">
      <button
        onClick={toggleDropdown}
        className="flex items-center text-gray-700 dropdown-toggle dark:text-gray-400"
      >
        {/* User Icon Instead of Image */}
        <span className="mr-3 flex h-11 w-11 items-center justify-center overflow-hidden rounded-full border border-gray-200 bg-gray-100 dark:border-gray-700 dark:bg-gray-800">
          <UserRound
            size={25}
            strokeWidth={1.8}
            className="text-gray-600 dark:text-gray-300"
          />
        </span>

        <span className="mr-1 block font-medium text-theme-sm">
          {user?.fullName ?? "User"}
        </span>

        <ChevronDown
          size={18}
          className={`stroke-gray-500 transition-transform duration-200 dark:stroke-gray-400 ${
            isOpen ? "rotate-180" : ""
          }`}
        />
      </button>

      <Dropdown
        isOpen={isOpen}
        onClose={closeDropdown}
        className="absolute right-0 mt-[17px] flex w-[260px] flex-col rounded-2xl border border-gray-200 bg-white p-3 shadow-theme-lg dark:border-gray-800 dark:bg-gray-dark"
      >
        {/* User Details */}
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-full border border-gray-200 bg-gray-100 dark:border-gray-700 dark:bg-gray-800">
            <UserRound
              size={24}
              className="text-gray-600 dark:text-gray-300"
            />
          </div>

          <div className="min-w-0">
            <span className="block truncate font-medium text-gray-700 text-theme-sm dark:text-gray-400">
              {user?.fullName ?? "User"}
            </span>

            <span className="mt-0.5 block truncate text-theme-xs text-gray-500 dark:text-gray-400">
              {user?.emailId ?? ""}
            </span>
          </div>
        </div>

        {/* Dropdown Menu */}
        <ul className="flex flex-col gap-1 border-b border-gray-200 pb-3 pt-4 dark:border-gray-800">
          <li>
            <DropdownItem
              onItemClick={closeDropdown}
              tag="a"
              to="/profile"
              className="flex items-center gap-3 rounded-lg px-3 py-2 font-medium text-gray-700 text-theme-sm hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-white/5 dark:hover:text-gray-300"
            >
              <User size={20} className="text-gray-500" />
              Edit Profile
            </DropdownItem>
          </li>

          <li>
            <DropdownItem
              onItemClick={closeDropdown}
              tag="a"
              to="/profile"
              className="flex items-center gap-3 rounded-lg px-3 py-2 font-medium text-gray-700 text-theme-sm hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-white/5 dark:hover:text-gray-300"
            >
              <Settings size={20} className="text-gray-500" />
              Account Settings
            </DropdownItem>
          </li>

          <li>
            <DropdownItem
              onItemClick={closeDropdown}
              tag="a"
              to="/profile"
              className="flex items-center gap-3 rounded-lg px-3 py-2 font-medium text-gray-700 text-theme-sm hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-white/5 dark:hover:text-gray-300"
            >
              <CircleHelp size={20} className="text-gray-500" />
              Support
            </DropdownItem>
          </li>
        </ul>

        {/* Sign Out */}
        <Link
          to="/signin"
          onClick={closeDropdown}
          className="mt-3 flex items-center gap-3 rounded-lg px-3 py-2 font-medium text-gray-700 text-theme-sm hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-white/5 dark:hover:text-gray-300"
        >
          <LogOut size={20} className="text-gray-500" />
          Sign Out
        </Link>
      </Dropdown>
    </div>
  );
}
