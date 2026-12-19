import { Link } from "react-router";
import {
  ArrowRight,
  BookOpen,
  CircleCheck,
  GraduationCap,
  ListChecks,
  PlayCircle,
} from "lucide-react";
import { Button } from "~/components/ui/button";

type LandingHeroProps = {
  totalCourses: number;
  totalCategories: number;
  isSignedIn: boolean;
};

const steps = [
  {
    icon: BookOpen,
    title: "Pick a course",
    body: "Structured modules from instructors who ship.",
  },
  {
    icon: PlayCircle,
    title: "Learn lesson by lesson",
    body: "Short video lessons, notes and bookmarks.",
  },
  {
    icon: ListChecks,
    title: "Check what stuck",
    body: "Quizzes that test what you just learned.",
  },
  {
    icon: CircleCheck,
    title: "Track your progress",
    body: "See how far you have come on your dashboard.",
  },
];

export function LandingHero({
  totalCourses,
  totalCategories,
  isSignedIn,
}: LandingHeroProps) {
  return (
    <section className="border-b border-border">
      <div className="mx-auto grid max-w-6xl items-center gap-16 px-6 py-20 lg:grid-cols-[1.15fr_1fr] lg:py-28">
        <LandingCopy
          totalCourses={totalCourses}
          totalCategories={totalCategories}
          isSignedIn={isSignedIn}
        />
        <LandingSteps />
      </div>
    </section>
  );
}

function LandingCopy({
  totalCourses,
  totalCategories,
  isSignedIn,
}: LandingHeroProps) {
  return (
    <div>
      <p className="inline-flex items-center gap-2 rounded-full border border-border px-3 py-1 text-xs font-medium text-muted-foreground">
        <GraduationCap className="size-3.5 text-primary" />
        Self-paced courses for developers
      </p>
      <h1 className="mt-6 text-5xl font-bold tracking-tight sm:text-6xl">
        Learn to code,
        <br />
        <span className="text-muted-foreground">at your own pace</span>
      </h1>
      <p className="mt-6 max-w-xl text-lg text-muted-foreground">
        Structured courses built by experienced instructors. Track your
        progress, take quizzes, and build real-world skills.
      </p>
      <div className="mt-10 flex flex-wrap items-center gap-3">
        <Button asChild size="lg">
          <Link to="/courses">
            Browse Courses
            <ArrowRight className="ml-2 size-4" />
          </Link>
        </Button>
        <Button asChild size="lg" variant="outline">
          {isSignedIn ? (
            <Link to="/dashboard">Go to your dashboard</Link>
          ) : (
            <Link to="/signup">Create a free account</Link>
          )}
        </Button>
      </div>
      <div className="mt-12 flex flex-wrap gap-x-10 gap-y-4 border-t border-border pt-8">
        <LandingStat value={totalCourses} label="Available courses" />
        <LandingStat value={totalCategories} label="Categories" />
        <LandingStat value="Self-paced" label="Learn on your schedule" />
      </div>
    </div>
  );
}

function LandingSteps() {
  return (
    <ol className="rounded-xl border border-border bg-muted/50 p-2">
      {steps.map((step, index) => (
        <li
          key={step.title}
          className="flex items-start gap-4 rounded-lg p-4 odd:bg-background"
        >
          <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10">
            <step.icon className="size-5 text-primary" />
          </span>
          <div>
            <p className="text-xs font-medium text-muted-foreground">
              Step {index + 1}
            </p>
            <p className="font-semibold">{step.title}</p>
            <p className="text-sm text-muted-foreground">{step.body}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

function LandingStat({
  value,
  label,
}: {
  value: number | string;
  label: string;
}) {
  return (
    <div>
      <p className="text-2xl font-bold">{value}</p>
      <p className="text-sm text-muted-foreground">{label}</p>
    </div>
  );
}
