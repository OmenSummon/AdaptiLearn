import React from 'react';
import { GraduationCap, Users, X } from 'lucide-react';

interface AboutModalProps {
  open: boolean;
  onClose: () => void;
}

const TEAM_MEMBERS = [
  { name: 'Souparno Sarkar', role: 'Team Leader' },
  { name: 'Ronit Roy', role: 'Core Member' },
  { name: 'Sayan Das', role: 'Core Member' },
  { name: 'Subhadip Paul', role: 'Core Member' },
  { name: 'Sayan Dey', role: 'Core Member' },
];

export const AboutModal: React.FC<AboutModalProps> = ({ open, onClose }) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="about-modal-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div className="flex items-center gap-2">
            <GraduationCap className="h-5 w-5 text-indigo-600" />
            <h2 id="about-modal-title" className="text-base font-semibold text-slate-900">
              About AdaptiLearn
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close about dialog"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 px-5 py-4 text-sm">
          <p className="text-slate-600 leading-relaxed">
            “Instead of making every student adapt to the same learning method, the learning method adapts to each student.”
          </p>

          <div className="rounded-xl border border-slate-100 bg-slate-50 p-3.5 text-xs text-slate-600">
            <p className="font-semibold text-slate-900">Academic Context</p>
            <p className="mt-1">Bachelor of Computer Applications (BCA) · R23 Curriculum</p>
            <p>Department of CSE (BCA), JIS University, Agarpara, Kolkata</p>
          </div>

          <div>
            <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <Users className="h-3.5 w-3.5" />
              Project Team
            </div>
            <ul className="divide-y divide-slate-100 rounded-xl border border-slate-100">
              {TEAM_MEMBERS.map((member) => (
                <li key={member.name} className="flex items-center justify-between px-3.5 py-2 text-xs">
                  <span className="font-medium text-slate-800">{member.name}</span>
                  <span className={member.role === 'Team Leader' ? 'rounded-full bg-indigo-50 px-2 py-0.5 font-medium text-indigo-700' : 'text-slate-500'}>
                    {member.role}
                  </span>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-xs text-slate-600">
              <span className="font-semibold text-slate-800">Supervisor:</span> Dr. Bidisha Bhabani
            </p>
          </div>

          <p className="rounded-lg border border-amber-100 bg-amber-50/70 px-3 py-2 text-[11px] text-amber-800">
            Interactive frontend-only prototype: uses deterministic client-side mock data, simulated streaming, and <code className="font-mono">localStorage</code> persistence with no live LLM or vector DB backend.
          </p>
        </div>

        <div className="flex justify-end border-t border-slate-100 px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-slate-900 px-4 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
