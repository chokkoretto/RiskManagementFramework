export type RequirementStatus =
  | "not_started"
  | "in_progress"
  | "met"
  | "needs_attention";
export type RequirementPriority = "high" | "medium" | "low";
export type NistFunction = "Govern" | "Map" | "Measure" | "Manage";

export type Project = {
  id: number;
  userId: number;
  name: string;
  description: string;
  createdAt: string;
  updatedAt: string;
};

export type ProjectSummary = Project & {
  requirementCount: number;
  metCount: number;
  needsAttentionCount: number;
  evidenceCount: number;
};

export type EvidenceFile = {
  id: number;
  projectId: number;
  requirementId: string;
  fileName: string;
  mimeType: string;
  dataUrl: string;
  isViewable: boolean;
  uploadedAt: string;
};

export type RequirementOverview = {
  id: string;
  function: NistFunction;
  title: string;
  description: string;
  status: RequirementStatus;
  priority: RequirementPriority;
  notes: string;
  evidence: EvidenceFile[];
};

export type ProjectDetail = {
  project: Project;
  requirements: RequirementOverview[];
  checklist: RequirementOverview[];
};

async function apiFetch<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`/api${url}`, {
    credentials: "include",
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...init?.headers,
    },
  });

  if (!response.ok) {
    const data = (await response.json().catch(() => null)) as {
      error?: string;
    } | null;
    throw new Error(
      data?.error ?? `Request failed with HTTP ${response.status}`,
    );
  }

  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}

export function listProjects(): Promise<ProjectSummary[]> {
  return apiFetch<ProjectSummary[]>("/projects");
}

export function createProject(data: {
  name: string;
  description?: string;
}): Promise<Project> {
  return apiFetch<Project>("/projects", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export function getProject(projectId: number): Promise<ProjectDetail> {
  return apiFetch<ProjectDetail>(`/projects/${projectId}`);
}

export function updateRequirement(
  projectId: number,
  requirementId: string,
  data: Partial<Pick<RequirementOverview, "status" | "priority" | "notes">>,
): Promise<RequirementOverview> {
  return apiFetch<RequirementOverview>(
    `/projects/${projectId}/requirements/${requirementId}`,
    {
      method: "PATCH",
      body: JSON.stringify(data),
    },
  );
}

export function uploadEvidence(
  projectId: number,
  requirementId: string,
  data: { fileName: string; mimeType: string; dataUrl: string },
): Promise<EvidenceFile> {
  return apiFetch<EvidenceFile>(
    `/projects/${projectId}/requirements/${requirementId}/evidence`,
    {
      method: "POST",
      body: JSON.stringify(data),
    },
  );
}

export function deleteEvidence(
  projectId: number,
  evidenceId: number,
): Promise<void> {
  return apiFetch<void>(`/projects/${projectId}/evidence/${evidenceId}`, {
    method: "DELETE",
  });
}

export function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () =>
      reject(reader.error ?? new Error("Unable to read file"));
    reader.readAsDataURL(file);
  });
}
