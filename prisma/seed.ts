/* eslint-disable no-console */
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const ROLES = {
  ADMIN: "ADMIN",
  EVALUATOR: "EVALUATOR",
  CANDIDATE: "CANDIDATE",
} as const;

const STATUSES = {
  APPLIED: "APPLIED",
  ROUND_1_ASSIGNED: "ROUND_1_ASSIGNED",
  ROUND_1_COMPLETED: "ROUND_1_COMPLETED",
  ROUND_1_SHORTLISTED: "ROUND_1_SHORTLISTED",
  ROUND_2_SCHEDULED: "ROUND_2_SCHEDULED",
  ROUND_2_COMPLETED: "ROUND_2_COMPLETED",
  FINAL_PANEL_SCHEDULED: "FINAL_PANEL_SCHEDULED",
  FINAL_PANEL_COMPLETED: "FINAL_PANEL_COMPLETED",
  SELECTED: "SELECTED",
} as const;

interface QuestionSeed {
  category: "CSE_FUNDAMENTALS" | "AI_ML_BASICS" | "DSA" | "BAR_RAISER";
  difficulty: "EASY" | "MEDIUM" | "HARD";
  marks: number;
  text: string;
  explanation?: string;
  options: { text: string; isCorrect: boolean }[];
}

// 4 question sets x ~7 questions each.
const QUESTION_BANK: QuestionSeed[][] = [
  [
    {
      category: "CSE_FUNDAMENTALS",
      difficulty: "EASY",
      marks: 1,
      text: "Which OSI layer is responsible for end-to-end delivery and reliability via TCP?",
      options: [
        { text: "Network layer", isCorrect: false },
        { text: "Transport layer", isCorrect: true },
        { text: "Session layer", isCorrect: false },
        { text: "Data link layer", isCorrect: false },
      ],
      explanation: "TCP operates at the transport layer (Layer 4).",
    },
    {
      category: "CSE_FUNDAMENTALS",
      difficulty: "MEDIUM",
      marks: 2,
      text: "In a typical OS, which scheduling algorithm minimises average waiting time when burst times are known?",
      options: [
        { text: "Round Robin", isCorrect: false },
        { text: "First-Come-First-Served", isCorrect: false },
        { text: "Shortest Job First", isCorrect: true },
        { text: "Priority (with aging)", isCorrect: false },
      ],
    },
    {
      category: "AI_ML_BASICS",
      difficulty: "EASY",
      marks: 1,
      text: "Which of the following is a supervised learning task?",
      options: [
        { text: "K-Means clustering", isCorrect: false },
        { text: "Spam classification", isCorrect: true },
        { text: "Principal Component Analysis", isCorrect: false },
        { text: "Topic modelling with LDA", isCorrect: false },
      ],
    },
    {
      category: "AI_ML_BASICS",
      difficulty: "MEDIUM",
      marks: 2,
      text: "What does 'overfitting' typically indicate?",
      options: [
        { text: "Train and test errors are both high", isCorrect: false },
        { text: "Train error is low and test error is high", isCorrect: true },
        { text: "Train error is high but test error is low", isCorrect: false },
        { text: "Errors are equal across train and test", isCorrect: false },
      ],
    },
    {
      category: "DSA",
      difficulty: "EASY",
      marks: 1,
      text: "What is the time complexity of binary search on a sorted array of n elements?",
      options: [
        { text: "O(n)", isCorrect: false },
        { text: "O(log n)", isCorrect: true },
        { text: "O(n log n)", isCorrect: false },
        { text: "O(1)", isCorrect: false },
      ],
    },
    {
      category: "DSA",
      difficulty: "HARD",
      marks: 3,
      text: "Which data structure best supports O(1) average-time insert, delete, and contains?",
      options: [
        { text: "Balanced BST", isCorrect: false },
        { text: "Hash table", isCorrect: true },
        { text: "Heap", isCorrect: false },
        { text: "Sorted array", isCorrect: false },
      ],
    },
    {
      category: "BAR_RAISER",
      difficulty: "MEDIUM",
      marks: 2,
      text: "You ship a feature and a teammate spots a regression in production. What's the best first action?",
      options: [
        { text: "Argue it's not your responsibility", isCorrect: false },
        { text: "Acknowledge, mitigate (rollback/feature flag), then post-mortem", isCorrect: true },
        { text: "Wait for the next release window", isCorrect: false },
        { text: "Quietly hotfix without telling anyone", isCorrect: false },
      ],
    },
  ],
  [
    {
      category: "CSE_FUNDAMENTALS",
      difficulty: "EASY",
      marks: 1,
      text: "Which database property guarantees that a transaction's effects survive a crash after commit?",
      options: [
        { text: "Atomicity", isCorrect: false },
        { text: "Consistency", isCorrect: false },
        { text: "Isolation", isCorrect: false },
        { text: "Durability", isCorrect: true },
      ],
    },
    {
      category: "CSE_FUNDAMENTALS",
      difficulty: "MEDIUM",
      marks: 2,
      text: "What's the main reason HTTPS is preferred over HTTP for sensitive data?",
      options: [
        { text: "Higher throughput", isCorrect: false },
        { text: "Encryption and integrity via TLS", isCorrect: true },
        { text: "It uses UDP", isCorrect: false },
        { text: "It compresses payloads", isCorrect: false },
      ],
    },
    {
      category: "AI_ML_BASICS",
      difficulty: "EASY",
      marks: 1,
      text: "Which metric is best for evaluating a heavily imbalanced binary classifier?",
      options: [
        { text: "Accuracy", isCorrect: false },
        { text: "F1 score", isCorrect: true },
        { text: "Mean squared error", isCorrect: false },
        { text: "R-squared", isCorrect: false },
      ],
    },
    {
      category: "AI_ML_BASICS",
      difficulty: "MEDIUM",
      marks: 2,
      text: "Which technique reduces overfitting by penalising large weights?",
      options: [
        { text: "Data shuffling", isCorrect: false },
        { text: "L2 regularisation", isCorrect: true },
        { text: "Increasing learning rate", isCorrect: false },
        { text: "Removing validation set", isCorrect: false },
      ],
    },
    {
      category: "DSA",
      difficulty: "MEDIUM",
      marks: 2,
      text: "Which traversal of a BST yields elements in ascending order?",
      options: [
        { text: "Pre-order", isCorrect: false },
        { text: "In-order", isCorrect: true },
        { text: "Post-order", isCorrect: false },
        { text: "Level-order", isCorrect: false },
      ],
    },
    {
      category: "DSA",
      difficulty: "HARD",
      marks: 3,
      text: "Which algorithm finds shortest paths from a single source on a graph with non-negative weights?",
      options: [
        { text: "Bellman-Ford", isCorrect: false },
        { text: "Floyd-Warshall", isCorrect: false },
        { text: "Dijkstra", isCorrect: true },
        { text: "Kruskal", isCorrect: false },
      ],
    },
    {
      category: "BAR_RAISER",
      difficulty: "MEDIUM",
      marks: 2,
      text: "An ambiguous spec lands on your desk. What's the most ownership-driven first step?",
      options: [
        { text: "Wait for someone to clarify", isCorrect: false },
        { text: "Write a brief, list assumptions, and propose options", isCorrect: true },
        { text: "Implement what you think is right and ship", isCorrect: false },
        { text: "Reassign it to your manager", isCorrect: false },
      ],
    },
  ],
  [
    {
      category: "CSE_FUNDAMENTALS",
      difficulty: "EASY",
      marks: 1,
      text: "Which HTTP status code indicates that a resource was created successfully?",
      options: [
        { text: "200", isCorrect: false },
        { text: "201", isCorrect: true },
        { text: "204", isCorrect: false },
        { text: "301", isCorrect: false },
      ],
    },
    {
      category: "CSE_FUNDAMENTALS",
      difficulty: "MEDIUM",
      marks: 2,
      text: "Process A and B share memory. Which primitive is best to coordinate access without busy-waiting?",
      options: [
        { text: "Spinlock", isCorrect: false },
        { text: "Semaphore", isCorrect: true },
        { text: "Atomic counter", isCorrect: false },
        { text: "Pipe", isCorrect: false },
      ],
    },
    {
      category: "AI_ML_BASICS",
      difficulty: "EASY",
      marks: 1,
      text: "Which of these is NOT a typical step in an ML pipeline?",
      options: [
        { text: "Data collection", isCorrect: false },
        { text: "Feature engineering", isCorrect: false },
        { text: "Manual binary search", isCorrect: true },
        { text: "Model evaluation", isCorrect: false },
      ],
    },
    {
      category: "AI_ML_BASICS",
      difficulty: "MEDIUM",
      marks: 2,
      text: "An LLM hallucinates a non-existent function name. What's a sensible mitigation?",
      options: [
        { text: "Train longer with the same data", isCorrect: false },
        { text: "Use grounded retrieval and tool calling", isCorrect: true },
        { text: "Lower the temperature to 0 always", isCorrect: false },
        { text: "Disable evaluation", isCorrect: false },
      ],
    },
    {
      category: "DSA",
      difficulty: "EASY",
      marks: 1,
      text: "Which structure provides FIFO semantics?",
      options: [
        { text: "Stack", isCorrect: false },
        { text: "Queue", isCorrect: true },
        { text: "Heap", isCorrect: false },
        { text: "Tree", isCorrect: false },
      ],
    },
    {
      category: "DSA",
      difficulty: "MEDIUM",
      marks: 2,
      text: "Given an unsorted array of n integers, what is the best worst-case complexity to find the median?",
      options: [
        { text: "O(n^2)", isCorrect: false },
        { text: "O(n log n)", isCorrect: false },
        { text: "O(n)", isCorrect: true },
        { text: "O(log n)", isCorrect: false },
      ],
      explanation: "Median-of-medians achieves O(n) worst case.",
    },
    {
      category: "BAR_RAISER",
      difficulty: "HARD",
      marks: 3,
      text: "You disagree with a senior engineer's design. What's the best path forward?",
      options: [
        { text: "Stay silent and follow along", isCorrect: false },
        { text: "Discuss politely with concrete trade-offs and prototypes", isCorrect: true },
        { text: "Escalate to skip-level immediately", isCorrect: false },
        { text: "Implement your preferred design quietly", isCorrect: false },
      ],
    },
  ],
  [
    {
      category: "CSE_FUNDAMENTALS",
      difficulty: "EASY",
      marks: 1,
      text: "What's the primary purpose of an index in a relational database?",
      options: [
        { text: "Encrypt data", isCorrect: false },
        { text: "Speed up read queries", isCorrect: true },
        { text: "Reduce disk usage", isCorrect: false },
        { text: "Replace foreign keys", isCorrect: false },
      ],
    },
    {
      category: "CSE_FUNDAMENTALS",
      difficulty: "MEDIUM",
      marks: 2,
      text: "When designing a REST API, which method is idempotent?",
      options: [
        { text: "POST", isCorrect: false },
        { text: "PUT", isCorrect: true },
        { text: "PATCH (in general)", isCorrect: false },
        { text: "CONNECT", isCorrect: false },
      ],
    },
    {
      category: "AI_ML_BASICS",
      difficulty: "EASY",
      marks: 1,
      text: "What does 'gradient descent' do?",
      options: [
        { text: "Maximises training loss", isCorrect: false },
        { text: "Iteratively updates weights to reduce loss", isCorrect: true },
        { text: "Prunes trees in a random forest", isCorrect: false },
        { text: "Replaces an optimiser at inference time", isCorrect: false },
      ],
    },
    {
      category: "AI_ML_BASICS",
      difficulty: "MEDIUM",
      marks: 2,
      text: "Why split data into train/validation/test sets?",
      options: [
        { text: "To make training faster", isCorrect: false },
        { text: "To pick hyperparameters and report unbiased final performance", isCorrect: true },
        { text: "To reduce model size", isCorrect: false },
        { text: "To remove duplicates", isCorrect: false },
      ],
    },
    {
      category: "DSA",
      difficulty: "MEDIUM",
      marks: 2,
      text: "Which approach is most suitable for finding all pairs (i, j) with sum K in an array?",
      options: [
        { text: "Two nested loops in O(n^2)", isCorrect: false },
        { text: "Sort + two pointers OR hash set in O(n)", isCorrect: true },
        { text: "Recursion with memoization", isCorrect: false },
        { text: "DFS on a graph", isCorrect: false },
      ],
    },
    {
      category: "DSA",
      difficulty: "HARD",
      marks: 3,
      text: "What's the time complexity of computing the n-th Fibonacci number with naive recursion?",
      options: [
        { text: "O(n)", isCorrect: false },
        { text: "O(log n)", isCorrect: false },
        { text: "Exponential, ~O(phi^n)", isCorrect: true },
        { text: "O(n log n)", isCorrect: false },
      ],
    },
    {
      category: "BAR_RAISER",
      difficulty: "MEDIUM",
      marks: 2,
      text: "Halfway through your task, you realize the approach won't scale. What's most aligned with a learning mindset?",
      options: [
        { text: "Push through to avoid looking bad", isCorrect: false },
        { text: "Step back, document trade-offs, and propose a redesign with stakeholders", isCorrect: true },
        { text: "Drop the task silently", isCorrect: false },
        { text: "Blame the spec", isCorrect: false },
      ],
    },
  ],
];

const SET_NAMES = [
  "Set A — General",
  "Set B — Systems & Data",
  "Set C — Algorithms & AI",
  "Set D — Mixed",
];

interface CandidateSeed {
  fullName: string;
  email: string;
  phone: string;
  college: string;
  degree: string;
  graduationYear: number;
  skills: string;
  projects: string;
  whyInternship: string;
  status: keyof typeof STATUSES;
  testSetIndex: number; // 0..3
  // For non-applied candidates: rough percent correct on assigned questions.
  scoreRate?: number;
}

const CANDIDATES: CandidateSeed[] = [
  {
    fullName: "Aarav Mehta",
    email: "aarav@example.com",
    phone: "+91-9000000001",
    college: "IIT Bombay",
    degree: "B.Tech CSE",
    graduationYear: 2027,
    skills: "Python, PyTorch, Linux, C++",
    projects: "Built a small transformer for code completion; contributed to open-source CLI tools.",
    whyInternship:
      "I want to ship real products with senior engineers and learn how systems are designed at scale.",
    status: "SELECTED",
    testSetIndex: 0,
    scoreRate: 0.95,
  },
  {
    fullName: "Diya Sharma",
    email: "diya@example.com",
    phone: "+91-9000000002",
    college: "BITS Pilani",
    degree: "B.E. ECE",
    graduationYear: 2027,
    skills: "JavaScript, React, Node.js, SQL",
    projects:
      "Hackathon winner with a maps-based volunteering app; built a small LLM chat UI on Next.js.",
    whyInternship: "I love building product UI with real users and want mentorship from senior PMs and ICs.",
    status: "FINAL_PANEL_COMPLETED",
    testSetIndex: 1,
    scoreRate: 0.85,
  },
  {
    fullName: "Kabir Singh",
    email: "kabir@example.com",
    phone: "+91-9000000003",
    college: "NIT Trichy",
    degree: "B.Tech CSE",
    graduationYear: 2026,
    skills: "Go, Kubernetes, Postgres",
    projects: "Backend for a hostel mess app; built a small CDN log analyser.",
    whyInternship: "I want exposure to production reliability problems on real infrastructure.",
    status: "ROUND_2_COMPLETED",
    testSetIndex: 2,
    scoreRate: 0.78,
  },
  {
    fullName: "Ishita Verma",
    email: "ishita@example.com",
    phone: "+91-9000000004",
    college: "IIIT Hyderabad",
    degree: "M.Tech CS",
    graduationYear: 2026,
    skills: "Java, Spring, AWS, Kafka",
    projects: "Streaming pipeline for telemetry data; ML feature store internship at a startup.",
    whyInternship:
      "I want to focus on backend infra and learn how mid-stage product teams operate.",
    status: "ROUND_2_SCHEDULED",
    testSetIndex: 3,
    scoreRate: 0.72,
  },
  {
    fullName: "Rohan Iyer",
    email: "rohan@example.com",
    phone: "+91-9000000005",
    college: "VIT Vellore",
    degree: "B.Tech CSE",
    graduationYear: 2027,
    skills: "Python, Django, MongoDB, Docker",
    projects: "Productivity tracker app; CV-based attendance prototype.",
    whyInternship:
      "I want to learn how full-stack teams plan, ship and iterate on real customers.",
    status: "ROUND_1_SHORTLISTED",
    testSetIndex: 0,
    scoreRate: 0.7,
  },
  {
    fullName: "Sneha Kapoor",
    email: "sneha@example.com",
    phone: "+91-9000000006",
    college: "Delhi Technological University",
    degree: "B.Tech IT",
    graduationYear: 2027,
    skills: "TypeScript, GraphQL, Tailwind, Prisma",
    projects: "Personal finance tracker SaaS; college club website rewrite.",
    whyInternship:
      "I want to deepen my product engineering skills and learn from a high bar.",
    status: "ROUND_1_COMPLETED",
    testSetIndex: 1,
    scoreRate: 0.55,
  },
  {
    fullName: "Aryan Gupta",
    email: "aryan@example.com",
    phone: "+91-9000000007",
    college: "Manipal Institute of Technology",
    degree: "B.Tech CSE",
    graduationYear: 2027,
    skills: "C++, OS, Networking",
    projects: "Toy compiler in C++; networking project simulating TCP retransmissions.",
    whyInternship: "I am passionate about systems engineering and want exposure to real workloads.",
    status: "ROUND_1_COMPLETED",
    testSetIndex: 2,
    scoreRate: 0.4,
  },
  {
    fullName: "Maya Joshi",
    email: "maya@example.com",
    phone: "+91-9000000008",
    college: "PES University",
    degree: "B.Tech CSE",
    graduationYear: 2027,
    skills: "Python, Pandas, scikit-learn",
    projects: "Air quality time-series forecasting; small recommender system project.",
    whyInternship: "I want hands-on data science experience on a real problem.",
    status: "ROUND_1_ASSIGNED",
    testSetIndex: 3,
  },
  {
    fullName: "Vihan Reddy",
    email: "vihan@example.com",
    phone: "+91-9000000009",
    college: "BITS Hyderabad",
    degree: "B.E. CSE",
    graduationYear: 2027,
    skills: "Rust, WASM, Linux",
    projects: "WASM-based image editor; networking utilities in Rust.",
    whyInternship: "I want to learn Rust at a production scale.",
    status: "APPLIED",
    testSetIndex: 0,
  },
  {
    fullName: "Anika Bose",
    email: "anika@example.com",
    phone: "+91-9000000010",
    college: "Jadavpur University",
    degree: "B.E. IT",
    graduationYear: 2027,
    skills: "Python, FastAPI, PostgreSQL",
    projects: "Open-source contribution to a community CMS; small RAG demo.",
    whyInternship: "I want to ship product features used by real users.",
    status: "APPLIED",
    testSetIndex: 1,
  },
];

async function main() {
  console.log("Resetting tables...");
  await prisma.candidateStatusHistory.deleteMany();
  await prisma.evaluatorAssignment.deleteMany();
  await prisma.finalPanelEvaluation.deleteMany();
  await prisma.evaluationRound2.deleteMany();
  await prisma.candidateAnswer.deleteMany();
  await prisma.round1Result.deleteMany();
  await prisma.candidateTestAssignment.deleteMany();
  await prisma.candidateProfile.deleteMany();
  await prisma.user.deleteMany();
  await prisma.answerOption.deleteMany();
  await prisma.question.deleteMany();
  await prisma.questionSet.deleteMany();
  await prisma.appConfig.deleteMany();

  await prisma.appConfig.create({
    data: { id: "singleton", round1CutoffPct: 60, shortlistTopN: 15 },
  });

  console.log("Creating admin and evaluators...");
  const passwordHash = await bcrypt.hash("Password123!", 10);
  const admin = await prisma.user.create({
    data: {
      email: "admin@example.com",
      fullName: "Hiring Admin",
      role: ROLES.ADMIN,
      passwordHash,
    },
  });

  const techEvaluator = await prisma.user.create({
    data: {
      email: "tech@example.com",
      fullName: "Priya Nair",
      role: ROLES.EVALUATOR,
      evaluatorRole: "TECHNICAL",
      passwordHash,
    },
  });
  const managerEvaluator = await prisma.user.create({
    data: {
      email: "manager@example.com",
      fullName: "Rahul Khanna",
      role: ROLES.EVALUATOR,
      evaluatorRole: "MANAGER",
      passwordHash,
    },
  });
  const panelEvaluator = await prisma.user.create({
    data: {
      email: "panel@example.com",
      fullName: "Neha Iyer",
      role: ROLES.EVALUATOR,
      evaluatorRole: "PANEL",
      passwordHash,
    },
  });

  console.log("Creating question sets and questions...");
  const questionSetIds: string[] = [];
  for (let i = 0; i < SET_NAMES.length; i++) {
    const set = await prisma.questionSet.create({
      data: {
        name: SET_NAMES[i],
        description: `Round 1 ${SET_NAMES[i]}`,
        durationMin: 20,
        isActive: true,
      },
    });
    questionSetIds.push(set.id);
    for (let j = 0; j < QUESTION_BANK[i].length; j++) {
      const q = QUESTION_BANK[i][j];
      await prisma.question.create({
        data: {
          questionSetId: set.id,
          category: q.category,
          difficulty: q.difficulty,
          marks: q.marks,
          text: q.text,
          explanation: q.explanation ?? null,
          order: j,
          options: {
            create: q.options.map((o, idx) => ({
              text: o.text,
              isCorrect: o.isCorrect,
              order: idx,
            })),
          },
        },
      });
    }
  }

  console.log("Creating candidates...");
  const profiles: { id: string; userId: string; status: string; testSetIndex: number; scoreRate?: number }[] =
    [];
  for (const c of CANDIDATES) {
    const user = await prisma.user.create({
      data: {
        email: c.email,
        fullName: c.fullName,
        role: ROLES.CANDIDATE,
        passwordHash,
        candidateProfile: {
          create: {
            phone: c.phone,
            college: c.college,
            degree: c.degree,
            graduationYear: c.graduationYear,
            skills: c.skills,
            projects: c.projects,
            whyInternship: c.whyInternship,
            status: STATUSES.APPLIED,
            statusHistory: {
              create: { fromStatus: null, toStatus: STATUSES.APPLIED, note: "Seeded" },
            },
          },
        },
      },
      include: { candidateProfile: true },
    });
    profiles.push({
      id: user.candidateProfile!.id,
      userId: user.id,
      status: c.status,
      testSetIndex: c.testSetIndex,
      scoreRate: c.scoreRate,
    });
  }

  console.log("Assigning Round 1 tests and submitting answers...");
  for (let i = 0; i < profiles.length; i++) {
    const p = profiles[i];
    const c = CANDIDATES[i];
    const setId = questionSetIds[p.testSetIndex];
    const questions = await prisma.question.findMany({
      where: { questionSetId: setId },
      include: { options: true },
      orderBy: { order: "asc" },
    });

    const assignment = await prisma.candidateTestAssignment.create({
      data: {
        candidateId: p.id,
        questionSetId: setId,
        startedAt: c.status === "APPLIED" ? null : new Date(),
        submittedAt:
          c.status !== "APPLIED" && c.status !== "ROUND_1_ASSIGNED"
            ? new Date()
            : null,
      },
    });

    if (c.status !== "APPLIED" && c.status !== "ROUND_1_ASSIGNED") {
      const rate = p.scoreRate ?? 0.5;
      let totalMarks = 0;
      let scoredMarks = 0;
      const breakdown: Record<string, { scored: number; total: number }> = {};

      for (let qi = 0; qi < questions.length; qi++) {
        const q = questions[qi];
        const correct = q.options.find((o) => o.isCorrect)!;
        const wrong = q.options.find((o) => !o.isCorrect) ?? correct;
        // Deterministic scoring: pick correct for the first floor(rate*N) questions.
        const shouldGetRight = qi < Math.round(rate * questions.length);
        const selected = shouldGetRight ? correct : wrong;
        const isCorrect = shouldGetRight;
        await prisma.candidateAnswer.create({
          data: {
            assignmentId: assignment.id,
            questionId: q.id,
            selectedOptionId: selected.id,
            isCorrect,
            marksAwarded: isCorrect ? q.marks : 0,
          },
        });
        totalMarks += q.marks;
        if (isCorrect) scoredMarks += q.marks;
        if (!breakdown[q.category])
          breakdown[q.category] = { scored: 0, total: 0 };
        breakdown[q.category].total += q.marks;
        if (isCorrect) breakdown[q.category].scored += q.marks;
      }

      const percentage = Math.round((scoredMarks / totalMarks) * 10000) / 100;
      await prisma.round1Result.create({
        data: {
          assignmentId: assignment.id,
          candidateId: p.id,
          totalMarks,
          scoredMarks,
          percentage,
          categoryBreakdown: JSON.stringify(
            (
              Object.keys(breakdown) as ("CSE_FUNDAMENTALS" | "AI_ML_BASICS" | "DSA" | "BAR_RAISER")[]
            ).map((category) => ({
              category,
              scored: breakdown[category].scored,
              total: breakdown[category].total,
            }))
          ),
          passed: percentage >= 60,
          shortlisted: false,
        },
      });
    }
  }

  // Recompute ranks
  const all = await prisma.round1Result.findMany({
    orderBy: [{ percentage: "desc" }, { scoredMarks: "desc" }],
  });
  for (let idx = 0; idx < all.length; idx++) {
    await prisma.round1Result.update({
      where: { id: all[idx].id },
      data: {
        rank: idx + 1,
        shortlisted: idx < 5 && all[idx].percentage >= 60,
      },
    });
  }

  console.log("Walking candidates through their workflow...");
  for (let i = 0; i < profiles.length; i++) {
    const p = profiles[i];
    const c = CANDIDATES[i];
    const path: string[] = [];

    if (c.status === "APPLIED") continue;
    path.push("ROUND_1_ASSIGNED");
    if (c.status === "ROUND_1_ASSIGNED") {
      await advance(p.id, path);
      continue;
    }
    path.push("ROUND_1_COMPLETED");
    if (c.status === "ROUND_1_COMPLETED") {
      await advance(p.id, path);
      continue;
    }
    path.push("ROUND_1_SHORTLISTED");
    if (c.status === "ROUND_1_SHORTLISTED") {
      await advance(p.id, path);
      continue;
    }
    path.push("ROUND_2_SCHEDULED");
    if (c.status === "ROUND_2_SCHEDULED") {
      await advance(p.id, path);
      // Assign tech + manager evaluators.
      await prisma.evaluatorAssignment.createMany({
        data: [
          { candidateId: p.id, evaluatorId: techEvaluator.id, round: "ROUND_2" },
          { candidateId: p.id, evaluatorId: managerEvaluator.id, round: "ROUND_2" },
        ],
      });
      continue;
    }
    path.push("ROUND_2_COMPLETED");
    if (c.status === "ROUND_2_COMPLETED") {
      await advance(p.id, path);
      await prisma.evaluatorAssignment.createMany({
        data: [
          { candidateId: p.id, evaluatorId: techEvaluator.id, round: "ROUND_2" },
          { candidateId: p.id, evaluatorId: managerEvaluator.id, round: "ROUND_2" },
        ],
      });
      await prisma.evaluationRound2.create({
        data: round2Payload(p.id, techEvaluator.id, "TECHNICAL", 4, "HIRE", "Solid DSA, communicates trade-offs."),
      });
      await prisma.evaluationRound2.create({
        data: round2Payload(p.id, managerEvaluator.id, "MANAGER", 4, "HIRE", "Owns problems, asks good questions."),
      });
      continue;
    }
    path.push("FINAL_PANEL_SCHEDULED");
    if (c.status === "FINAL_PANEL_SCHEDULED") {
      await advance(p.id, path);
      continue;
    }
    path.push("FINAL_PANEL_COMPLETED");
    if (c.status === "FINAL_PANEL_COMPLETED") {
      await advance(p.id, path);
      // Add round 2 evals + assigned evaluators
      await prisma.evaluatorAssignment.createMany({
        data: [
          { candidateId: p.id, evaluatorId: techEvaluator.id, round: "ROUND_2" },
          { candidateId: p.id, evaluatorId: managerEvaluator.id, round: "ROUND_2" },
          { candidateId: p.id, evaluatorId: panelEvaluator.id, round: "FINAL_PANEL" },
        ],
      });
      await prisma.evaluationRound2.create({
        data: round2Payload(p.id, techEvaluator.id, "TECHNICAL", 5, "STRONG_HIRE", "Top DSA among the cohort."),
      });
      await prisma.evaluationRound2.create({
        data: round2Payload(p.id, managerEvaluator.id, "MANAGER", 4, "HIRE", "Strong ownership signal."),
      });
      await prisma.finalPanelEvaluation.create({
        data: finalPayload(p.id, panelEvaluator.id, 4, "HIRE", "Confident, mature, clear motivation."),
      });
      continue;
    }
    if (c.status === "SELECTED") {
      path.push("SELECTED");
      await advance(p.id, path);
      await prisma.evaluatorAssignment.createMany({
        data: [
          { candidateId: p.id, evaluatorId: techEvaluator.id, round: "ROUND_2" },
          { candidateId: p.id, evaluatorId: managerEvaluator.id, round: "ROUND_2" },
          { candidateId: p.id, evaluatorId: panelEvaluator.id, round: "FINAL_PANEL" },
        ],
      });
      await prisma.evaluationRound2.create({
        data: round2Payload(p.id, techEvaluator.id, "TECHNICAL", 5, "STRONG_HIRE", "Excellent."),
      });
      await prisma.evaluationRound2.create({
        data: round2Payload(p.id, managerEvaluator.id, "MANAGER", 5, "STRONG_HIRE", "Hire fast."),
      });
      await prisma.finalPanelEvaluation.create({
        data: finalPayload(p.id, panelEvaluator.id, 5, "HIRE", "Strong all around."),
      });
    }
  }

  console.log("Done. Login credentials:");
  console.log(`  Admin:     admin@example.com / Password123!`);
  console.log(`  Tech IC:   tech@example.com / Password123!`);
  console.log(`  Manager:   manager@example.com / Password123!`);
  console.log(`  Panel:     panel@example.com / Password123!`);
  console.log(`  Candidate: aarav@example.com / Password123!  (and more)`);
}

async function advance(candidateId: string, path: string[]) {
  const profile = await prisma.candidateProfile.findUnique({
    where: { id: candidateId },
  });
  if (!profile) return;
  let current = profile.status;
  for (const next of path) {
    if (current === next) continue;
    await prisma.candidateProfile.update({
      where: { id: candidateId },
      data: { status: next },
    });
    await prisma.candidateStatusHistory.create({
      data: {
        candidateId,
        fromStatus: current,
        toStatus: next,
        note: "Seeded transition",
      },
    });
    current = next;
  }
}

function round2Payload(
  candidateId: string,
  evaluatorId: string,
  evaluatorRole: string,
  base: number,
  recommendation: string,
  notes: string
) {
  return {
    candidateId,
    evaluatorId,
    evaluatorRole,
    dsaRating: base,
    designThinkingRating: Math.max(1, base - 1),
    resumeRating: base,
    communicationRating: base,
    ownershipRating: base,
    collaborationRating: Math.max(1, base - 1),
    learningMindsetRating: base,
    teamFitRating: base,
    recommendation,
    notes,
  };
}

function finalPayload(
  candidateId: string,
  evaluatorId: string,
  base: number,
  finalDecision: string,
  notes: string
) {
  return {
    candidateId,
    evaluatorId,
    companyAwarenessRating: base,
    motivationRating: base,
    brandAlignmentRating: base,
    professionalismRating: base,
    communicationConfidenceRating: base,
    finalSuitabilityRating: base,
    finalDecision,
    notes,
  };
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
