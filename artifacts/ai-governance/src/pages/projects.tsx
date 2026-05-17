import { FormEvent, useState } from "react";
import { Link, useLocation } from "wouter";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  FolderKanban,
  Plus,
  ShieldAlert,
} from "lucide-react";

import { createProject, listProjects } from "@/lib/projects-api";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";

const PROJECTS_QUERY_KEY = ["projects"];

export default function Projects() {
  const queryClient = useQueryClient();
  const [, setLocation] = useLocation();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");

  const {
    data: projects,
    isLoading,
    isError,
    error,
  } = useQuery({
    queryKey: PROJECTS_QUERY_KEY,
    queryFn: listProjects,
  });

  const createMutation = useMutation({
    mutationFn: createProject,
    onSuccess: (project) => {
      queryClient.invalidateQueries({ queryKey: PROJECTS_QUERY_KEY });
      setOpen(false);
      setName("");
      setDescription("");
      setLocation(`/projects/${project.id}`);
    },
  });

  function onCreateProject(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    createMutation.mutate({ name, description });
  }

  return (
    <div className="space-y-8 max-w-6xl mx-auto">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">
            Compliance Projects
          </h1>
          <p className="text-muted-foreground text-lg mt-1">
            Create projects to organize NIST AI RMF requirements, evidence, and
            remediation priorities.
          </p>
        </div>

        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button size="lg" className="h-11">
              <Plus className="mr-2 h-5 w-5" /> New Project
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create compliance project</DialogTitle>
              <DialogDescription>
                Use projects for systems, vendors, internal programs, or audits.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={onCreateProject} className="space-y-4 pt-2">
              <div className="space-y-2">
                <Label htmlFor="project-name">Project name</Label>
                <Input
                  id="project-name"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="Customer support copilot"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="project-description">Description</Label>
                <Textarea
                  id="project-description"
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  placeholder="Scope, owner, AI use case, and review context"
                />
              </div>
              {createMutation.isError && (
                <Alert variant="destructive">
                  <AlertTitle>Unable to create project</AlertTitle>
                  <AlertDescription>
                    {(createMutation.error as Error).message}
                  </AlertDescription>
                </Alert>
              )}
              <Button
                type="submit"
                disabled={createMutation.isPending || name.trim().length === 0}
              >
                {createMutation.isPending ? "Creating..." : "Create Project"}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {isError && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Unable to load projects</AlertTitle>
          <AlertDescription>{(error as Error).message}</AlertDescription>
        </Alert>
      )}

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {[1, 2, 3, 4].map((item) => (
            <Skeleton key={item} className="h-56 rounded-xl" />
          ))}
        </div>
      ) : projects && projects.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {projects.map((project) => {
            const progress =
              project.requirementCount > 0
                ? Math.round(
                    (project.metCount / project.requirementCount) * 100,
                  )
                : 0;
            return (
              <Link key={project.id} href={`/projects/${project.id}`}>
                <Card className="h-full hover:border-primary/50 hover:shadow-md transition-all cursor-pointer">
                  <CardHeader>
                    <div className="flex items-start justify-between gap-4">
                      <div className="space-y-1">
                        <CardTitle className="flex items-center gap-2">
                          <FolderKanban className="h-5 w-5 text-primary" />{" "}
                          {project.name}
                        </CardTitle>
                        <CardDescription className="line-clamp-2">
                          {project.description || "No description provided."}
                        </CardDescription>
                      </div>
                      <Badge variant="outline">{progress}% met</Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-5">
                    <Progress value={progress} />
                    <div className="grid grid-cols-3 gap-3 text-sm">
                      <div className="rounded-lg border bg-muted/30 p-3">
                        <CheckCircle2 className="h-4 w-4 text-emerald-600 mb-2" />
                        <p className="text-2xl font-bold">{project.metCount}</p>
                        <p className="text-muted-foreground">Met</p>
                      </div>
                      <div className="rounded-lg border bg-muted/30 p-3">
                        <ShieldAlert className="h-4 w-4 text-red-600 mb-2" />
                        <p className="text-2xl font-bold">
                          {project.needsAttentionCount}
                        </p>
                        <p className="text-muted-foreground">Priority</p>
                      </div>
                      <div className="rounded-lg border bg-muted/30 p-3">
                        <FileText className="h-4 w-4 text-blue-600 mb-2" />
                        <p className="text-2xl font-bold">
                          {project.evidenceCount}
                        </p>
                        <p className="text-muted-foreground">Evidence</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      ) : (
        <Card className="border-dashed">
          <CardContent className="py-16 flex flex-col items-center text-center">
            <ClipboardCheck className="h-12 w-12 text-muted-foreground mb-4" />
            <h2 className="text-2xl font-semibold mb-2">
              Start your first compliance project
            </h2>
            <p className="text-muted-foreground max-w-xl mb-6">
              Projects give teams one place to track every NIST AI RMF
              requirement, upload evidence, and decide what to address next.
            </p>
            <Button onClick={() => setOpen(true)}>
              <Plus className="mr-2 h-4 w-4" /> Create Project
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
