import { Link } from "wouter";
import { BrandMark } from "@/components/brand-mark";
import { Button } from "@/components/ui/button";

export default function LandingPage() {
  return (
    <div className="min-h-[100dvh] flex flex-col bg-background text-foreground relative overflow-hidden">
      <div className="absolute inset-0 bg-grid-slate-100 dark:bg-grid-slate-900/[0.04] bg-[bottom_1px_center] pointer-events-none" style={{ backgroundSize: '30px 30px', backgroundImage: 'linear-gradient(to right, hsl(var(--border)) 1px, transparent 1px), linear-gradient(to bottom, hsl(var(--border)) 1px, transparent 1px)' }}>
        <div className="absolute inset-0 bg-background [mask-image:linear-gradient(to_bottom,transparent,black)] pointer-events-none"></div>
      </div>
      
      <main className="flex-1 flex flex-col items-center justify-center p-6 text-center relative z-10">
        <BrandMark size={80} className="mb-8" />
        <h1 className="text-4xl md:text-6xl font-bold tracking-tight mb-6 max-w-3xl text-foreground">
          NIST AI RMF Advisor
        </h1>
        <p className="text-lg md:text-xl text-muted-foreground mb-10 max-w-2xl leading-relaxed">
          Evaluate your AI system's risk management maturity against all four NIST AI RMF functions — Govern, Map, Measure, and Manage.
        </p>
        <div className="flex flex-col sm:flex-row items-center gap-4 w-full justify-center max-w-md">
          <Link href="/login" className="w-full sm:w-auto">
            <Button size="lg" className="w-full text-base h-12 px-8">Sign In</Button>
          </Link>
          <Link href="/signup" className="w-full sm:w-auto">
            <Button variant="outline" size="lg" className="w-full text-base h-12 px-8">Get Started</Button>
          </Link>
        </div>
      </main>
    </div>
  );
}
