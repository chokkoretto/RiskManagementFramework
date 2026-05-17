export type NistFunction = "Govern" | "Map" | "Measure" | "Manage";

export type NistRequirement = {
  id: string;
  function: NistFunction;
  title: string;
  description: string;
};

export const NIST_REQUIREMENTS: NistRequirement[] = [
  {
    id: "GOVERN-1",
    function: "Govern",
    title: "AI risk management policies and practices",
    description:
      "Policies, processes, procedures, and practices for mapping, measuring, and managing AI risks are in place, transparent, and implemented effectively.",
  },
  {
    id: "GOVERN-2",
    function: "Govern",
    title: "Accountability and training",
    description:
      "Accountability structures are in place so the appropriate teams and individuals are empowered, responsible, and trained for AI risk management activities.",
  },
  {
    id: "GOVERN-3",
    function: "Govern",
    title: "Diversity, equity, inclusion, and accessibility",
    description:
      "Workforce diversity, equity, inclusion, and accessibility processes are prioritized in AI risk management governance.",
  },
  {
    id: "GOVERN-4",
    function: "Govern",
    title: "Risk-aware culture",
    description:
      "Teams are committed to a culture that considers, communicates, and documents AI risks across the lifecycle.",
  },
  {
    id: "GOVERN-5",
    function: "Govern",
    title: "Relevant AI actor engagement",
    description:
      "Processes are in place for robust engagement with stakeholders and relevant AI actors affected by or responsible for the AI system.",
  },
  {
    id: "GOVERN-6",
    function: "Govern",
    title: "Third-party AI governance",
    description:
      "Policies and procedures address AI risks arising from third-party software, models, services, and data.",
  },
  {
    id: "MAP-1",
    function: "Map",
    title: "Context and intended purpose",
    description:
      "The context, intended purpose, deployment setting, expected users, and foreseeable misuse of the AI system are established and understood.",
  },
  {
    id: "MAP-2",
    function: "Map",
    title: "AI system categorization",
    description:
      "The AI system is categorized based on its capabilities, impacts, regulatory context, autonomy, and risk profile.",
  },
  {
    id: "MAP-3",
    function: "Map",
    title: "Capabilities, benefits, and costs",
    description:
      "AI capabilities, targeted usage, goals, expected benefits, costs, and limitations are understood and documented.",
  },
  {
    id: "MAP-4",
    function: "Map",
    title: "Component and dependency risk mapping",
    description:
      "Risks and benefits are mapped for all components of the AI system, including third-party software, models, data, and infrastructure.",
  },
  {
    id: "MAP-5",
    function: "Map",
    title: "Individual and societal impacts",
    description:
      "Impacts to individuals, groups, communities, organizations, and society are characterized and documented.",
  },
  {
    id: "MEASURE-1",
    function: "Measure",
    title: "Methods and metrics",
    description:
      "Appropriate methods, metrics, benchmarks, and test plans are identified and applied to assess AI risks and trustworthy characteristics.",
  },
  {
    id: "MEASURE-2",
    function: "Measure",
    title: "Trustworthy characteristic evaluation",
    description:
      "The AI system is evaluated for characteristics such as validity, reliability, safety, security, resilience, accountability, transparency, explainability, privacy, and fairness.",
  },
  {
    id: "MEASURE-3",
    function: "Measure",
    title: "Risk tracking over time",
    description:
      "Mechanisms are in place to track identified AI risks, incidents, model behavior, and control effectiveness over time.",
  },
  {
    id: "MEASURE-4",
    function: "Measure",
    title: "Measurement feedback loops",
    description:
      "Feedback about the efficacy of measurement methods is gathered, assessed, and used to improve monitoring and evaluation.",
  },
  {
    id: "MANAGE-1",
    function: "Manage",
    title: "Risk prioritization and response",
    description:
      "AI risks based on assessments and other analytical output are prioritized, responded to, and managed.",
  },
  {
    id: "MANAGE-2",
    function: "Manage",
    title: "Benefit and impact management",
    description:
      "Strategies to maximize AI benefits and minimize negative impacts are planned, prepared, implemented, documented, and informed by relevant AI actors.",
  },
  {
    id: "MANAGE-3",
    function: "Manage",
    title: "Third-party risk treatment",
    description:
      "AI risks and benefits from third-party entities are managed through documented controls, reviews, and accountability mechanisms.",
  },
  {
    id: "MANAGE-4",
    function: "Manage",
    title: "Risk treatment monitoring and communication",
    description:
      "Risk treatments, response and recovery plans, and communication plans are documented and monitored regularly.",
  },
];

export function getRequirement(id: string): NistRequirement | undefined {
  return NIST_REQUIREMENTS.find((requirement) => requirement.id === id);
}
