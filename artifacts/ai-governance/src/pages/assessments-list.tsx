import { Link } from "wouter";
import { format } from "date-fns";
import { 
  useListAssessments, 
  getListAssessmentsQueryKey 
} from "@workspace/api-client-react";
import { Plus, FileText, ChevronRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export default function AssessmentsList() {
  const { data: assessments, isLoading } = useListAssessments({
    query: { queryKey: getListAssessmentsQueryKey() }
  });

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
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Assessments</h1>
          <p className="text-muted-foreground text-lg mt-1">All AI risk management evaluations.</p>
        </div>
        <Link href="/assessments/new">
          <Button size="lg" className="h-11">
            <Plus className="mr-2 h-5 w-5" />
            New Assessment
          </Button>
        </Link>
      </div>

      <Card className="shadow-sm overflow-hidden border-border">
        <CardContent className="p-0">
          <Table>
            <TableHeader className="bg-muted/50">
              <TableRow>
                <TableHead className="w-[140px] pl-6">Date</TableHead>
                <TableHead>Summary</TableHead>
                <TableHead className="w-[140px]">Maturity</TableHead>
                <TableHead className="w-[100px] text-right">Score</TableHead>
                <TableHead className="w-[60px] pr-6"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <TableRow key={i}>
                    <TableCell className="pl-6"><Skeleton className="h-5 w-24" /></TableCell>
                    <TableCell><Skeleton className="h-5 w-[80%]" /></TableCell>
                    <TableCell><Skeleton className="h-6 w-20 rounded-full" /></TableCell>
                    <TableCell className="text-right"><Skeleton className="h-5 w-12 ml-auto" /></TableCell>
                    <TableCell className="pr-6"><Skeleton className="h-4 w-4 ml-auto" /></TableCell>
                  </TableRow>
                ))
              ) : !assessments || assessments.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="h-[400px] text-center">
                    <div className="flex flex-col items-center justify-center p-12 text-center h-full max-w-md mx-auto">
                      <FileText className="h-12 w-12 text-muted-foreground/30 mb-4" />
                      <h3 className="text-xl font-semibold mb-2">No assessments yet</h3>
                      <p className="text-muted-foreground mb-6">Start building your AI compliance posture by creating your first assessment.</p>
                      <Link href="/assessments/new">
                        <Button>Start Assessment</Button>
                      </Link>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                assessments.map((assessment) => {
                  const title = assessment.prompt.length > 80 ? assessment.prompt.substring(0, 80) + "..." : assessment.prompt;
                  let itemScore = 0;
                  if ((assessment as any).scores && (assessment as any).scores.length > 0) {
                    itemScore = Math.round((assessment as any).scores.reduce((acc: number, s: any) => acc + s.currentScore, 0) / (assessment as any).scores.length);
                  }

                  return (
                    <TableRow key={assessment.id} className="cursor-pointer hover:bg-muted/30 transition-colors group">
                      <TableCell className="pl-6 font-medium text-muted-foreground whitespace-nowrap">
                        <Link href={`/assessments/${assessment.id}`} className="absolute inset-0 z-10" />
                        {format(new Date(assessment.createdAt), "MMM d, yyyy")}
                      </TableCell>
                      <TableCell className="font-medium text-foreground relative py-4">
                        <Link href={`/assessments/${assessment.id}`} className="absolute inset-0 z-10" />
                        {title}
                      </TableCell>
                      <TableCell className="relative">
                        <Link href={`/assessments/${assessment.id}`} className="absolute inset-0 z-10" />
                        <Badge variant="outline" className={`font-semibold capitalize border px-2.5 py-0.5 ${getMaturityColor(assessment.overallMaturity)}`}>
                          {assessment.overallMaturity}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right font-semibold text-muted-foreground relative">
                        <Link href={`/assessments/${assessment.id}`} className="absolute inset-0 z-10" />
                        {itemScore > 0 ? `${itemScore}/100` : '—'}
                      </TableCell>
                      <TableCell className="pr-6 text-right relative">
                        <Link href={`/assessments/${assessment.id}`} className="absolute inset-0 z-10" />
                        <ChevronRight className="h-5 w-5 ml-auto text-muted-foreground group-hover:text-primary transition-colors" />
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
