import { useState } from "react";
import { Link, useLocation } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { format } from "date-fns";
import { 
  useListAssessments, 
  useCreateAssessment, 
  getListAssessmentsQueryKey 
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { ShieldCheck, Plus, FileText, ChevronRight, Loader2, Info } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription } from "@/components/ui/form";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

const assessSchema = z.object({
  prompt: z.string().min(10, { message: "Please provide a more detailed description of the AI scenario." }),
});

type AssessFormValues = z.infer<typeof assessSchema>;

export default function Dashboard() {
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const [isProcessing, setIsProcessing] = useState(false);

  const { data: assessments, isLoading: loadingAssessments } = useListAssessments();

  const createMutation = useCreateAssessment({
    mutation: {
      onSuccess: (data) => {
        queryClient.invalidateQueries({ queryKey: getListAssessmentsQueryKey() });
        setLocation(`/assessments/${data.id}`);
      },
      onError: () => {
        setIsProcessing(false);
      }
    }
  });

  const form = useForm<AssessFormValues>({
    resolver: zodResolver(assessSchema),
    defaultValues: {
      prompt: "",
    },
  });

  function onSubmit(data: AssessFormValues) {
    setIsProcessing(true);
    createMutation.mutate({ data });
  }

  return (
    <div className="space-y-10 max-w-5xl mx-auto">
      <div>
        <h1 className="text-3xl font-bold tracking-tight mb-2">Governance Dashboard</h1>
        <p className="text-muted-foreground text-lg">Assess AI risk profiles and generate actionable NIST RMF guidance.</p>
      </div>

      <Card className="border-primary/20 shadow-md">
        <CardHeader className="bg-primary/5 border-b pb-6">
          <CardTitle className="flex items-center gap-2 text-xl text-primary">
            <ShieldCheck className="h-5 w-5" />
            New Assessment
          </CardTitle>
          <CardDescription className="text-base">
            Describe an AI system, proposed use case, or existing model to generate a risk posture analysis.
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-6">
          {isProcessing ? (
            <div className="flex flex-col items-center justify-center py-12 space-y-6 text-center">
              <div className="relative">
                <div className="absolute inset-0 bg-primary/20 blur-xl rounded-full"></div>
                <Loader2 className="h-12 w-12 animate-spin text-primary relative z-10" />
              </div>
              <div className="space-y-2 max-w-md">
                <h3 className="text-xl font-semibold">Analyzing AI Scenario</h3>
                <p className="text-muted-foreground">
                  Our advisor is evaluating your prompt against the NIST AI RMF framework. 
                  This deep analysis typically takes 15-30 seconds.
                </p>
              </div>
            </div>
          ) : (
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="prompt"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="sr-only">AI Scenario Description</FormLabel>
                      <FormControl>
                        <Textarea 
                          placeholder="e.g. We are building an internal HR chatbot that uses an LLM to answer employee policy questions based on our handbook. It does not take actions, but handles sensitive inquiries."
                          className="min-h-[160px] text-base resize-y font-normal"
                          {...field}
                        />
                      </FormControl>
                      <FormDescription>
                        Include details about the model type, data sources, user base, and level of autonomy for best results.
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                {createMutation.isError && (
                  <Alert variant="destructive">
                    <AlertTitle>Assessment Failed</AlertTitle>
                    <AlertDescription>
                      There was an error generating the assessment. Please try again or contact support.
                    </AlertDescription>
                  </Alert>
                )}

                <div className="flex justify-end">
                  <Button type="submit" size="lg" className="w-full sm:w-auto">
                    <Plus className="mr-2 h-5 w-5" />
                    Generate Assessment
                  </Button>
                </div>
              </form>
            </Form>
          )}
        </CardContent>
      </Card>

      <div className="space-y-6">
        <h2 className="text-2xl font-semibold tracking-tight border-b pb-2">Past Assessments</h2>
        
        {loadingAssessments ? (
          <div className="space-y-4">
            <Skeleton className="h-24 w-full rounded-xl" />
            <Skeleton className="h-24 w-full rounded-xl" />
            <Skeleton className="h-24 w-full rounded-xl" />
          </div>
        ) : !assessments || assessments.length === 0 ? (
          <Card className="border-dashed bg-muted/20">
            <CardContent className="flex flex-col items-center justify-center py-12 text-center">
              <FileText className="h-12 w-12 text-muted-foreground/50 mb-4" />
              <h3 className="text-lg font-medium text-foreground mb-1">No assessments yet</h3>
              <p className="text-muted-foreground max-w-sm">
                Generate your first assessment above to start evaluating AI risks and building your compliance posture.
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 gap-4">
            {assessments.map((assessment) => (
              <Link key={assessment.id} href={`/assessments/${assessment.id}`}>
                <Card className="transition-all hover:border-primary/50 hover:shadow-md cursor-pointer group">
                  <CardContent className="p-5 flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
                    <div className="space-y-2 flex-1 min-w-0">
                      <div className="flex items-center gap-3 mb-1">
                        <Badge variant="outline" className="font-medium bg-background">
                          {assessment.overallMaturity}
                        </Badge>
                        <span className="text-xs text-muted-foreground">
                          {format(new Date(assessment.createdAt), "MMM d, yyyy")}
                        </span>
                      </div>
                      <p className="text-sm text-foreground line-clamp-2 leading-relaxed">
                        {assessment.prompt}
                      </p>
                    </div>
                    <div className="flex-shrink-0 bg-secondary group-hover:bg-primary/10 text-muted-foreground group-hover:text-primary rounded-full p-2 transition-colors">
                      <ChevronRight className="h-5 w-5" />
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
