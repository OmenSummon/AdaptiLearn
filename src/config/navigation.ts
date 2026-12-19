import type { LucideIcon } from 'lucide-react';
import {
  Activity,
  BarChart3,
  BookOpen,
  BrainCircuit,
  CalendarDays,
  ClipboardCheck,
  ClipboardList,
  Download,
  FolderOpen,
  Grid3x3,
  LayoutDashboard,
  Layers,
  Megaphone,
  MessageSquareWarning,
  Users,
} from 'lucide-react';
import type { UserRole } from '../types';

export interface NavItemConfig {
  id: string;
  label: string;
  to: string;
  icon: LucideIcon;
  end?: boolean;
  showDueBadge?: boolean;
}

export interface NavSectionConfig {
  id: string;
  title: string;
  items: NavItemConfig[];
}

export interface RoleNavigationConfig {
  role: UserRole;
  brandSubtitle: string;
  pageTitleSuffix: string;
  homePath: string;
  sections: NavSectionConfig[];
}

export const ROLE_NAVIGATION: Record<UserRole, RoleNavigationConfig> = {
  student: {
    role: 'student',
    brandSubtitle: 'JISU · BCA R23',
    pageTitleSuffix: 'AdaptiLearn · BCA, JIS University',
    homePath: '/',
    sections: [
      {
        id: 'learning-workspace',
        title: 'LEARNING WORKSPACE',
        items: [
          { id: 'dashboard', label: 'Dashboard', to: '/', icon: LayoutDashboard, end: true },
          { id: 'syllabus', label: 'Syllabus & Materials', to: '/syllabus', icon: BookOpen },
          { id: 'tutor', label: 'Grounded AI Tutor', to: '/tutor', icon: BrainCircuit },
          { id: 'quiz', label: 'Adaptive Quiz', to: '/quiz', icon: ClipboardCheck },
          { id: 'review', label: 'Spaced Review', to: '/review', icon: Layers, showDueBadge: true },
          { id: 'planner', label: 'Study Planner', to: '/planner', icon: CalendarDays },
          { id: 'analytics', label: 'Knowledge Tracing', to: '/analytics', icon: Activity },
        ],
      },
    ],
  },
  teacher: {
    role: 'teacher',
    brandSubtitle: 'Teacher Console',
    pageTitleSuffix: 'AdaptiLearn Teacher Console · JISU BCA',
    homePath: '/teacher',
    sections: [
      {
        id: 'teaching-workspace',
        title: 'TEACHING WORKSPACE',
        items: [
          { id: 'teacher-overview', label: 'Class Overview', to: '/teacher', icon: LayoutDashboard, end: true },
          { id: 'teacher-students', label: 'Students', to: '/teacher/students', icon: Users },
          { id: 'teacher-heatmap', label: 'Weak Topic Heatmap', to: '/teacher/heatmap', icon: Grid3x3 },
          { id: 'teacher-materials', label: 'Course Materials', to: '/teacher/materials', icon: FolderOpen },
          { id: 'teacher-assignments', label: 'Question Bank & Assignments', to: '/teacher/assignments', icon: ClipboardList },
          { id: 'teacher-announcements', label: 'Announcements', to: '/teacher/announcements', icon: Megaphone },
          { id: 'teacher-tutor-insights', label: 'Tutor Insights', to: '/teacher/tutor-insights', icon: MessageSquareWarning },
        ],
      },
      {
        id: 'reports',
        title: 'REPORTS',
        items: [
          { id: 'teacher-evaluation', label: 'Evaluation Metrics', to: '/teacher/evaluation', icon: BarChart3 },
          { id: 'teacher-reports', label: 'Export Reports', to: '/teacher/reports', icon: Download },
        ],
      },
    ],
  },
};

export const STUDENT_ONLY_ROUTES = [
  '/',
  '/syllabus',
  '/tutor',
  '/quiz',
  '/review',
  '/planner',
  '/analytics',
];
