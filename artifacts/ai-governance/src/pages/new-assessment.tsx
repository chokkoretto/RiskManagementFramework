import { useState } from "react";
import { useLocation } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { 
  useCreateAssessment, 
  getListAssessmentsQueryKey 
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { ShieldCheck, Plus, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage, FormDescription } from "@/components/ui/form";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

const assessSchema = z.object({
  prompt: z.string().min(1, { message: "Please enter a description before submitting." }),
});

type AssessFormValues = z.infer<typeof assessSchema>;

export default function NewAssessment() {
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const [isProcessing, setIsProcessing] = useState(false);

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
    <div className="space-y-8 max-w-4xl mx-auto">
      <div>
        <h1 className="text-3xl font-bold tracking-tight mb-2">New Assessment</h1>
        <p className="text-muted-foreground text-lg">Evaluate a new AI system or proposed use case.</p>
      </div>

      <Card className="border-primary/20 shadow-md">
        <CardHeader className="bg-primary/5 border-b pb-6">
          <CardTitle className="flex items-center gap-2 text-xl text-primary">
            <ShieldCheck className="h-6 w-6" />
            AI System Details
          </CardTitle>
          <CardDescription className="text-base text-foreground/80 mt-2">
            Describe the AI system, its intended use case, data sources, and target users. The more detail provided, the more accurate the NIST AI Risk Management Framework mapping will be.
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-8">
          {isProcessing ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <div className="relative mb-6">
                <div className="absolute inset-0 bg-primary/20 blur-xl rounded-full"></div>
                <Loader2 className="h-12 w-12 animate-spin text-primary relative z-10" />
              </div>
              <h3 className="text-2xl font-semibold mb-3">Analyzing AI Scenario</h3>
              <p className="text-muted-foreground text-lg max-w-lg">
                Evaluating against NIST AI RMF Govern, Map, Measure, and Manage functions. This deep analysis takes 10-30 seconds.
              </p>
            </div>
          ) : (
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                <FormField
                  control={form.control}
                  name="prompt"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-base font-semibold">System Description</FormLabel>
                      <FormDescription className="mb-3">
                        Include model type, data sources, user base, and level of autonomy.
                      </FormDescription>
                      <FormControl>
                        <Textarea 
                          placeholder="e.g. We are building an internal HR chatbot that uses an LLM to answer employee policy questions based on our handbook. It does not take actions, but handles sensitive inquiries."
                          className="min-h-[200px] text-base resize-y p-4"
                          {...field}
                        />
                      </FormControl>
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

                <div className="flex justify-end pt-4">
                  <Button type="submit" size="lg" className="w-full sm:w-auto h-12 px-8 text-base">
                    <Plus className="mr-2 h-5 w-5" />
                    Generate Assessment
                  </Button>
                </div>
              </form>
            </Form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
