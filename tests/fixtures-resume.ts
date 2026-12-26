import type { TemplateResume } from "@/features/editor/components/templates/shared";

/** A resume with nothing filled in. */
export const emptyResume: TemplateResume = {
  experience: [],
  education: [],
  skills: [],
  languages: [],
  projects: [],
  certifications: [],
  awards: [],
  otherFields: [],
  sections: [{ id: "header" }],
};

/** A complete, well-written resume. */
export const fullResume: TemplateResume = {
  ...emptyResume,
  firstName: "Ada",
  lastName: "Okafor",
  jobTitle: ["Frontend Engineer"],
  email: "ada@example.com",
  phone: "+234 803 123 4567",
  city: "Lagos",
  country: "Nigeria",
  links: [{ name: "GitHub", url: "https://github.com/ada" }],
  summary:
    "<p>Frontend engineer with six years of experience building React and TypeScript products for fintech teams. Focused on fast, accessible interfaces and design systems that help teams ship.</p>",
  experience: [
    {
      position: "Senior Frontend Engineer",
      company: "Paylane",
      city: "Lagos",
      country: "Nigeria",
      startDate: "2022-03-01",
      isCurrent: true,
      description:
        "<ul><li>Led the migration of 40 screens to Next.js, cutting page load time by 35%.</li><li>Built a TypeScript design system now used by 4 product teams.</li><li>Mentored 3 engineers through code review and pairing sessions.</li></ul>",
    },
    {
      position: "Frontend Engineer",
      company: "Kudi",
      city: "Lagos",
      country: "Nigeria",
      startDate: "2019-01-01",
      endDate: "2022-02-01",
      description:
        "<ul><li>Shipped a React checkout flow that raised conversion by 12%.</li><li>Reduced bundle size by 200 KB by splitting routes and removing unused libraries.</li><li>Automated visual regression tests across 60 components.</li></ul>",
    },
  ],
  education: [
    {
      degree: "BSc Computer Science",
      school: "University of Lagos",
      city: "Lagos",
      country: "Nigeria",
      startDate: "2014-09-01",
      endDate: "2018-07-01",
    },
  ],
  skills: [{ name: "React" }, { name: "TypeScript" }, { name: "Next.js" }, { name: "GraphQL" }, { name: "Accessibility" }],
  sections: [{ id: "header" }, { id: "summary" }, { id: "experience" }, { id: "education" }, { id: "skills" }],
};
