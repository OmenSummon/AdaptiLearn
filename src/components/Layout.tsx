import React, { useEffect, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  CheckCircle2,
  GraduationCap,
  Info,
  Loader2,
  Menu,
  RotateCcw,
  ShieldCheck,
  Upload,
  X,
} from 'lucide-react';
import { ROLE_NAVIGATION } from '../config/navigation';
import { SEMESTER_META } from '../data/bcaSyllabus';
import { STUDENT_PROFILES } from '../data/profiles';
import { TEACHER_PROFILE, TEACHER_SECTIONS } from '../data/teacher/sections';
import { useApp } from '../context/AppContext';
import { SyllabusModal } from './SyllabusModal';
import { AboutModal } from './AboutModal';

export const Layout: React.FC = () => {
  const {
    state,
    activeProfile,
    dueFlashcardCount,
    setActiveSemester,
    setUserRole,
    isSwitchingRole,
    setActiveTeacherSection,
    switchStudentProfile,
    resetDemoData,
    toastMessage,
    dismissToast,
  } = useApp();
  const navigate = useNavigate();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [syllabusModalOpen, setSyllabusModalOpen] = useState(false);
  const [aboutModalOpen, setAboutModalOpen] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const navConfig = ROLE_NAVIGATION[state.userRole];
  const isTeacher = state.userRole === 'teacher';
  const activeSemMeta = SEMESTER_META.find((m) => m.semester === state.activeSemester) ?? SEMESTER_META[3];
  const activeSection =
    TEACHER_SECTIONS.find((s) => s.id === state.activeTeacherSection) ?? TEACHER_SECTIONS[0];

  // Update browser tab title per role
  useEffect(() => {
    document.title = navConfig.pageTitleSuffix;
  }, [navConfig.pageTitleSuffix]);

  const handleRoleSwitch = (nextRole: 'student' | 'teacher') => {
    if (nextRole === state.userRole) return;
    setUserRole(nextRole);
    navigate(ROLE_NAVIGATION[nextRole].homePath, { replace: true });
    setMobileOpen(false);
  };

  const renderSidebarContent = (isMobile = false) => (
    <div className="flex h-full flex-col">
      {/* Brand */}
      <div className="flex h-16 items-center justify-between border-b border-slate-200 px-5">
        <NavLink
          to={navConfig.homePath}
          onClick={() => isMobile && setMobileOpen(false)}
          className="flex items-center gap-2.5 focus:outline-none"
        >
          <div
            className={`flex h-9 w-9 items-center justify-center rounded-xl text-white shadow-sm ${
              isTeacher ? 'bg-slate-900' : 'bg-indigo-600'
            }`}
          >
            {isTeacher ? <ShieldCheck className="h-5 w-5" /> : <GraduationCap className="h-5 w-5" />}
          </div>
          <div className="leading-tight">
            <span className="block text-[15px] font-bold tracking-tight text-slate-900">AdaptiLearn</span>
            <span
              className={`block text-[10px] font-semibold uppercase tracking-wider ${
                isTeacher ? 'text-indigo-700' : 'text-slate-500'
              }`}
            >
              {navConfig.brandSubtitle}
            </span>
          </div>
        </NavLink>
        {isMobile && (
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation drawer"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      {/* Role-driven Nav Links from /src/config/navigation.ts */}
      <nav
        className="flex-1 overflow-y-auto px-3 py-4 thin-scrollbar"
        aria-label={isTeacher ? 'Teacher navigation' : 'Student navigation'}
      >
        {navConfig.sections.map((section, sIdx) => (
          <div key={section.id} className={sIdx > 0 ? 'mt-5' : ''}>
            <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              {section.title}
            </p>
            <ul className="space-y-1">
              {section.items.map((item) => {
                const Icon = item.icon;
                return (
                  <li key={item.id}>
                    <NavLink
                      to={item.to}
                      end={item.end}
                      onClick={() => isMobile && setMobileOpen(false)}
                      className={({ isActive }) =>
                        `flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-sm font-medium transition focus-visible:outline-2 focus-visible:outline-indigo-600 ${
                          isActive
                            ? isTeacher
                              ? 'bg-slate-900 text-white shadow-xs'
                              : 'bg-indigo-50 text-indigo-700 ring-1 ring-inset ring-indigo-100'
                            : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                        }`
                      }
                    >
                      {({ isActive }) => (
                        <>
                          <span className="flex min-w-0 items-center gap-3" aria-current={isActive ? 'page' : undefined}>
                            <Icon className="h-4 w-4 shrink-0" />
                            <span className="truncate">{item.label}</span>
                          </span>
                          {item.showDueBadge && dueFlashcardCount > 0 && (
                            <span className="shrink-0 rounded-full bg-rose-600 px-1.5 py-0.5 font-mono text-[10px] font-bold leading-none text-white">
                              {dueFlashcardCount}
                            </span>
                          )}
                        </>
                      )}
                    </NavLink>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}

        {/* Role-specific Active Context Card */}
        <div className="pt-5">
          <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            {isTeacher ? 'FACULTY CONTEXT' : 'ACTIVE CONTEXT'}
          </p>
          {isTeacher ? (
            <div className="rounded-xl border border-slate-200 bg-slate-50/90 p-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-slate-900">{TEACHER_PROFILE.name}</p>
                  <p className="mt-0.5 text-[10px] leading-snug text-slate-500">
                    {TEACHER_PROFILE.department}
                  </p>
                </div>
                <span className="shrink-0 rounded-full border border-slate-300 bg-white px-1.5 py-0.5 text-[10px] font-semibold text-slate-700">
                  Faculty
                </span>
              </div>
              <div className="mt-2.5 flex items-center justify-between border-t border-slate-200/80 pt-2 text-[11px] text-slate-600">
                <span className="truncate font-medium text-slate-800">{activeSection.label}</span>
                <span className="shrink-0 font-mono text-[10px] text-indigo-700">
                  {activeSection.studentCount} stu
                </span>
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-800">{activeProfile.studentName}</span>
                <span className={`rounded-full border px-1.5 py-0.5 text-[10px] font-medium ${activeProfile.accentClass}`}>
                  {activeProfile.shortLabel}
                </span>
              </div>
              <p className="mt-1 font-mono text-[10px] text-slate-500">{activeProfile.rollNo}</p>
              <div className="mt-2.5 flex items-center justify-between border-t border-slate-200/80 pt-2 text-[11px] text-slate-600">
                <span>{activeSemMeta.label}</span>
                <span className="font-medium text-indigo-700">{activeSemMeta.totalCredits} cr</span>
              </div>
            </div>
          )}
        </div>
      </nav>

      {/* Bottom utilities */}
      <div className="space-y-2 border-t border-slate-200 p-3">
        <button
          type="button"
          onClick={() => {
            if (isMobile) setMobileOpen(false);
            setConfirmReset(true);
          }}
          className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset Demo Data
        </button>

        <button
          type="button"
          onClick={() => {
            if (isMobile) setMobileOpen(false);
            setAboutModalOpen(true);
          }}
          className="flex w-full items-center justify-between rounded-lg px-3 py-1.5 text-[11px] text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
        >
          <span className="flex items-center gap-1.5">
            <Info className="h-3.5 w-3.5" />
            Credits &amp; Prototype Info
          </span>
          <span className="font-mono text-[10px] text-slate-400">v1.0</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Desktop persistent left sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-slate-200 bg-white lg:block">
        {renderSidebarContent(false)}
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px]"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-50 w-72 max-w-[85vw] border-r border-slate-200 bg-white shadow-xl">
            {renderSidebarContent(true)}
          </aside>
        </div>
      )}

      {/* Main area */}
      <div className="flex min-h-screen flex-col lg:pl-64">
        {/* Top bar */}
        <header className="sticky top-0 z-20 flex min-h-16 flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white/95 px-4 py-2.5 backdrop-blur-sm sm:px-6">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
              className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>

            {isTeacher ? (
              /* Teacher Class / Section Selector */
              <div className="flex items-center gap-2">
                <label htmlFor="teacher-section-switcher" className="hidden text-xs font-medium text-slate-500 sm:inline">
                  Class / Section
                </label>
                <select
                  id="teacher-section-switcher"
                  value={state.activeTeacherSection}
                  onChange={(e) => setActiveTeacherSection(e.target.value)}
                  className="rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-900 transition hover:bg-white focus:border-slate-500 focus:bg-white focus:outline-none"
                >
                  {TEACHER_SECTIONS.map((sec) => (
                    <option key={sec.id} value={sec.id}>
                      {sec.label} ({sec.studentCount} students)
                    </option>
                  ))}
                </select>
                <span className="hidden rounded-md bg-slate-100 px-2 py-1 text-[11px] font-medium text-slate-600 md:inline">
                  {activeSection.room}
                </span>
              </div>
            ) : (
              /* Student Semester Switcher + Syllabus Paste */
              <>
                <div className="flex items-center gap-2">
                  <label htmlFor="global-sem-switcher" className="hidden text-xs font-medium text-slate-500 sm:inline">
                    Semester
                  </label>
                  <select
                    id="global-sem-switcher"
                    value={state.activeSemester}
                    onChange={(e) => setActiveSemester(Number(e.target.value))}
                    className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-800 transition hover:bg-white focus:border-indigo-400 focus:bg-white focus:outline-none"
                  >
                    {SEMESTER_META.map((m) => (
                      <option key={m.semester} value={m.semester}>
                        Sem {m.semester} · {m.yearLabel} ({m.totalCredits} cr)
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  type="button"
                  onClick={() => setSyllabusModalOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700"
                >
                  <Upload className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Syllabus Paste</span>
                </button>
              </>
            )}
          </div>

          {/* Right controls: Role Toggle + (Student only) Profile Toggle */}
          <div className="flex flex-wrap items-center gap-2">
            <div
              className="inline-flex rounded-lg border border-slate-200 bg-slate-100/80 p-0.5"
              role="group"
              aria-label="Role switcher"
            >
              <button
                type="button"
                onClick={() => handleRoleSwitch('student')}
                className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition ${
                  !isTeacher
                    ? 'bg-white text-indigo-700 shadow-xs ring-1 ring-slate-200/80'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Student
              </button>
              <button
                type="button"
                onClick={() => handleRoleSwitch('teacher')}
                className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition ${
                  isTeacher
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Teacher
              </button>
            </div>

            {!isTeacher && (
              <>
                <span className="hidden text-[11px] font-medium text-slate-500 xl:inline">
                  Profile:
                </span>
                <div
                  className="inline-flex rounded-lg border border-slate-200 bg-slate-100/80 p-0.5"
                  role="group"
                  aria-label="Demo student profile switcher"
                >
                  {STUDENT_PROFILES.map((profile) => {
                    const active = state.activeProfileId === profile.id;
                    return (
                      <button
                        key={profile.id}
                        type="button"
                        onClick={() => switchStudentProfile(profile.id)}
                        className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition ${
                          active
                            ? 'bg-white text-indigo-700 shadow-xs ring-1 ring-slate-200/80'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                        title={profile.description}
                      >
                        {profile.shortLabel}
                      </button>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        </header>

        {/* Page body */}
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6">
          <Outlet />
        </main>

        {/* Subtle academic footer */}
        <footer className="mt-auto border-t border-slate-200 bg-white/70 px-4 py-3 text-center text-[11px] text-slate-500 sm:flex sm:items-center sm:justify-between sm:px-6 sm:text-left">
          <span>
            AdaptiLearn {isTeacher ? 'Teacher Console' : 'Prototype'} · BCA (R23), JIS University, Agarpara, Kolkata
          </span>
          <button
            type="button"
            onClick={() => setAboutModalOpen(true)}
            className="mt-1 font-medium text-slate-600 underline decoration-slate-300 underline-offset-2 hover:text-indigo-700 sm:mt-0"
          >
            Team Credits &amp; Supervisor
          </button>
        </footer>
      </div>

      {/* Role switching transition overlay */}
      {isSwitchingRole && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-white/75 backdrop-blur-[2px]"
          role="status"
          aria-live="polite"
        >
          <div className="flex items-center gap-2.5 rounded-2xl border border-slate-200 bg-white px-5 py-3 shadow-lg">
            <Loader2 className="h-4 w-4 animate-spin text-indigo-600" />
            <span className="text-sm font-semibold text-slate-800">
              Switching role to {isTeacher ? 'Teacher Console' : 'Student Workspace'}…
            </span>
          </div>
        </div>
      )}

      {/* Confirm Reset Dialog */}
      {confirmReset && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-5 shadow-xl">
            <h3 className="text-sm font-semibold text-slate-900">Reset all demo data?</h3>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              This clears your <code className="font-mono">localStorage</code> quiz history, custom syllabus lines, uploaded file entries, assignments, announcements, and tutor messages, restoring default JISU BCA demo states.
            </p>
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  resetDemoData();
                  setConfirmReset(false);
                }}
                className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700"
              >
                Reset Now
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast */}
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl border border-emerald-200 bg-white px-4 py-2.5 text-xs font-medium text-slate-800 shadow-lg">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
          <span>{toastMessage}</span>
          <button
            type="button"
            onClick={dismissToast}
            className="ml-1 text-slate-400 hover:text-slate-700"
            aria-label="Dismiss notification"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      <SyllabusModal open={syllabusModalOpen} onClose={() => setSyllabusModalOpen(false)} />
      <AboutModal open={aboutModalOpen} onClose={() => setAboutModalOpen(false)} />
    </div>
  );
};
