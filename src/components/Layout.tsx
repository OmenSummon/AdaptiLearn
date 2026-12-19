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

function formatSectionHeading(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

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
    <div className="flex h-full flex-col bg-paper">
      {/* Brand Lockup — quiet typographic identity */}
      <div className="flex h-16 items-center justify-between border-b border-rule px-5">
        <NavLink
          to={navConfig.homePath}
          onClick={() => isMobile && setMobileOpen(false)}
          className="flex items-center gap-2.5 focus:outline-none"
        >
          <span
            className={`flex h-8 w-8 items-center justify-center rounded-lg text-white ${
              isTeacher ? 'bg-ink' : 'bg-pine'
            }`}
          >
            {isTeacher ? <ShieldCheck className="h-4 w-4" /> : <GraduationCap className="h-4 w-4" />}
          </span>
          <span className="leading-none">
            <span className="block text-[15px] font-semibold tracking-[-0.025em] text-ink">
              AdaptiLearn
            </span>
            <span className="mt-1 block text-[11px] font-medium text-ink-muted">
              {navConfig.brandSubtitle}
            </span>
          </span>
        </NavLink>
        {isMobile && (
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation drawer"
            className="rounded-lg p-1.5 text-ink-secondary hover:bg-tray"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Role-driven Nav Links */}
      <nav
        className="flex-1 overflow-y-auto px-3 py-5 thin-scrollbar"
        aria-label={isTeacher ? 'Teacher navigation' : 'Student navigation'}
      >
        {navConfig.sections.map((section, sIdx) => (
          <div key={section.id} className={sIdx > 0 ? 'mt-7' : ''}>
            <p className="mb-2 px-3 text-[12px] font-medium text-ink-muted">
              {formatSectionHeading(section.title)}
            </p>
            <ul className="space-y-0.5">
              {section.items.map((item) => {
                const Icon = item.icon;
                return (
                  <li key={item.id}>
                    <NavLink
                      to={item.to}
                      end={item.end}
                      onClick={() => isMobile && setMobileOpen(false)}
                      className={({ isActive }) =>
                        `group relative flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-[14px] transition focus-visible:outline-2 focus-visible:outline-pine ${
                          isActive
                            ? isTeacher
                              ? 'bg-sheet font-semibold text-ink shadow-[0_1px_2px_rgba(22,22,20,0.06)] ring-1 ring-inset ring-rule'
                              : 'bg-sheet font-semibold text-pine shadow-[0_1px_2px_rgba(22,22,20,0.06)] ring-1 ring-inset ring-pine-line/70'
                            : 'font-normal text-ink-secondary hover:bg-tray/80 hover:text-ink'
                        }`
                      }
                    >
                      {({ isActive }) => (
                        <>
                          {isActive && (
                            <span
                              className={`absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r-full ${
                                isTeacher ? 'bg-ink' : 'bg-pine'
                              }`}
                              aria-hidden="true"
                            />
                          )}
                          <span className="flex min-w-0 items-center gap-2.5" aria-current={isActive ? 'page' : undefined}>
                            <Icon className={`h-4 w-4 shrink-0 ${isActive ? (isTeacher ? 'text-ink' : 'text-pine') : 'text-ink-muted group-hover:text-ink'}`} />
                            <span className="truncate">{item.label}</span>
                          </span>
                          {item.showDueBadge && dueFlashcardCount > 0 && (
                            <span className="shrink-0 rounded-md bg-brick px-1.5 py-0.5 font-mono text-[11px] font-medium leading-none text-white">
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

        {/* Role-specific Active Context */}
        <div className="mt-7 border-t border-rule pt-4">
          <p className="mb-2 px-3 text-[12px] font-medium text-ink-muted">
            {isTeacher ? 'Faculty Context' : 'Active Context'}
          </p>
          {isTeacher ? (
            <div className="rounded-lg border border-rule bg-sheet px-3.5 py-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-semibold text-ink">{TEACHER_PROFILE.name}</p>
                  <p className="mt-0.5 text-[11px] leading-snug text-ink-muted">
                    {TEACHER_PROFILE.department}
                  </p>
                </div>
                <span className="shrink-0 rounded border border-rule bg-paper px-1.5 py-0.5 text-[10px] font-medium text-ink-secondary">
                  Faculty
                </span>
              </div>
              <div className="mt-2.5 flex items-center justify-between border-t border-rule pt-2 text-[11px] text-ink-secondary">
                <span className="truncate font-medium text-ink">{activeSection.label}</span>
                <span className="shrink-0 font-mono text-[11px] text-pine">
                  {activeSection.studentCount} stu
                </span>
              </div>
            </div>
          ) : (
            <div className="rounded-lg border border-rule bg-sheet px-3.5 py-3">
              <div className="flex items-center justify-between gap-2 text-[13px]">
                <span className="truncate font-semibold text-ink">{activeProfile.studentName}</span>
                <span className="shrink-0 rounded border border-rule bg-paper px-1.5 py-0.5 text-[10px] font-medium text-ink-secondary">
                  {activeProfile.shortLabel}
                </span>
              </div>
              <p className="mt-0.5 font-mono text-[11px] text-ink-muted">{activeProfile.rollNo}</p>
              <div className="mt-2.5 flex items-center justify-between border-t border-rule pt-2 text-[11px] text-ink-secondary">
                <span>{activeSemMeta.label}</span>
                <span className="font-medium text-pine tabular-nums">{activeSemMeta.totalCredits} cr</span>
              </div>
            </div>
          )}
        </div>
      </nav>

      {/* Bottom utilities */}
      <div className="space-y-1.5 border-t border-rule p-3">
        <button
          type="button"
          onClick={() => {
            if (isMobile) setMobileOpen(false);
            setConfirmReset(true);
          }}
          className="flex w-full items-center justify-center gap-2 rounded-lg border border-rule bg-sheet px-3 py-2 text-[12px] font-medium text-ink-secondary transition hover:border-brick-line hover:bg-brick-soft hover:text-brick"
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
          className="flex w-full items-center justify-between rounded-lg px-3 py-1.5 text-[12px] text-ink-muted transition hover:bg-tray hover:text-ink"
        >
          <span className="flex items-center gap-1.5">
            <Info className="h-3.5 w-3.5" />
            Credits &amp; Info
          </span>
          <span className="font-mono text-[11px]">R23</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-paper text-ink">
      {/* Desktop persistent left sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-rule bg-paper lg:block">
        {renderSidebarContent(false)}
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-ink/35 backdrop-blur-[1px]"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-50 w-72 max-w-[85vw] border-r border-rule bg-paper shadow-xl">
            {renderSidebarContent(true)}
          </aside>
        </div>
      )}

      {/* Main area */}
      <div className="flex min-h-screen flex-col lg:pl-64">
        {/* Clean crisp single-row top bar */}
        <header className="sticky top-0 z-20 flex min-h-16 flex-wrap items-center justify-between gap-3 border-b border-rule bg-sheet/95 px-4 py-2.5 backdrop-blur-sm sm:px-8">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
              className="rounded-lg border border-rule p-2 text-ink-secondary hover:bg-tray lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>

            {isTeacher ? (
              <div className="flex items-center gap-2">
                <label htmlFor="teacher-section-switcher" className="hidden text-[12px] font-medium text-ink-muted sm:inline">
                  Section
                </label>
                <select
                  id="teacher-section-switcher"
                  value={state.activeTeacherSection}
                  onChange={(e) => setActiveTeacherSection(e.target.value)}
                  className="rounded-lg border border-rule bg-paper px-3 py-1.5 text-[13px] font-medium text-ink transition hover:bg-sheet focus:border-ink focus:bg-sheet focus:outline-none"
                >
                  {TEACHER_SECTIONS.map((sec) => (
                    <option key={sec.id} value={sec.id}>
                      {sec.label} ({sec.studentCount} students)
                    </option>
                  ))}
                </select>
                <span className="hidden text-[12px] text-ink-muted md:inline">
                  {activeSection.room}
                </span>
              </div>
            ) : (
              <>
                <div className="flex items-center gap-2">
                  <label htmlFor="global-sem-switcher" className="hidden text-[12px] font-medium text-ink-muted sm:inline">
                    Semester
                  </label>
                  <select
                    id="global-sem-switcher"
                    value={state.activeSemester}
                    onChange={(e) => setActiveSemester(Number(e.target.value))}
                    className="rounded-lg border border-rule bg-paper px-3 py-1.5 text-[13px] font-medium text-ink transition hover:bg-sheet focus:border-pine focus:bg-sheet focus:outline-none"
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
                  className="inline-flex items-center gap-1.5 rounded-lg border border-rule bg-sheet px-3 py-1.5 text-[12px] font-medium text-ink-secondary transition hover:border-rule-strong hover:bg-paper hover:text-ink"
                >
                  <Upload className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Syllabus Paste</span>
                </button>
              </>
            )}
          </div>

          {/* Right controls */}
          <div className="flex flex-wrap items-center gap-2.5">
            <div
              className="inline-flex rounded-lg border border-rule bg-tray p-0.5"
              role="group"
              aria-label="Role switcher"
            >
              <button
                type="button"
                onClick={() => handleRoleSwitch('student')}
                className={`rounded-md px-2.5 py-1 text-[12px] font-medium transition ${
                  !isTeacher
                    ? 'bg-sheet text-pine shadow-[0_1px_2px_rgba(22,22,20,0.08)]'
                    : 'text-ink-secondary hover:text-ink'
                }`}
              >
                Student
              </button>
              <button
                type="button"
                onClick={() => handleRoleSwitch('teacher')}
                className={`rounded-md px-2.5 py-1 text-[12px] font-medium transition ${
                  isTeacher
                    ? 'bg-ink text-white'
                    : 'text-ink-secondary hover:text-ink'
                }`}
              >
                Teacher
              </button>
            </div>

            {!isTeacher && (
              <div
                className="inline-flex rounded-lg border border-rule bg-tray p-0.5"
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
                      className={`rounded-md px-2.5 py-1 text-[12px] font-medium transition ${
                        active
                          ? 'bg-sheet text-ink shadow-[0_1px_2px_rgba(22,22,20,0.08)]'
                          : 'text-ink-secondary hover:text-ink'
                      }`}
                      title={profile.description}
                    >
                      {profile.shortLabel}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </header>

        {/* Page canvas */}
        <main className="mx-auto w-full max-w-[1220px] flex-1 px-4 py-7 sm:px-8">
          <Outlet />
        </main>

        {/* Quiet academic colophon footer */}
        <footer className="mt-auto border-t border-rule bg-paper px-4 py-4 text-center text-[12px] text-ink-muted sm:flex sm:items-center sm:justify-between sm:px-8 sm:text-left">
          <span>
            AdaptiLearn {isTeacher ? 'Teacher Console' : ''} · Bachelor of Computer Applications (R23), JIS University, Agarpara
          </span>
          <button
            type="button"
            onClick={() => setAboutModalOpen(true)}
            className="mt-1 font-medium text-ink-secondary underline decoration-rule-strong underline-offset-4 hover:text-pine sm:mt-0"
          >
            Team Credits &amp; Supervisor
          </button>
        </footer>
      </div>

      {/* Role switching transition overlay */}
      {isSwitchingRole && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-paper/80 backdrop-blur-[2px]"
          role="status"
          aria-live="polite"
        >
          <div className="flex items-center gap-2.5 rounded-xl border border-rule bg-sheet px-5 py-3 shadow-lg">
            <Loader2 className="h-4 w-4 animate-spin text-pine" />
            <span className="text-[13px] font-medium text-ink">
              Switching role to {isTeacher ? 'Teacher Console' : 'Student Workspace'}…
            </span>
          </div>
        </div>
      )}

      {/* Confirm Reset Dialog */}
      {confirmReset && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm rounded-xl border border-rule bg-sheet p-5 shadow-xl">
            <h3 className="text-[15px] font-semibold text-ink">Reset all demo data?</h3>
            <p className="mt-1.5 text-[13px] leading-relaxed text-ink-secondary">
              This clears saved quiz history, custom syllabus lines, uploaded materials, assignments, notices, and tutor feedback from <code className="font-mono text-[12px]">localStorage</code>.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="ts-button-secondary"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  resetDemoData();
                  setConfirmReset(false);
                }}
                className="rounded-lg bg-brick px-3.5 py-2 text-[13px] font-semibold text-white hover:opacity-90"
              >
                Reset Now
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast */}
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-lg border border-pine-line bg-sheet px-4 py-2.5 text-[13px] font-medium text-ink shadow-md">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-pine" />
          <span>{toastMessage}</span>
          <button
            type="button"
            onClick={dismissToast}
            className="ml-1 text-ink-muted hover:text-ink"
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
