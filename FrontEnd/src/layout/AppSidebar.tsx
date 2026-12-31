import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router";
import { menuConfig, type NavItem } from "../config/menuConfig";
import { useAuth } from "../hooks/useAuth";
// Assume these icons are imported from an icon library
import {
  BoxCubeIcon,
  ChevronDownIcon,
  PieChartIcon,
  PlugInIcon,
} from "../icons";
import { useSidebar } from "../context/SidebarContext";
import algoLogo from "../assets/images/logo/algo-logo.png";
import { UserRound } from "lucide-react";
// import SidebarWidget from "./SidebarWidget";

// type NavItem = {
//   name: string;
//   icon: React.ReactNode;
//   path?: string;
//   subItems?: { name: string; path: string; pro?: boolean; new?: boolean }[];
// };

// const navItems: NavItem[] = [
//   // {
//   //   icon: <GridIcon />,
//   //   name: "Dashboard",
//   //   subItems: [{ name: "Ecommerce", path: "/", pro: false }],
//   // },
//   {
//     icon: <GridIcon />,
//     name: "Dashboard",
//     path: "/profile",
//   },
//   {
//     icon: <CalenderIcon />,
//     name: "Customers",
//     path: "/customers",
//   },
//   {
//     icon: <UserCircleIcon />,
//     name: "Sites",
//     path: "/sites",
//   },

//   // {
//   //   name: "Assets",
//   //   icon: <ListIcon />,
//   //   subItems: [{ name: "Form Elements", path: "/form-elements", pro: false }],
//   // },
//   {
//     icon: <UserCircleIcon />,
//     name: "Assets",
//     path: "/assets",
//   },
//   {
//     icon: <UserCircleIcon />,
//     name: "Operators",
//     path: "/operators",
//   },
//   {
//     icon: <UserCircleIcon />,
//     name: "Users",
//     path: "/users",
//   },
//   {
//     icon: <UserCircleIcon />,
//     name: "Alerts",
//     path: "/alerts",
//   },
//   {
//     icon: <UserCircleIcon />,
//     name: "Reports",
//     path: "/reports",
//   },
//   {
//     icon: <UserCircleIcon />,
//     name: "Settings",
//     path: "/settings",
//   },
//   {
//     icon: <UserCircleIcon />,
//     name: "Admin",
//     path: "/admin",
//   },
//   {
//     icon: <UserCircleIcon />,
//     name: "SiteManager",
//     path: "/siteManager",
//   },
//    {
//     icon: <UserCircleIcon />,
//     name: "Operator",
//     path: "/operator",
//   },
//   // {
//   //   name: "Tables",
//   //   icon: <TableIcon />,
//   //   subItems: [{ name: "Basic Tables", path: "/basic-tables", pro: false }],
//   // },
//   // {
//   //   name: "Pages",
//   //   icon: <PageIcon />,
//   //   subItems: [
//   //     { name: "Blank Page", path: "/blank", pro: false },
//   //     { name: "404 Error", path: "/error-404", pro: false },
//   //   ],
//   // },
// ];

const othersItems: NavItem[] = [
  {
    icon: <PieChartIcon />,
    name: "Charts",
    subItems: [
      { name: "Line Chart", path: "/line-chart", pro: false },
      { name: "Bar Chart", path: "/bar-chart", pro: false },
    ],
  },
  {
    icon: <BoxCubeIcon />,
    name: "UI Elements",
    subItems: [
      { name: "Alerts", path: "/alerts", pro: false },
      { name: "Avatar", path: "/avatars", pro: false },
      { name: "Badge", path: "/badge", pro: false },
      { name: "Buttons", path: "/buttons", pro: false },
      { name: "Images", path: "/images", pro: false },
      { name: "Videos", path: "/videos", pro: false },
    ],
  },
  {
    icon: <PlugInIcon />,
    name: "Authentication",
    subItems: [
      { name: "Sign In", path: "/signin", pro: false },
      { name: "Sign Up", path: "/signup", pro: false },
    ],
  },
];

const AppSidebar: React.FC = () => {
  const { hasModule, user } = useAuth();
  const { isExpanded, isMobileOpen, isHovered, setIsHovered } = useSidebar();
  const location = useLocation();
  type MenuRole = "admin" | "siteManager" | "operator";

  let role: MenuRole = "admin";

  if (location.pathname.startsWith("/siteManager")) {
    role = "siteManager";
  } else if (location.pathname.startsWith("/operator")) {
    role = "operator";
  }

  // 👇 YAHAN SE START: CustomerID === 1 par BMS reports hide karein

 const rawCustomerId =
    (
      user as {
        customerId?: number | string;
        CustomerID?: number | string;
        customer_id?: number | string;
      } | null
    )?.customerId ??
    (
      user as {
        customerId?: number | string;
        CustomerID?: number | string;
        customer_id?: number | string;
      } | null
    )?.CustomerID ??
    (
      user as {
        customerId?: number | string;
        CustomerID?: number | string;
        customer_id?: number | string;
      } | null
    )?.customer_id ??
    localStorage.getItem("customerId") ??
    localStorage.getItem("CustomerID");

  const currentCustomerId =
    rawCustomerId !== null && rawCustomerId !== undefined && rawCustomerId !== ""
      ? Number(rawCustomerId)
      : null;

  const isBmsReport = (entry: { name?: string; path?: string }) => {
    const name = (entry.name || "").toLowerCase();
    const path = (entry.path || "").toLowerCase();

    return (
      name.includes("bms") ||
      path.includes("bmssummaryreport") ||
      path.includes("bmscellreport")
    );
  };

  const navItems = menuConfig[role]
    .filter((item) => {
      if (!item.moduleCode) return true;
      return hasModule(item.moduleCode);
    })
    .map((item) => {
      if (!item.subItems) return item;

      const isReportsMenu = item.name.toLowerCase() === "reports";

      return {
        ...item,
        subItems: item.subItems.filter((sub) => {
          if (!isReportsMenu) return true;

          // Customer 1: BMS reports hide
          if (currentCustomerId === 1) {
            return !sub.hideForCustomerOne && !isBmsReport(sub);
          }

          // Customer 2: Only BMS reports
          if (currentCustomerId === 2) {
            return isBmsReport(sub);
          }

          // Other customers: All reports
          return true;
        }),
      };
    });

  // 👆 YAHAN TAK
  console.log("navItems", navItems);
  const [openSubmenu, setOpenSubmenu] = useState<{
    type: "main" | "others";
    index: number;
  } | null>(null);
  const [subMenuHeight, setSubMenuHeight] = useState<Record<string, number>>(
    {},
  );
  const subMenuRefs = useRef<Record<string, HTMLDivElement | null>>({});

  // const isActive = (path: string) => location.pathname === path;
  const isActive = useCallback(
    (path: string) => location.pathname === path,
    [location.pathname],
  );

  useEffect(() => {
    let submenuMatched = false;
    ["main", "others"].forEach((menuType) => {
      const items = menuType === "main" ? navItems : othersItems;
      items.forEach((nav, index) => {
        if (nav.subItems) {
          nav.subItems.forEach((subItem) => {
            if (isActive(subItem.path)) {
              setOpenSubmenu({
                type: menuType as "main" | "others",
                index,
              });
              submenuMatched = true;
            }
          });
        }
      });
    });

    if (!submenuMatched) {
      setOpenSubmenu(null);
    }
  }, [location, isActive]);

  useEffect(() => {
    if (openSubmenu !== null) {
      const key = `${openSubmenu.type}-${openSubmenu.index}`;
      if (subMenuRefs.current[key]) {
        setSubMenuHeight((prevHeights) => ({
          ...prevHeights,
          [key]: subMenuRefs.current[key]?.scrollHeight || 0,
        }));
      }
    }
  }, [openSubmenu]);

  const handleSubmenuToggle = (index: number, menuType: "main" | "others") => {
    setOpenSubmenu((prevOpenSubmenu) => {
      if (
        prevOpenSubmenu &&
        prevOpenSubmenu.type === menuType &&
        prevOpenSubmenu.index === index
      ) {
        return null;
      }
      return { type: menuType, index };
    });
  };

  const renderMenuItems = (items: NavItem[], menuType: "main" | "others") => (
    <ul className="flex flex-col gap-4">
      {items.map((nav, index) => (
        <li key={nav.name}>
          {nav.subItems ? (
            <button
              onClick={() => handleSubmenuToggle(index, menuType)}
              className={`menu-item group ${
                openSubmenu?.type === menuType && openSubmenu?.index === index
                  ? "menu-item-active"
                  : "menu-item-inactive"
              } cursor-pointer ${
                !isExpanded && !isHovered
                  ? "lg:justify-center"
                  : "lg:justify-start"
              }`}
            >
              <span
                className={`menu-item-icon-size  ${
                  openSubmenu?.type === menuType && openSubmenu?.index === index
                    ? "menu-item-icon-active"
                    : "menu-item-icon-inactive"
                }`}
              >
                {nav.icon}
              </span>
              {(isExpanded || isHovered || isMobileOpen) && (
                <span className="menu-item-text">{nav.name}</span>
              )}
              {(isExpanded || isHovered || isMobileOpen) && (
                <ChevronDownIcon
                  className={`ml-auto w-5 h-5 transition-transform duration-200 ${
                    openSubmenu?.type === menuType &&
                    openSubmenu?.index === index
                      ? "rotate-180 text-brand-500"
                      : ""
                  }`}
                />
              )}
            </button>
          ) : (
            nav.path && (
              <Link
                to={nav.path}
                className={`menu-item group ${
                  isActive(nav.path) ? "menu-item-active" : "menu-item-inactive"
                }`}
              >
                <span
                  className={`menu-item-icon-size ${
                    isActive(nav.path)
                      ? "menu-item-icon-active"
                      : "menu-item-icon-inactive"
                  }`}
                >
                  {nav.icon}
                </span>
                {(isExpanded || isHovered || isMobileOpen) && (
                  <span className="menu-item-text">{nav.name}</span>
                )}
              </Link>
            )
          )}
          {nav.subItems && (isExpanded || isHovered || isMobileOpen) && (
            <div
              ref={(el) => {
                subMenuRefs.current[`${menuType}-${index}`] = el;
              }}
              className="overflow-hidden transition-all duration-300"
              style={{
                height:
                  openSubmenu?.type === menuType && openSubmenu?.index === index
                    ? `${subMenuHeight[`${menuType}-${index}`]}px`
                    : "0px",
              }}
            >
              <ul className="mt-2 space-y-1 ml-9">
                {nav.subItems.map((subItem) => (
                  <li key={subItem.name}>
                    <Link
                      to={subItem.path}
                      className={`menu-dropdown-item ${
                        isActive(subItem.path)
                          ? "menu-dropdown-item-active"
                          : "menu-dropdown-item-inactive"
                      }`}
                    >
                      {subItem.name}
                      <span className="flex items-center gap-1 ml-auto">
                        {subItem.new && (
                          <span
                            className={`ml-auto ${
                              isActive(subItem.path)
                                ? "menu-dropdown-badge-active"
                                : "menu-dropdown-badge-inactive"
                            } menu-dropdown-badge`}
                          >
                            new
                          </span>
                        )}
                        {subItem.pro && (
                          <span
                            className={`ml-auto ${
                              isActive(subItem.path)
                                ? "menu-dropdown-badge-active"
                                : "menu-dropdown-badge-inactive"
                            } menu-dropdown-badge`}
                          >
                            pro
                          </span>
                        )}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </li>
      ))}
    </ul>
  );

  return (
    <aside
      className={`fixed mt-16 flex flex-col lg:mt-0 top-0 px-5 left-0 bg-white dark:bg-gray-900 dark:border-gray-800 text-gray-900 h-screen transition-all duration-300 ease-in-out z-50 border-r border-gray-200 
        ${
          isExpanded || isMobileOpen
            ? "w-[290px] h-[250px]"
            : isHovered
              ? "w-[290px]"
              : "w-[90px]"
        }
        ${isMobileOpen ? "translate-x-0" : "-translate-x-full"}
        lg:translate-x-0`}
      onMouseEnter={() => !isExpanded && setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div
        className={`py-8 flex ${
          !isExpanded && !isHovered ? "lg:justify-center" : "justify-start"
        }`}
      >
<Link
  to="/"
  className="flex w-full items-center justify-center shrink-0"
>
  {isExpanded || isHovered || isMobileOpen ? (
    <img
      src={algoLogo}
      alt="Algo Logo"
      className="h-10 w-auto max-w-[180px] object-contain"
    />
  ) : (
    <img
      src={algoLogo}
      alt="Algo Logo"
      className="h-9 w-9 object-contain"
    />
  )}
</Link>
      </div>
      <div className="flex flex-col overflow-y-auto duration-300 ease-linear no-scrollbar relative">
        <nav className="mb-32">
          <div className="flex flex-col">
            <div>
              {/* <h2
                className={`mb-4 text-xs uppercase flex leading-[20px] text-gray-400 ${
                  !isExpanded && !isHovered
                    ? "lg:justify-center"
                    : "justify-start"
                }`}
              >
                {isExpanded || isHovered || isMobileOpen ? (
                  "Menu"
                ) : (
                  <HorizontaLDots className="size-6" />
                )}
              </h2> */}
              {renderMenuItems(navItems, "main")}
            </div>
            {/* <div className="border">
              <h2
                className={`mb-4 text-xs uppercase flex leading-[20px] text-gray-400 ${
                  !isExpanded && !isHovered
                    ? "lg:justify-center"
                    : "justify-start"
                }`}
              >
                {isExpanded || isHovered || isMobileOpen ? (
                  "Others"
                ) : (
                  <HorizontaLDots />
                )}
              </h2>
              {renderMenuItems(othersItems, "others")}
            </div> */}
          </div>
        </nav>
        {/* {isExpanded || isHovered || isMobileOpen ? <SidebarWidget /> : null} */}
        <div className="border-t flex items-center p-2 bottom-0 fixed w-[80%]">
  <div className="border rounded-full h-11 w-11 mr-3 flex items-center justify-center bg-gray-100 dark:bg-gray-800">
    <UserRound
      size={24}
      className="text-gray-600 dark:text-gray-300"
    />
  </div>

  <div>
    <div className="font-medium text-gray-800 dark:text-white">
      Admin User
    </div>
    <div className="text-sm text-gray-500 dark:text-gray-400">
      Super Admin
    </div>
  </div>
</div>
      </div>
    </aside>
  );
};

export default AppSidebar;
