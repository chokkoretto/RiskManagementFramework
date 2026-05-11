import { Link } from "wouter";
import { format } from "date-fns";
import { 
  useListAssessments, 
  useGetCurrentUser,
  getListAssessmentsQueryKey,
  getGetCurrentUserQueryKey
} from "@workspace/api-client-react";
import { Plus, Activity, ClipboardList, TrendingUp, ChevronRight, FileText, ArrowUpRight, ArrowDownRight, Minus, Radar as RadarIcon } from "lucide-react";
import { Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer } from "recharts";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";

export default function Dashboard() {
  const { data: user } = useGetCurrentUser({ query: { queryKey: getGetCurrentUserQueryKey() } });
  const { data: assessments, isLoading } = useListAssessments({
    query: { queryKey: getListAssessmentsQueryKey() }
  });

  // Calculate stats
  const totalAssessments = assessments?.length || 0;
  
  let avgScore = 0;
  let scoreDisplay = "—/100";
  let radarData = [
    { subject: "Govern", A: 0, fullMark: 100 },
    { subject: "Map", A: 0, fullMark: 100 },
    { subject: "Measure", A: 0, fullMark: 100 },
    { subject: "Manage", A: 0, fullMark: 100 },
  ];
  let trendDisplay = { val: "N/A", type: "neutral", label: "vs previous" };

  if (assessments && assessments.length > 0) {
    let totalScores = 0;
    let scoreCount = 0;
    
    const functionTotals: Record<string, { total: number, count: number }> = {
      Govern: { total: 0, count: 0 },
      Map: { total: 0, count: 0 },
      Measure: { total: 0, count: 0 },
      Manage: { total: 0, count: 0 },
    };

    assessments.forEach(a => {
      if ((a as any).scores) {
        (a as any).scores.forEach((s: any) => {
          totalScores += s.currentScore;
          scoreCount++;
          if (functionTotals[s.function]) {
            functionTotals[s.function].total += s.currentScore;
            functionTotals[s.function].count++;
          }
        });
      }
    });

    if (scoreCount > 0) {
      avgScore = Math.round(totalScores / scoreCount);
      scoreDisplay = `${avgScore}/100`;
    }

    radarData = ["Govern", "Map", "Measure", "Manage"].map(f => ({
      subject: f,
      A: functionTotals[f].count > 0 ? Math.round(functionTotals[f].total / functionTotals[f].count) : 0,
      fullMark: 100
    }));

    if (assessments.length >= 2) {
      // Assuming sorted by date desc
      const getAvg = (a: any) => {
        if (!a.scores || a.scores.length === 0) return 0;
        return Math.round(a.scores.reduce((acc: number, s: any) => acc + s.currentScore, 0) / a.scores.length);
      };
      const latest = getAvg(assessments[0]);
      const previous = getAvg(assessments[1]);
      const diff = latest - previous;
      if (diff > 0) {
        trendDisplay = { val: `▲ ${diff} pts`, type: "positive", label: "vs previous" };
      } else if (diff < 0) {
        trendDisplay = { val: `▼ ${Math.abs(diff)} pts`, type: "negative", label: "vs previous" };
      } else {
        trendDisplay = { val: `— 0 pts`, type: "neutral", label: "vs previous" };
      }
    }
  }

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
    <div className="space-y-8 max-w-6xl mx-auto">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Welcome back, {user?.name}</h1>
          <p className="text-muted-foreground text-lg mt-1">Track your AI risk management maturity against the NIST AI RMF.</p>
        </div>
        <Link href="/assessments/new">
          <Button size="lg" className="h-11">
            <Plus className="mr-2 h-5 w-5" />
            New Assessment
          </Button>
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="shadow-sm">
          <CardContent className="p-6">
            <div className="flex items-center gap-2 text-muted-foreground mb-4 font-medium">
              <ClipboardList className="h-4 w-4" />
              Total Assessments
            </div>
            <div className="text-4xl font-bold">{isLoading ? <Skeleton className="h-10 w-16" /> : totalAssessments}</div>
          </CardContent>
        </Card>
        
        <Card className="shadow-sm">
          <CardContent className="p-6">
            <div className="flex items-center gap-2 text-muted-foreground mb-4 font-medium">
              <Activity className="h-4 w-4" />
              Average Score
            </div>
            <div className="text-4xl font-bold">{isLoading ? <Skeleton className="h-10 w-24" /> : scoreDisplay}</div>
          </CardContent>
        </Card>

        <Card className="shadow-sm">
          <CardContent className="p-6">
            <div className="flex items-center gap-2 text-muted-foreground mb-4 font-medium">
              <TrendingUp className="h-4 w-4" />
              Trend
            </div>
            <div className="flex items-baseline gap-2">
              {isLoading ? (
                <Skeleton className="h-10 w-24" />
              ) : (
                <>
                  <div className={`text-4xl font-bold ${trendDisplay.type === 'positive' ? 'text-emerald-600 dark:text-emerald-400' : trendDisplay.type === 'negative' ? 'text-destructive' : 'text-muted-foreground'}`}>
                    {trendDisplay.val}
                  </div>
                  <span className="text-sm text-muted-foreground font-medium">{trendDisplay.label}</span>
                </>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="shadow-sm flex flex-col">
          <CardHeader className="pb-2 border-b">
            <CardTitle>RMF Function Scores</CardTitle>
            <CardDescription>Average maturity score per function</CardDescription>
          </CardHeader>
          <CardContent className="p-6 flex-1 flex flex-col justify-center min-h-[350px]">
            {isLoading ? (
              <Skeleton className="h-full w-full rounded-full" />
            ) : totalAssessments === 0 ? (
              <div className="flex flex-col items-center text-center text-muted-foreground p-8">
                <RadarIcon className="h-12 w-12 mb-4 opacity-20" />
                <p>Submit your first assessment to populate function scores.</p>
              </div>
            ) : (
              <div className="w-full h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <RadarChart cx="50%" cy="50%" outerRadius="70%" data={radarData}>
                    <PolarGrid stroke="hsl(var(--border))" />
                    <PolarAngleAxis dataKey="subject" tick={{ fill: "hsl(var(--foreground))", fontSize: 13, fontWeight: 500 }} />
                    <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 11 }} />
                    <Radar name="Current" dataKey="A" stroke="hsl(var(--primary))" fill="hsl(var(--primary))" fillOpacity={0.3} strokeWidth={2} />
                  </RadarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="shadow-sm flex flex-col">
          <CardHeader className="pb-2 border-b flex flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle>Recent Assessments</CardTitle>
              <CardDescription>Your latest evaluations</CardDescription>
            </div>
            <Link href="/assessments" className="text-sm font-medium text-primary hover:underline">
              View all →
            </Link>
          </CardHeader>
          <CardContent className="p-0 flex-1">
            {isLoading ? (
              <div className="p-6 space-y-4">
                <Skeleton className="h-16 w-full" />
                <Skeleton className="h-16 w-full" />
                <Skeleton className="h-16 w-full" />
              </div>
            ) : totalAssessments === 0 ? (
              <div className="flex flex-col items-center justify-center p-12 text-center h-full">
                <FileText className="h-12 w-12 text-muted-foreground/30 mb-4" />
                <p className="text-muted-foreground mb-6">No assessments completed yet.</p>
                <Link href="/assessments/new">
                  <Button variant="outline">Start your first assessment</Button>
                </Link>
              </div>
            ) : (
              <div className="divide-y">
                {(assessments ?? []).slice(0, 5).map((assessment) => {
                  const title = assessment.prompt.length > 60 ? assessment.prompt.substring(0, 60) + "..." : assessment.prompt;
                  let itemScore = 0;
                  if ((assessment as any).scores && (assessment as any).scores.length > 0) {
                    itemScore = Math.round((assessment as any).scores.reduce((acc: number, s: any) => acc + s.currentScore, 0) / (assessment as any).scores.length);
                  }
                  
                  return (
                    <Link key={assessment.id} href={`/assessments/${assessment.id}`} className="flex items-center justify-between p-4 hover:bg-muted/50 transition-colors group">
                      <div className="min-w-0 pr-4">
                        <p className="font-medium text-foreground truncate">{title}</p>
                        <p className="text-sm text-muted-foreground mt-1">Assessment {format(new Date(assessment.createdAt), "MMM d, yyyy")}</p>
                      </div>
                      <div className="flex flex-shrink-0 items-center gap-3">
                        <div className="flex flex-col items-end gap-1">
                          <Badge variant="outline" className={`font-semibold capitalize border ${getMaturityColor(assessment.overallMaturity)}`}>
                            {assessment.overallMaturity}
                          </Badge>
                          {itemScore > 0 && <span className="text-xs font-semibold text-muted-foreground">{itemScore}/100</span>}
                        </div>
                        <ChevronRight className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors" />
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
