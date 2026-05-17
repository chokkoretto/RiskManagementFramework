import { ChangeEvent, useMemo, useState } from "react";
import { Link } from "wouter";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  FileImage,
  FileText,
  ListChecks,
  Loader2,
  ShieldAlert,
  Upload,
} from "lucide-react";

import {
  deleteEvidence,
  getProject,
  readFileAsDataUrl,
  type EvidenceFile,
  type RequirementOverview,
  type RequirementPriority,
  type RequirementStatus,
  updateRequirement,
  uploadEvidence,
} from "@/lib/projects-api";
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
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";

interface ProjectDetailProps {
  id: string;
}

const STATUS_LABELS: Record<RequirementStatus, string> = {
  not_started: "Not Started",
  in_progress: "In Progress",
  met: "Met",
  needs_attention: "Needs Attention",
};

const PRIORITY_LABELS: Record<RequirementPriority, string> = {
  high: "High",
  medium: "Medium",
  low: "Low",
};

function statusClass(status: RequirementStatus) {
  switch (status) {
    case "met":
      return "bg-emerald-100 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300";
    case "in_progress":
      return "bg-blue-100 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-300";
    case "needs_attention":
      return "bg-red-100 text-red-700 border-red-200 dark:bg-red-950/40 dark:text-red-300";
    default:
      return "bg-muted text-muted-foreground";
  }
}

function priorityClass(priority: RequirementPriority) {
  switch (priority) {
    case "high":
      return "bg-red-100 text-red-700 border-red-200 dark:bg-red-950/40 dark:text-red-300";
    case "medium":
      return "bg-yellow-100 text-yellow-800 border-yellow-200 dark:bg-yellow-950/40 dark:text-yellow-300";
    case "low":
      return "bg-blue-100 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-300";
  }
}

function RequirementCard({
  projectId,
  requirement,
}: {
  projectId: number;
  requirement: RequirementOverview;
}) {
  const queryClient = useQueryClient();
  const [notes, setNotes] = useState(requirement.notes);
  const [viewerFile, setViewerFile] = useState<EvidenceFile | null>(null);

  const detailQueryKey = ["project", projectId];

  const updateMutation = useMutation({
    mutationFn: (
      data: Partial<Pick<RequirementOverview, "status" | "priority" | "notes">>,
    ) => updateRequirement(projectId, requirement.id, data),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: detailQueryKey }),
  });

  const uploadMutation = useMutation({
    mutationFn: async (file: File) => {
      const dataUrl = await readFileAsDataUrl(file);
      return uploadEvidence(projectId, requirement.id, {
        fileName: file.name,
        mimeType: file.type || "application/octet-stream",
        dataUrl,
      });
    },
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: detailQueryKey }),
  });

  const deleteMutation = useMutation({
    mutationFn: (evidenceId: number) => deleteEvidence(projectId, evidenceId),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: detailQueryKey }),
  });

  function onFileSelected(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (file) uploadMutation.mutate(file);
    event.target.value = "";
  }

  return (
    <Card className="shadow-sm">
      <CardHeader className="space-y-3">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="outline" className="font-mono">
                {requirement.id}
              </Badge>
              <Badge variant="secondary">{requirement.function}</Badge>
              <Badge
                variant="outline"
                className={statusClass(requirement.status)}
              >
                {STATUS_LABELS[requirement.status]}
              </Badge>
              <Badge
                variant="outline"
                className={priorityClass(requirement.priority)}
              >
                {PRIORITY_LABELS[requirement.priority]} Priority
              </Badge>
            </div>
            <CardTitle>{requirement.title}</CardTitle>
            <CardDescription className="text-base leading-relaxed">
              {requirement.description}
            </CardDescription>
          </div>
          <div className="grid grid-cols-2 gap-2 min-w-[260px]">
            <div className="space-y-1">
              <Label>Status</Label>
              <Select
                value={requirement.status}
                onValueChange={(status: RequirementStatus) =>
                  updateMutation.mutate({ status })
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(STATUS_LABELS).map(([value, label]) => (
                    <SelectItem key={value} value={value}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label>Priority</Label>
              <Select
                value={requirement.priority}
                onValueChange={(priority: RequirementPriority) =>
                  updateMutation.mutate({ priority })
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(PRIORITY_LABELS).map(([value, label]) => (
                    <SelectItem key={value} value={value}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="space-y-2">
          <Label htmlFor={`notes-${requirement.id}`}>Remediation notes</Label>
          <Textarea
            id={`notes-${requirement.id}`}
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            onBlur={() => {
              if (notes !== requirement.notes) updateMutation.mutate({ notes });
            }}
            placeholder="Add owner, due date, control notes, or next action. Notes save when this field loses focus."
          />
        </div>

        <div className="rounded-lg border bg-muted/20 p-4 space-y-3">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h4 className="font-semibold flex items-center gap-2">
                <FileText className="h-4 w-4" /> Evidence
              </h4>
              <p className="text-sm text-muted-foreground">
                Upload policy documents, screenshots, test reports, or review
                records.
              </p>
            </div>
            <Button
              asChild
              variant="outline"
              disabled={uploadMutation.isPending}
            >
              <label className="cursor-pointer">
                {uploadMutation.isPending ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Upload className="mr-2 h-4 w-4" />
                )}
                Upload Evidence
                <input
                  className="hidden"
                  type="file"
                  onChange={onFileSelected}
                />
              </label>
            </Button>
          </div>

          {uploadMutation.isError && (
            <Alert variant="destructive">
              <AlertTitle>Upload failed</AlertTitle>
              <AlertDescription>
                {(uploadMutation.error as Error).message}
              </AlertDescription>
            </Alert>
          )}

          {requirement.evidence.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {requirement.evidence.map((file) => (
                <div
                  key={file.id}
                  className="rounded-md border bg-background p-3 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0 flex items-center gap-3">
                    {file.mimeType.startsWith("image/") ? (
                      <FileImage className="h-5 w-5 text-blue-600" />
                    ) : (
                      <FileText className="h-5 w-5 text-primary" />
                    )}
                    <div className="min-w-0">
                      <p className="font-medium truncate">{file.fileName}</p>
                      <p className="text-xs text-muted-foreground">
                        {file.mimeType}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {file.isViewable && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setViewerFile(file)}
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                    )}
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => deleteMutation.mutate(file.id)}
                    >
                      Remove
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-sm text-muted-foreground border border-dashed rounded-md p-4 text-center">
              No evidence uploaded yet.
            </div>
          )}
        </div>
      </CardContent>

      <Dialog
        open={Boolean(viewerFile)}
        onOpenChange={(open) => !open && setViewerFile(null)}
      >
        <DialogContent className="max-w-5xl h-[85dvh] flex flex-col">
          <DialogHeader>
            <DialogTitle>{viewerFile?.fileName}</DialogTitle>
            <DialogDescription>{viewerFile?.mimeType}</DialogDescription>
          </DialogHeader>
          <div className="flex-1 min-h-0 rounded-lg border bg-muted/20 overflow-hidden">
            {viewerFile?.mimeType.startsWith("image/") ? (
              <img
                src={viewerFile.dataUrl}
                alt={viewerFile.fileName}
                className="h-full w-full object-contain"
              />
            ) : viewerFile?.mimeType === "application/pdf" ? (
              <iframe
                src={viewerFile.dataUrl}
                title={viewerFile.fileName}
                className="h-full w-full"
              />
            ) : null}
          </div>
        </DialogContent>
      </Dialog>
    </Card>
  );
}

export default function ProjectDetail({ id }: ProjectDetailProps) {
  const projectId = parseInt(id, 10);
  const [functionFilter, setFunctionFilter] = useState<string>("all");

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["project", projectId],
    queryFn: () => getProject(projectId),
    enabled: Number.isFinite(projectId),
  });

  const filteredRequirements = useMemo(() => {
    if (!data) return [];
    if (functionFilter === "all") return data.requirements;
    return data.requirements.filter(
      (requirement) => requirement.function === functionFilter,
    );
  }, [data, functionFilter]);

  if (!Number.isFinite(projectId)) {
    return (
      <Alert variant="destructive">
        <AlertCircle className="h-4 w-4" />
        <AlertTitle>Invalid project</AlertTitle>
        <AlertDescription>
          The requested project id is invalid.
        </AlertDescription>
      </Alert>
    );
  }

  if (isLoading) {
    return (
      <div className="space-y-6 max-w-6xl mx-auto">
        <Skeleton className="h-10 w-48" />
        <Skeleton className="h-48 rounded-xl" />
        <Skeleton className="h-96 rounded-xl" />
      </div>
    );
  }

  if (isError || !data) {
    return (
      <Alert variant="destructive">
        <AlertCircle className="h-4 w-4" />
        <AlertTitle>Unable to load project</AlertTitle>
        <AlertDescription>
          {(error as Error)?.message ?? "Project not found"}
        </AlertDescription>
      </Alert>
    );
  }

  const metCount = data.requirements.filter(
    (requirement) => requirement.status === "met",
  ).length;
  const progress = Math.round((metCount / data.requirements.length) * 100);
  const evidenceCount = data.requirements.reduce(
    (total, requirement) => total + requirement.evidence.length,
    0,
  );

  return (
    <div className="space-y-8 max-w-6xl mx-auto pb-12">
      <Link
        href="/projects"
        className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="mr-2 h-4 w-4" /> Back to projects
      </Link>

      <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold tracking-tight text-foreground">
            {data.project.name}
          </h1>
          <p className="text-muted-foreground text-lg max-w-3xl">
            {data.project.description || "No description provided."}
          </p>
        </div>
        <Card className="min-w-[280px]">
          <CardContent className="p-5 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-muted-foreground">
                Compliance progress
              </span>
              <span className="font-bold">{progress}%</span>
            </div>
            <Progress value={progress} />
            <div className="grid grid-cols-3 gap-2 text-center text-sm">
              <div>
                <p className="text-xl font-bold">{metCount}</p>
                <p className="text-muted-foreground">Met</p>
              </div>
              <div>
                <p className="text-xl font-bold">{data.checklist.length}</p>
                <p className="text-muted-foreground">Open</p>
              </div>
              <div>
                <p className="text-xl font-bold">{evidenceCount}</p>
                <p className="text-muted-foreground">Files</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="requirements" className="space-y-6">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="requirements">
            NIST Requirements Overview
          </TabsTrigger>
          <TabsTrigger value="checklist">Prioritized Checklist</TabsTrigger>
        </TabsList>

        <TabsContent value="requirements" className="space-y-6 m-0">
          <Card>
            <CardHeader>
              <CardTitle>Filter by function</CardTitle>
              <CardDescription>
                View all compliance requirements or focus on a single NIST AI
                RMF function.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Select value={functionFilter} onValueChange={setFunctionFilter}>
                <SelectTrigger className="max-w-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All functions</SelectItem>
                  <SelectItem value="Govern">Govern</SelectItem>
                  <SelectItem value="Map">Map</SelectItem>
                  <SelectItem value="Measure">Measure</SelectItem>
                  <SelectItem value="Manage">Manage</SelectItem>
                </SelectContent>
              </Select>
            </CardContent>
          </Card>

          <div className="space-y-5">
            {filteredRequirements.map((requirement) => (
              <RequirementCard
                key={requirement.id}
                projectId={projectId}
                requirement={requirement}
              />
            ))}
          </div>
        </TabsContent>

        <TabsContent value="checklist" className="space-y-5 m-0">
          <Card className="border-primary/20 bg-primary/5">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ListChecks className="h-5 w-5" /> What to address next
              </CardTitle>
              <CardDescription>
                Open items are sorted by priority. Mark items as met when
                sufficient evidence and controls are in place.
              </CardDescription>
            </CardHeader>
          </Card>

          {data.checklist.length > 0 ? (
            data.checklist.map((requirement) => (
              <RequirementCard
                key={requirement.id}
                projectId={projectId}
                requirement={requirement}
              />
            ))
          ) : (
            <Card className="border-dashed">
              <CardContent className="py-16 text-center">
                <CheckCircle2 className="h-12 w-12 text-emerald-600 mx-auto mb-4" />
                <h2 className="text-2xl font-semibold mb-2">
                  All requirements are marked met
                </h2>
                <p className="text-muted-foreground">
                  Keep evidence current and revisit the checklist as systems or
                  risks change.
                </p>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
