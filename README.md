# AdaptiLearn

> *"Instead of making every student adapt to the same learning method, the learning method adapts to each student."*

**AdaptiLearn** is an interactive, frontend-only adaptive learning prototype tailored for the **Bachelor of Computer Applications (BCA — R23 Curriculum)** at **JIS University, Agarpara, Kolkata**.

> **Prototype Disclaimer:** This application runs entirely in the browser using deterministic mock data, simulated token streaming, a client-side sandboxed code previewer, and `localStorage` persistence. It does **not** connect to a real LLM, vector database, ML training backend, or live compiler.

---

## Features

### Role-Based Navigation
Switch between **Student** and **Teacher** views directly from the top bar. Both roles have separate sidebars driven from a single config (`src/config/navigation.ts`), distinct branding subtitles, persistent `localStorage` state, route guards (`RoleGuard`), legacy `/evaluation` redirects, and accessible `aria-current="page"` navigation.

### Student Workspace
- **Dashboard (`/`)**: Overall mastery KPIs, active subjects, weakest topic alert, study streak, SM-2 "Due Today" card, Faculty Notices synced from the Teacher Console, topic-wise mastery bar chart & clickable unit heatmap (`Mastered >=75%`, `Developing 45–74%`, `Gap <45%`), and priority-ranked next-action cards using a transparent formula:
  ```text
  Priority = ((100 - mastery) / 100) * creditWeight * examUrgency * 100 + prereqBonus
  ```
- **Syllabus & Material Hub (`/syllabus`)**: Parsed JIS University R23 BCA subjects & modules across Semesters 1–8 with `Indexed` / `Planned` coverage badges, 8-semester coverage summary table, client-side drag-and-drop uploader (`PDF`, `PPTX`, `DOCX`, `TXT`, `MD`, max 25 MB) with simulated multi-stage ingestion (`parsing -> chunking -> embedding -> indexed`), and an extracted citations drawer.
- **Grounded AI Tutor (`/tutor`)**: Split-view workspace with a filterable syllabus/page citation drawer (all 8 semesters with coverage tags + clickable `p. XX` chips) and simulated streaming chat with inline source badges, explanation-depth modes (`Simple Analogy`, `Exam Summary`, `Deep Technical`), feedback loop (`Helpful`/`Not helpful` + `Too easy`/`Too hard` auto-adjusting depth with Undo), embedded **mock sandboxed C/Java Edit & Run** snippets, and interactive SVG diagrams:
  - **AVL Tree LR Double Rotation** (step-by-step)
  - **ER Model** (`STUDENT`, `ENROLLS`, `COURSE`, weak entity `LAB_SLOT`)
  - **CIDR Subnetting Visualizer** (`/24`–`/30` slider with live usable-host formula)
- **Adaptive Quiz & Timed Mock Tests (`/quiz`)**:
  - **Adaptive Drill**: MCQ (with per-distractor feedback), Short-Answer (keyword rubric check), and Descriptive (rubric self-check + model answer). Live difficulty steps up after a 2-answer streak or drops with a scaffolded hint on a miss.
  - **Mock Test (Timed)**: Past-paper-style Sem 4 questions (`YCA4001`, `YCA4002`, `YCA4003`, `YMT4001`) with countdown timer, question navigator, flag-for-review, auto-submit on timeout, and **"Explain with Tutor"** buttons on wrong answers.
- **Spaced Review (`/review`)**: SM-2 flashcard scheduler (`Again` / `Hard` / `Good` / `Easy`) with live interval previews, ease factor updates, overdue/due filtering, and a sidebar due-count badge.
- **Study Planner (`/planner`)**: Editable exam dates per subject driving a 7-day weighted study plan (extra time for low-mastery topics and earlier exams), session completion checkboxes, and a Today reminders panel with optional Browser Notification API test.
- **Knowledge Tracing & Analytics (`/analytics`)**: Simulated **BKT vs. DKT** mastery trajectories against a `0.75` threshold, live Tutor Feedback Loop summary, prerequisite gap graph, and spaced-repetition queue.

### Teacher Console (`/teacher/*`)
- **Class Overview (`/teacher`)**: Class average mastery, at-risk student count, weekly engagement, upcoming exams, 8-week mastery trend chart, priority struggling topics, and recent notices.
- **Students (`/teacher/students`)**: Searchable, sortable table of 30 mock students (`Name`, `Roll No.`, `Mastery`, `Streak`, `Risk Level`) with a slide-over detail drawer showing subject mastery, weak topics, quiz history, and recent tutor questions.
- **Weak Topic Heatmap (`/teacher/heatmap`)**: Class-wide struggling topics bar chart + `Students x Units` color-coded heatmap matrix.
- **Course Materials (`/teacher/materials`)**: Mock upload metadata form (`Indexing...` -> `Indexed`), uploaded pack list, and 8-semester coverage table.
- **Question Bank & Assignments (`/teacher/assignments`)**: Create topic/difficulty quiz assignments targeting the whole class or selected students, with completion progress tracking.
- **Announcements (`/teacher/announcements`)**: Post, pin, and delete notices/exam reminders synced live onto the Student Dashboard.
- **Tutor Insights (`/teacher/tutor-insights`)**: Most-asked questions, aggregated feedback ratings (merging mock cohort counts with live Student `/tutor` votes), and flagged answer review queue (`Approve` / `Mark Revised`).
- **Evaluation Metrics (`/teacher/evaluation`)**: Clearly labelled synthetic pilot metrics (pre/post quiz gain, Hit Rate@k curve, citation correctness %, user ratings), Methodology note, and a working local observation logger.
- **Export Reports (`/teacher/reports`)**: Real client-side CSV downloads (student roster & risk summary, 30x8 heatmap matrix) plus mock PDF report export actions.

---

## Tech Stack

- **React 18** + **TypeScript** (`strict: true`)
- **Vite 6**
- **Tailwind CSS v4** (`@tailwindcss/vite`)
- **React Router DOM v6**
- **Recharts** (bar/line charts)
- **Lucide React** (icons)

---

## Project Structure

```text
src/
├── config/
│   └── navigation.ts          # Central role-based sidebar & branding config
├── context/
│   └── AppContext.tsx         # localStorage-backed state & mock workflows
├── data/
│   ├── bcaSyllabus.ts         # Combined R23 curriculum + custom paste parser
│   ├── syllabusSem1to3.ts     # Parsed Sem 1–3 courses, COs, modules, PDF pages
│   ├── syllabusSem4to6.ts     # Parsed Sem 4–6 courses, COs, modules, PDF pages
│   ├── syllabusSem7to8.ts     # Overview-table entries for Sem 7–8
│   ├── profiles.ts            # Beginner / Struggling / Exam-Ready profiles & KT curves
│   ├── citations.ts           # Grounded citation chunks & pre-loaded materials
│   ├── flashcards.ts          # SM-2 scheduler & seeded BCA flashcards
│   ├── quizBank.ts            # Adaptive quiz items (MCQ, Short-Answer, Descriptive)
│   ├── mockTestBank.ts        # Timed Sem 4 past-paper MCQ set
│   ├── teacherAndEval.ts      # Cohort heatmap topics & evaluation seed data
│   └── teacher/               # Teacher Console sections, 30 students, operations
├── components/
│   ├── Layout.tsx             # Role-aware shell, mobile drawer, role switcher
│   ├── CodeRunnerCard.tsx     # Simulated sandboxed C/Java Edit & Run card
│   ├── SyllabusDiagram.tsx    # Interactive SVG diagrams (AVL, ER, CIDR)
│   ├── MockTestRunner.tsx     # Timed past-paper engine with navigator & auto-submit
│   ├── RichText.tsx           # Safe JSX formatter (no dangerouslySetInnerHTML)
│   ├── SyllabusModal.tsx      # Pre-loaded BCA paste & custom line parser modal
│   └── AboutModal.tsx         # Project team & supervisor credits modal
├── pages/                     # Student routes + Evaluation page
│   └── teacher/               # Dedicated Teacher Console routes
├── types/index.ts             # Shared TypeScript interfaces
└── utils/                     # Priority formula, mock tutor, weekly planner
```

---

## Curriculum Data Notes

Data was parsed from the 101-page **JIS University R23 BCA Curriculum & Syllabus** PDF (Total Credit = 160):
- **Semesters 1–6**: Detailed course codes, LTP, credits, learning objectives, course outcomes, reference books, modules, and exact PDF page references.
- **Semesters 7–8**: Included from the curriculum overview table (pp. 8–9); detailed module sheets were not part of the PDF excerpt and are flagged accordingly in the UI.
- **Source PDF discrepancies** are preserved as inline `syllabusNote` callouts rather than hidden (e.g., `YMT3002` vs `YMT3001`, `YCA4103` vs `YCS4103`, `YBB6007` vs `YBB6001`, and duplicate Sem 6 codes `YCA601B`/`YCA601C`).

---

## Local Development

### Prerequisites
- Node.js 18+ and npm

### Setup & Run
```bash
git clone https://github.com/OmenSummon/AdaptiLearn.git
cd AdaptiLearn
npm install
npm run dev
```

Open `http://localhost:5173`.

### Production Build & Type-Check
```bash
npm run build
npm run typecheck
npm run preview
```

---

## Security Notes

- Zero `dangerouslySetInnerHTML`, `innerHTML`, or `eval()` usage across `src/`.
- Pasted syllabus text and file uploads are validated client-side (length limits, strict format parsing, allowed extensions, 25 MB max size).
- The C/Java **Edit & Run** widget is strictly a simulated client-side preview parser—no arbitrary code execution occurs.
- All state lives locally in `localStorage` under `adaptilearn_bca_state_v1` and can be cleared anytime via **Reset Demo Data**.

---

## Team Credits

**Department of CSE (BCA), JIS University, Agarpara, Kolkata**
- **Souparno Sarkar** — Team Leader
- **Ronit Roy**
- **Sayan Das**
- **Subhadip Paul**
- **Sayan Dey**
- **Supervisor:** Dr. Bidisha Bhabani
