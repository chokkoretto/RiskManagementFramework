import { ReactNode, useEffect } from "react";
import { Link, useLocation } from "wouter";
import {
  useGetCurrentUser,
  useLogout,
  getGetCurrentUserQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import {
  LayoutDashboard,
  ClipboardList,
  FolderKanban,
  Plus,
  ShieldCheck,
  LogOut,
  Loader2,
} from "lucide-react";
import { BrandMark } from "./brand-mark";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";

interface SidebarLayoutProps {
  children: ReactNode;
}

export default function SidebarLayout({ children }: SidebarLayoutProps) {
  const [location, setLocation] = useLocation();
  const queryClient = useQueryClient();

  const {
    data: user,
    isLoading,
    isError,
  } = useGetCurrentUser({
    query: {
      retry: false,
      queryKey: getGetCurrentUserQueryKey(),
    },
  });

  const logoutMutation = useLogout({
    mutation: {
      onSuccess: () => {
        queryClient.setQueryData(getGetCurrentUserQueryKey(), null);
        setLocation("/login");
      },
    },
  });

  useEffect(() => {
    if (isError) {
      setLocation("/login");
    }
  }, [isError, setLocation]);

  if (isLoading) {
    return (
      <div className="min-h-[100dvh] flex flex-col items-center justify-center bg-background text-foreground">
        <Loader2 className="h-8 w-8 animate-spin text-primary mb-4" />
        <p className="text-muted-foreground text-sm font-medium tracking-wide">
          Loading NIST AI RMF Advisor...
        </p>
      </div>
    );
  }

  if (!user) {
    return null; // Will redirect via useEffect
  }

  const navItems = [
    { href: "/", label: "Dashboard", icon: LayoutDashboard },
    {
      href: "/projects",
      label: "Projects",
      icon: FolderKanban,
      startsWith: true,
    },
    {
      href: "/assessments",
      label: "Assessments",
      icon: ClipboardList,
      startsWith: true,
    },
    { href: "/assessments/new", label: "New Assessment", icon: Plus },
  ];

  if (user.role === "admin") {
    navItems.push({ href: "/admin/users", label: "Users", icon: ShieldCheck });
  }

  const isNavItemActive = (item: (typeof navItems)[0]) => {
    if (item.href === "/") {
      return location === "/";
    }
    if (
      item.startsWith &&
      location.startsWith(item.href) &&
      location !== "/assessments/new"
    ) {
      return true;
    }
    if (!item.startsWith && location === item.href) {
      return true;
    }
    return false;
  };

  return (
    <div className="min-h-[100dvh] flex bg-muted/30 text-foreground">
      {/* Sidebar */}
      <aside className="w-[240px] flex flex-col bg-card border-r fixed inset-y-0 left-0 z-10">
        <div className="p-6 pb-4">
          <Link
            href="/"
            className="flex items-center gap-3 transition-opacity hover:opacity-80"
          >
            <BrandMark size={32} />
            <div className="flex flex-col">
              <span className="font-semibold text-sm leading-tight text-foreground">
                NIST AI RMF
              </span>
              <span className="text-xs text-muted-foreground font-medium uppercase tracking-wider">
                Advisor
              </span>
            </div>
          </Link>
        </div>
        <div className="px-4">
          <div className="h-px bg-border w-full mb-4"></div>
        </div>

        <nav className="flex-1 px-4 space-y-1 overflow-y-auto">
          {navItems.map((item, index) => {
            const active = isNavItemActive(item);
            const Icon = item.icon;
            return (
              <Link
                key={index}
                href={item.href}
                className={`flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors ${active ? "bg-primary/10 text-primary" : "text-muted-foreground hover:bg-muted hover:text-foreground"}`}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 mt-auto border-t bg-card">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3 min-w-0">
              <Avatar className="h-9 w-9 bg-primary/10 text-primary border border-primary/20">
                <AvatarFallback className="bg-transparent">
                  {user.name.charAt(0).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div className="flex flex-col min-w-0">
                <span className="text-sm font-medium truncate leading-tight">
                  {user.name}
                </span>
                <span className="text-xs text-muted-foreground capitalize">
                  {user.role}
                </span>
              </div>
            </div>
            <button
              onClick={() => logoutMutation.mutate()}
              disabled={logoutMutation.isPending}
              className="text-muted-foreground hover:text-foreground transition-colors p-2 rounded-md hover:bg-muted"
              title="Log out"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 ml-[240px] min-w-0 overflow-y-auto min-h-[100dvh] p-6 md:p-10">
        {children}
      </main>
    </div>
  );
}
