import { ReactNode, useEffect } from "react";
import { Link, useLocation } from "wouter";
import { useGetCurrentUser, useLogout, getGetCurrentUserQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { LogOut, ShieldCheck, Loader2 } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

interface LayoutProps {
  children: ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  
  const { data: user, isLoading, isError } = useGetCurrentUser({
    query: {
      retry: false,
      queryKey: getGetCurrentUserQueryKey(),
    }
  });

  const logoutMutation = useLogout({
    mutation: {
      onSuccess: () => {
        queryClient.setQueryData(getGetCurrentUserQueryKey(), null);
        setLocation("/login");
      }
    }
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
        <p className="text-muted-foreground text-sm font-medium tracking-wide">Loading AI Governance Advisor...</p>
      </div>
    );
  }

  if (!user) {
    return null; // Will redirect via useEffect
  }

  return (
    <div className="min-h-[100dvh] flex flex-col bg-background text-foreground">
      <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container mx-auto px-4 md:px-6 flex h-16 items-center justify-between">
          <Link href="/" className="flex items-center gap-2 transition-colors hover:opacity-80">
            <div className="bg-primary/10 p-2 rounded-md">
              <ShieldCheck className="h-5 w-5 text-primary" />
            </div>
            <span className="font-semibold tracking-tight text-foreground">AI Governance Advisor</span>
          </Link>
          
          <div className="flex items-center gap-4">
            {user.role === "admin" && (
              <Link href="/admin/users" className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors mr-2">
                Users
              </Link>
            )}
            
            <div className="hidden sm:flex items-center gap-3 border-l pl-6">
              <div className="flex flex-col items-end">
                <span className="text-sm font-medium leading-none">{user.name}</span>
                <span className="text-xs text-muted-foreground">{user.email}</span>
              </div>
              <Badge variant={user.role === "admin" ? "default" : "secondary"} className="uppercase tracking-wider text-[10px]">
                {user.role}
              </Badge>
            </div>

            <Button 
              variant="ghost" 
              size="icon" 
              onClick={() => logoutMutation.mutate()}
              disabled={logoutMutation.isPending}
              title="Log out"
            >
              <LogOut className="h-4 w-4" />
              <span className="sr-only">Log out</span>
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1 container mx-auto px-4 md:px-6 py-8 md:py-12">
        {children}
      </main>
      
      <footer className="border-t py-6 md:py-8 mt-auto">
        <div className="container mx-auto px-4 md:px-6 flex flex-col md:flex-row items-center justify-between text-xs text-muted-foreground">
          <p>AI Governance Advisor Platform &copy; {new Date().getFullYear()}</p>
          <p className="mt-2 md:mt-0">Internal Policy and Compliance Portal</p>
        </div>
      </footer>
    </div>
  );
}
