import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { LandingHero } from "./landing-hero";

function render(props: Partial<Parameters<typeof LandingHero>[0]> = {}) {
  return renderToStaticMarkup(
    <MemoryRouter>
      <LandingHero
        totalCourses={4}
        totalCategories={5}
        isSignedIn={false}
        {...props}
      />
    </MemoryRouter>
  );
}

function textOf(html: string) {
  return html.replace(/<[^>]+>/g, "");
}

function links(html: string) {
  return [...html.matchAll(/<a[^>]*href="([^"]*)"[^>]*>(.*?)<\/a>/g)].map(
    ([, href, inner]) => ({ href, text: textOf(inner) })
  );
}

function classes(html: string) {
  return [...html.matchAll(/class="([^"]*)"/g)].flatMap(([, list]) =>
    list.split(" ")
  );
}

describe("LandingHero", () => {
  it("left-aligns the hero rather than centring it", () => {
    const html = render();
    const used = classes(html);
    expect(used).not.toContain("text-center");
    expect(used.filter((c) => c === "mx-auto")).toHaveLength(1);
    const ctaRow = html.match(/<div class="mt-10 flex[^"]*"/)?.[0];
    expect(ctaRow).toBeDefined();
    expect(ctaRow).not.toContain("justify-center");
  });

  it("puts the copy and the steps side by side on wide screens", () => {
    expect(classes(render())).toContain("lg:grid-cols-[1.15fr_1fr]");
  });

  it("shows the headline", () => {
    expect(render()).toMatch(
      /<h1[^>]*>Learn to code,<br\/><span[^>]*>at your own pace<\/span><\/h1>/
    );
  });

  it("offers sign-up next to browsing when nobody is signed in", () => {
    expect(links(render({ isSignedIn: false }))).toEqual([
      { text: "Browse Courses", href: "/courses" },
      { text: "Create a free account", href: "/signup" },
    ]);
  });

  it("offers the dashboard next to browsing when someone is signed in", () => {
    expect(links(render({ isSignedIn: true }))).toEqual([
      { text: "Browse Courses", href: "/courses" },
      { text: "Go to your dashboard", href: "/dashboard" },
    ]);
  });

  it("shows the course and category counts", () => {
    const text = textOf(render({ totalCourses: 12, totalCategories: 7 }));
    expect(text).toContain("12Available courses");
    expect(text).toContain("7Categories");
    expect(text).toContain("Self-pacedLearn on your schedule");
  });

  it("numbers the four steps in order", () => {
    const steps = [...render().matchAll(/<li[^>]*>(.*?)<\/li>/g)].map(
      ([, inner]) => textOf(inner)
    );
    expect(steps).toEqual([
      "Step 1Pick a courseStructured modules from instructors who ship.",
      "Step 2Learn lesson by lessonShort video lessons, notes and bookmarks.",
      "Step 3Check what stuckQuizzes that test what you just learned.",
      "Step 4Track your progressSee how far you have come on your dashboard.",
    ]);
  });
});
