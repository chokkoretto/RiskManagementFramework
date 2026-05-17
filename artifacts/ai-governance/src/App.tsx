import { Switch, Route, Router as WouterRouter, useLocation } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import {
  useGetCurrentUser,
  getGetCurrentUserQueryKey,
} from "@workspace/api-client-react";
import { Loader2 } from "lucide-react";

import NotFound from "@/pages/not-found";
import SidebarLayout from "@/components/layout";
import Login from "@/pages/login";
import Signup from "@/pages/signup";
import LandingPage from "@/pages/landing";
import Dashboard from "@/pages/dashboard";
import AssessmentsList from "@/pages/assessments-list";
import Projects from "@/pages/projects";
import ProjectDetail from "@/pages/project-detail";
import NewAssessment from "@/pages/new-assessment";
import AssessmentDetail from "@/pages/assessment";
import AdminUsers from "@/pages/admin";

const queryClient = new QueryClient();

// A wrapper for protected routes inside SidebarLayout
function ProtectedRoute({
  component: Component,
  adminOnly = false,
}: {
  component: any;
  adminOnly?: boolean;
}) {
  const [location, setLocation] = useLocation();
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

  if (isError || !user) {
    setLocation("/login");
    return null;
  }

  if (adminOnly && user.role !== "admin") {
    setLocation("/");
    return null;
  }

  return (
    <SidebarLayout>
      <Component />
    </SidebarLayout>
  );
}

// Special wrapper for the root route "/" since it needs to decide between Landing and Dashboard
function RootRoute() {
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

  if (isLoading) {
    return (
      <div className="min-h-[100dvh] flex flex-col items-center justify-center bg-background text-foreground">
        <Loader2 className="h-8 w-8 animate-spin text-primary mb-4" />
      </div>
    );
  }

  if (isError || !user) {
    return <LandingPage />;
  }

  return (
    <SidebarLayout>
      <Dashboard />
    </SidebarLayout>
  );
}

function Router() {
  return (
    <Switch>
      <Route path="/" component={RootRoute} />
      <Route path="/login" component={Login} />
      <Route path="/signup" component={Signup} />

      <Route path="/projects">
        {() => <ProtectedRoute component={Projects} />}
      </Route>

      <Route path="/projects/:id">
        {(params) => (
          <ProtectedRoute component={() => <ProjectDetail id={params.id!} />} />
        )}
      </Route>

      <Route path="/assessments">
        {() => <ProtectedRoute component={AssessmentsList} />}
      </Route>

      <Route path="/assessments/new">
        {() => <ProtectedRoute component={NewAssessment} />}
      </Route>

      <Route path="/assessments/:id">
        {(params) => {
          // Because /assessments/new matches /assessments/:id too if ordered wrong,
          // we use wouter Switch top-down. But just in case:
          if (params.id === "new") return null; // handled by route above
          return (
            <ProtectedRoute
              component={() => <AssessmentDetail id={params.id!} />}
            />
          );
        }}
      </Route>

      <Route path="/admin/users">
        {() => <ProtectedRoute component={AdminUsers} adminOnly={true} />}
      </Route>

      <Route>
        <SidebarLayout>
          <NotFound />
        </SidebarLayout>
      </Route>
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
