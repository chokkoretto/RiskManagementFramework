import { useGetAssessment, getGetAssessmentQueryKey, RecommendationPriority, FunctionScoreFunction } from "@workspace/api-client-react";
import { Link } from "wouter";
import { Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer, Tooltip as RechartsTooltip, Legend } from "recharts";
import { ArrowLeft, CheckCircle2, ShieldAlert, AlertTriangle, Info, Target, TargetIcon, LayoutDashboard, ChevronRight } from "lucide-react";

import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

interface AssessmentDetailProps {
  id: string;
}

export default function AssessmentDetail({ id }: AssessmentDetailProps) {
  const numericId = parseInt(id, 10);
  
  const { data: assessment, isLoading, isError } = useGetAssessment(numericId, {
    query: {
      enabled: !isNaN(numericId),
      queryKey: getGetAssessmentQueryKey(numericId),
    }
  });

  if (isNaN(numericId)) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <AlertTriangle className="h-10 w-10 text-destructive mb-4" />
        <h2 className="text-2xl font-bold mb-2">Invalid Assessment ID</h2>
        <Link href="/" className="text-primary hover:underline flex items-center gap-1">
          <ArrowLeft className="h-4 w-4" /> Return to Dashboard
        </Link>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="space-y-8 max-w-6xl mx-auto">
        <Skeleton className="h-8 w-32" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Skeleton className="h-[400px] md:col-span-2 rounded-xl" />
          <Skeleton className="h-[400px] rounded-xl" />
        </div>
        <Skeleton className="h-96 w-full rounded-xl" />
      </div>
    );
  }

  if (isError || !assessment) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center">
        <AlertTriangle className="h-10 w-10 text-destructive mb-4" />
        <h2 className="text-2xl font-bold mb-2">Assessment Not Found</h2>
        <p className="text-muted-foreground mb-6">The requested assessment could not be loaded or you don't have access to it.</p>
        <Link href="/" className="text-primary hover:underline flex items-center gap-1">
          <ArrowLeft className="h-4 w-4" /> Return to Dashboard
        </Link>
      </div>
    );
  }

  // Format data for radar chart
  const radarData = assessment.scores.map(score => ({
    subject: score.function,
    A: score.currentScore,
    B: score.targetScore,
    fullMark: 100,
  }));

  const getPriorityIcon = (priority: RecommendationPriority) => {
    switch (priority) {
      case "high": return <ShieldAlert className="h-4 w-4 text-red-600" />;
      case "medium": return <AlertTriangle className="h-4 w-4 text-yellow-600" />;
      case "low": return <Info className="h-4 w-4 text-blue-600" />;
      default: return null;
    }
  };

  const getPriorityBadgeClass = (priority: RecommendationPriority) => {
    switch (priority) {
      case "high": return "bg-red-100 text-red-700 border-red-200 dark:bg-red-950/40 dark:text-red-300 dark:border-red-900";
      case "medium": return "bg-yellow-100 text-yellow-800 border-yellow-200 dark:bg-yellow-950/40 dark:text-yellow-300 dark:border-yellow-900";
      case "low": return "bg-blue-100 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-900";
      default: return "bg-muted text-muted-foreground";
    }
  };

  const getPriorityBorderClass = (priority: RecommendationPriority) => {
    switch (priority) {
      case "high": return "border-l-red-500";
      case "medium": return "border-l-yellow-500";
      case "low": return "border-l-blue-500";
      default: return "border-l-border";
    }
  };

  const priorityCounts = {
    high: assessment.recommendations.filter(r => r.priority === "high").length,
    medium: assessment.recommendations.filter(r => r.priority === "medium").length,
    low: assessment.recommendations.filter(r => r.priority === "low").length,
  };

  const priorityOrder: Record<RecommendationPriority, number> = { high: 0, medium: 1, low: 2 };
  const sortByPriority = <T extends { priority: RecommendationPriority }>(items: T[]) =>
    [...items].sort((a, b) => priorityOrder[a.priority] - priorityOrder[b.priority]);

  const sortedRecommendations = sortByPriority(assessment.recommendations);

  const getMaturityColor = (maturity: string) => {
    switch (maturity.toLowerCase()) {
      case "initial": return "bg-gray-100 text-gray-700 border-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:border-gray-700";
      case "developing": return "bg-blue-100 text-blue-700 border-blue-200 dark:bg-blue-900/30 dark:text-blue-300 dark:border-blue-800";
      case "defined": return "bg-indigo-100 text-indigo-700 border-indigo-200 dark:bg-indigo-900/30 dark:text-indigo-300 dark:border-indigo-800";
      case "managed": return "bg-emerald-100 text-emerald-700 border-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-300 dark:border-emerald-800";
      case "optimizing": return "bg-violet-100 text-violet-700 border-violet-200 dark:bg-violet-900/30 dark:text-violet-300 dark:border-violet-800";
      default: return "bg-muted text-muted-foreground";
    }
  };

  return (
    <div className="space-y-8 max-w-6xl mx-auto pb-12">
      <div className="flex items-center gap-2 text-sm text-muted-foreground mb-6">
        <Link href="/" className="hover:text-foreground transition-colors">Dashboard</Link>
        <ChevronRight className="h-4 w-4" />
        <Link href="/assessments" className="hover:text-foreground transition-colors">Assessments</Link>
        <ChevronRight className="h-4 w-4" />
        <span className="text-foreground font-medium">Assessment {assessment.id}</span>
      </div>

      <div className="flex flex-col md:flex-row md:items-start justify-between gap-6">
        <div className="space-y-2 flex-1">
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Risk & Maturity Analysis</h1>
          <p className="text-muted-foreground leading-relaxed max-w-3xl">
            Generated based on the NIST AI Risk Management Framework guidelines.
          </p>
        </div>
        <div className="bg-card border rounded-lg p-4 flex flex-col items-center justify-center min-w-[200px] shadow-sm">
          <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">Overall Posture</span>
          <Badge className={`text-lg px-4 py-1 capitalize border ${getMaturityColor(assessment.overallMaturity)}`} variant="outline">
            {assessment.overallMaturity}
          </Badge>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <Card className="shadow-sm border-border">
            <CardHeader className="bg-muted/30 pb-4">
              <CardTitle className="text-lg font-semibold">Executive Summary</CardTitle>
            </CardHeader>
            <CardContent className="pt-6 prose prose-slate dark:prose-invert max-w-none">
              <div className="whitespace-pre-wrap text-foreground/90 leading-relaxed">{assessment.summary}</div>
            </CardContent>
          </Card>

          <Card className="shadow-sm border-border">
            <CardHeader className="bg-muted/30 pb-4">
              <CardTitle className="text-lg font-semibold">Scenario Analyzed</CardTitle>
            </CardHeader>
            <CardContent className="pt-6">
              <div className="bg-muted/50 p-4 rounded-md text-sm text-muted-foreground italic border-l-4 border-l-primary/30">
                "{assessment.prompt}"
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card className="shadow-sm border-border">
            <CardHeader className="bg-muted/30 pb-4">
              <CardTitle className="text-lg font-semibold">Maturity Gap Analysis</CardTitle>
              <CardDescription>Current vs Target (0-100)</CardDescription>
            </CardHeader>
            <CardContent className="pt-6 pb-2 px-2">
              <div className="h-[300px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <RadarChart cx="50%" cy="50%" outerRadius="70%" data={radarData}>
                    <PolarGrid stroke="hsl(var(--border))" />
                    <PolarAngleAxis dataKey="subject" tick={{ fill: "hsl(var(--foreground))", fontSize: 12, fontWeight: 500 }} />
                    <PolarRadiusAxis angle={90} domain={[0, 100]} tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 10 }} />
                    <Radar name="Current" dataKey="A" stroke="hsl(var(--primary))" fill="hsl(var(--primary))" fillOpacity={0.4} />
                    <Radar name="Target" dataKey="B" stroke="hsl(var(--chart-2))" fill="hsl(var(--chart-2))" fillOpacity={0.4} />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                    <RechartsTooltip 
                      contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))', borderRadius: '8px' }}
                      itemStyle={{ color: 'hsl(var(--foreground))' }}
                    />
                  </RadarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      <div className="space-y-6 pt-6">
        <div>
          <h2 className="text-2xl font-bold tracking-tight mb-1">Functional Analysis & Recommendations</h2>
          <p className="text-muted-foreground">Prioritized action items mapped to NIST AI RMF core functions.</p>
        </div>

        <Tabs defaultValue="all" className="w-full">
          <TabsList className="mb-6 grid w-full grid-cols-5 bg-muted/50 p-1">
            <TabsTrigger value="all">All Recommendations</TabsTrigger>
            <TabsTrigger value="Govern">GOVERN</TabsTrigger>
            <TabsTrigger value="Map">MAP</TabsTrigger>
            <TabsTrigger value="Measure">MEASURE</TabsTrigger>
            <TabsTrigger value="Manage">MANAGE</TabsTrigger>
          </TabsList>

          <TabsContent value="all" className="space-y-6 m-0">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Card className="border-l-4 border-l-red-500">
                <CardContent className="p-4 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-md bg-red-100 dark:bg-red-950/40">
                      <ShieldAlert className="h-5 w-5 text-red-600" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">High Priority</p>
                      <p className="text-2xl font-bold text-red-600">{priorityCounts.high}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
              <Card className="border-l-4 border-l-yellow-500">
                <CardContent className="p-4 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-md bg-yellow-100 dark:bg-yellow-950/40">
                      <AlertTriangle className="h-5 w-5 text-yellow-600" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Medium Priority</p>
                      <p className="text-2xl font-bold text-yellow-600">{priorityCounts.medium}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
              <Card className="border-l-4 border-l-blue-500">
                <CardContent className="p-4 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-md bg-blue-100 dark:bg-blue-950/40">
                      <Info className="h-5 w-5 text-blue-600" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Low Priority</p>
                      <p className="text-2xl font-bold text-blue-600">{priorityCounts.low}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {assessment.recommendations.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground bg-muted/20 rounded-lg border border-dashed">
                No recommendations were generated for this assessment.
              </div>
            ) : (
              <div className="space-y-4">
                {sortedRecommendations.map((rec, i) => (
                  <Card key={i} className={`border-l-4 ${getPriorityBorderClass(rec.priority)}`}>
                    <CardContent className="p-4 sm:p-5 flex flex-col sm:flex-row gap-4 sm:items-start">
                      <div className="mt-1 flex-shrink-0">
                        {getPriorityIcon(rec.priority)}
                      </div>
                      <div className="space-y-2 flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge variant="outline" className="font-mono text-xs">{rec.subcategory}</Badge>
                          <Badge variant="secondary" className="text-[10px] uppercase tracking-wider">{rec.function}</Badge>
                          <Badge variant="outline" className={`uppercase text-[10px] tracking-wider border ${getPriorityBadgeClass(rec.priority)}`}>
                            {rec.priority} Priority
                          </Badge>
                        </div>
                        <p className="text-foreground font-medium leading-relaxed">{rec.action}</p>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          {/* Function-specific tabs */}
          {(["Govern", "Map", "Measure", "Manage"] as FunctionScoreFunction[]).map(func => {
            const funcScore = assessment.scores.find(s => s.function === func);
            const funcRecs = sortByPriority(assessment.recommendations.filter(r => r.function === func));
            
            return (
              <TabsContent key={func} value={func} className="m-0 space-y-6">
                {funcScore && (
                  <Card className="bg-primary/5 border-primary/20">
                    <CardHeader>
                      <CardTitle className="flex items-center justify-between">
                        <span>{func.toUpperCase()} Function Analysis</span>
                        <div className="flex items-center gap-4 text-sm font-normal">
                          <div className="flex items-center gap-1"><TargetIcon className="h-4 w-4 text-chart-2" /> Target: <span className="font-bold">{funcScore.targetScore}</span></div>
                          <div className="flex items-center gap-1"><LayoutDashboard className="h-4 w-4 text-primary" /> Current: <span className="font-bold">{funcScore.currentScore}</span></div>
                        </div>
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-muted-foreground">{funcScore.rationale}</p>
                    </CardContent>
                  </Card>
                )}

                <div className="grid grid-cols-1 gap-4">
                  {funcRecs.length > 0 ? funcRecs.map((rec, i) => (
                    <Card key={i} className={`border-l-4 ${getPriorityBorderClass(rec.priority)}`}>
                      <CardContent className="p-4 sm:p-6 flex flex-col sm:flex-row gap-4 sm:items-start">
                        <div className="mt-1 flex-shrink-0">
                          {getPriorityIcon(rec.priority)}
                        </div>
                        <div className="space-y-2 flex-1">
                          <div className="flex items-center gap-2">
                            <Badge variant="outline" className="font-mono">{rec.subcategory}</Badge>
                            <Badge variant="outline" className={`uppercase text-[10px] tracking-wider border ${getPriorityBadgeClass(rec.priority)}`}>
                              {rec.priority} Priority
                            </Badge>
                          </div>
                          <p className="text-foreground font-medium leading-relaxed">{rec.action}</p>
                        </div>
                      </CardContent>
                    </Card>
                  )) : (
                    <div className="text-center py-12 text-muted-foreground bg-muted/20 rounded-lg border border-dashed">
                      No specific recommendations for this function.
                    </div>
                  )}
                </div>
              </TabsContent>
            );
          })}
        </Tabs>
      </div>
    </div>
  );
}
