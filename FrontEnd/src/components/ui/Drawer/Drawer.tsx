// interface DrawerProps {
//   isOpen: boolean;
//   title?: string;
//   children: React.ReactNode;
//   onClose: () => void;

//   width?: "sm" | "md" | "lg" | "xl";
//   position?: "left" | "right";
//   showCloseButton?: boolean;
// }
// const Drawer: React.FC<DrawerProps> = ({
//   children,
//   isOpen,
//   title,
//   onClose,
// }) => {
//   return (
//     <div className="fixed inset-0 bg-black/40" onClick={onClose}>
//       {/* Drawer */}
//       <div className="fixed top-19 right-0 h-screen w-[400px] bg-white shadow-xl z-50 ">
//         <div className="flex justify-between items-center p-4 border-b">
//           <h2>{title}</h2>

//           <button onClick={onClose}>✕</button>
//         </div>

//         <div className="p-4 bg-gray-50 h-[80vh] overflow-y-auto">{children}</div>
//       </div>
//     </div>
//   );
// };

// export default Drawer;


import React from "react";

interface DrawerProps {
  isOpen: boolean;
  title?: string;
  children: React.ReactNode;
  onClose: () => void;
  width?: "sm" | "md" | "lg" | "xl";
  position?: "left" | "right";
  showCloseButton?: boolean;
}

const Drawer: React.FC<DrawerProps> = ({
  children,
  isOpen,
  title,
  onClose,
  width = "md",
  position = "right",
  showCloseButton = true,
}) => {
  if (!isOpen) return null;

  const widthClasses = {
    sm: "w-[300px] max-w-[85vw]",
    md: "w-[400px] max-w-[90vw]",
    lg: "w-[600px] max-w-[95vw]",
    xl: "w-[800px] max-w-[95vw]",
  };

  const positionClasses = {
    left: "left-0",
    right: "right-0",
  };

  return (
    <div
      className="fixed inset-0 z-[9999] bg-black/40"
      onClick={onClose}
    >
      {/* Drawer */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title || "Drawer"}
        onClick={(e) => e.stopPropagation()}
        className={`
          fixed top-0 ${positionClasses[position]}
          flex h-screen flex-col bg-white shadow-xl
          dark:bg-gray-900
          ${widthClasses[width]}
        `}
      >
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between border-b border-gray-200 p-4 dark:border-gray-700">
          <h2 className="text-lg font-semibold text-gray-800 dark:text-white">
            {title}
          </h2>

          {showCloseButton && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close drawer"
              className="rounded-md p-2 text-gray-500 hover:bg-gray-100 hover:text-gray-800 dark:hover:bg-gray-800 dark:hover:text-white"
            >
              ✕
            </button>
          )}
        </div>

        {/* Body */}
        <div className="min-h-0 flex-1 overflow-y-auto bg-gray-50 p-4 dark:bg-gray-800">
          {children}
        </div>
      </div>
    </div>
  );
};

export default Drawer;
