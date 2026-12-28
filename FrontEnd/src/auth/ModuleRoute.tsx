import { Navigate } from "react-router";
import { useAuth } from "../hooks/useAuth"
import { type ReactNode } from "react";



interface ModuleRouteProps {
  moduleCode: string;
  children: ReactNode;
}

export default function ModuleRoute({
    moduleCode,
    children,
}: ModuleRouteProps) {
  const { hasModule } = useAuth();


    if (!hasModule(moduleCode)) {
        return <Navigate to="/forbidden" replace />;
    }

    return children;
}