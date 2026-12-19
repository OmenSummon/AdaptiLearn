import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, GitFork, Network, Database } from 'lucide-react';
import type { DiagramKind } from '../types';

interface SyllabusDiagramProps {
  kind: DiagramKind;
}

const AVL_STEPS = [
  {
    title: 'Step 1: Unbalanced (LR Case)',
    note: 'Insert 20 under 10 (left child of 30). Balance factor at 30 becomes +2 (left-right zig-zag).',
    nodes: [
      { id: '30', x: 160, y: 28, bf: '+2', warn: true },
      { id: '10', x: 96, y: 80, bf: '-1', warn: false },
      { id: '20', x: 148, y: 132, bf: '0', warn: false },
    ],
    edges: [
      [160, 28, 96, 80],
      [96, 80, 148, 132],
    ],
  },
  {
    title: 'Step 2: Left Rotate at Child (10)',
    note: 'Rotate node 10 left so 20 rises above 10, converting LR into a straight LL line.',
    nodes: [
      { id: '30', x: 168, y: 28, bf: '+2', warn: true },
      { id: '20', x: 112, y: 80, bf: '+1', warn: false },
      { id: '10', x: 64, y: 132, bf: '0', warn: false },
    ],
    edges: [
      [168, 28, 112, 80],
      [112, 80, 64, 132],
    ],
  },
  {
    title: 'Step 3: Right Rotate at Ancestor (30)',
    note: 'Rotate node 30 right. Node 20 becomes root; all balance factors return to 0 (height balanced!).',
    nodes: [
      { id: '20', x: 150, y: 34, bf: '0', warn: false },
      { id: '10', x: 86, y: 102, bf: '0', warn: false },
      { id: '30', x: 214, y: 102, bf: '0', warn: false },
    ],
    edges: [
      [150, 34, 86, 102],
      [150, 34, 214, 102],
    ],
  },
];

const AvlDiagram: React.FC = () => {
  const [step, setStep] = useState(0);
  const data = AVL_STEPS[step];

  return (
    <div className="mt-3 rounded-xl border border-indigo-200 bg-white p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-900">
          <GitFork className="h-3.5 w-3.5 text-indigo-600" />
          AVL Tree LR Double Rotation (YCA2001 · p. 26)
        </span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            disabled={step === 0}
            onClick={() => setStep((s) => Math.max(0, s - 1))}
            className="rounded border border-slate-200 p-1 text-slate-600 hover:bg-slate-50 disabled:opacity-30"
            aria-label="Previous rotation step"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>
          <span className="px-1.5 font-mono text-[10px] font-semibold text-slate-600">
            {step + 1}/{AVL_STEPS.length}
          </span>
          <button
            type="button"
            disabled={step === AVL_STEPS.length - 1}
            onClick={() => setStep((s) => Math.min(AVL_STEPS.length - 1, s + 1))}
            className="rounded border border-slate-200 p-1 text-slate-600 hover:bg-slate-50 disabled:opacity-30"
            aria-label="Next rotation step"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <svg viewBox="0 0 300 165" className="mx-auto mt-2 h-40 w-full max-w-sm" role="img" aria-label={data.title}>
        {data.edges.map(([x1, y1, x2, y2], idx) => (
          <line key={idx} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#8b887d" strokeWidth="2" />
        ))}
        {data.nodes.map((n) => (
          <g key={n.id}>
            <circle
              cx={n.x}
              cy={n.y}
              r="20"
              fill={n.warn ? '#f9eaea' : '#e7f0eb'}
              stroke={n.warn ? '#9c2f2f' : '#1e4d3b'}
              strokeWidth="2"
            />
            <text x={n.x} y={n.y + 4} textAnchor="middle" fontSize="12" fontWeight="700" fill="#161614">
              {n.id}
            </text>
            <rect x={n.x + 14} y={n.y - 22} width="26" height="14" rx="4" fill={n.warn ? '#9c2f2f' : '#161614'} />
            <text x={n.x + 27} y={n.y - 12} textAnchor="middle" fontSize="9" fontWeight="600" fill="#ffffff">
              {n.bf}
            </text>
          </g>
        ))}
      </svg>

      <div className="mt-1 rounded-lg bg-slate-50 px-3 py-2 text-[11px] text-slate-700">
        <strong className="text-slate-900">{data.title}:</strong> {data.note}
      </div>
    </div>
  );
};

const ErModelDiagram: React.FC = () => (
  <div className="mt-3 rounded-xl border border-indigo-200 bg-white p-3.5">
    <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-indigo-900">
      <Database className="h-3.5 w-3.5 text-indigo-600" />
      ER Model: Student–Enrolls–Course–Section (YCA4001 · p. 56)
    </div>
    <svg viewBox="0 0 540 165" className="w-full h-40" role="img" aria-label="ER model showing Student, Enrolls M:N Course, and Weak Entity Section">
      {/* Connectors */}
      <line x1="115" y1="82" x2="180" y2="82" stroke="#4e4d47" strokeWidth="2" />
      <line x1="255" y1="82" x2="315" y2="82" stroke="#4e4d47" strokeWidth="2" />
      <line x1="415" y1="82" x2="460" y2="82" stroke="#4e4d47" strokeWidth="2" />
      <text x="148" y="74" textAnchor="middle" fontSize="11" fontWeight="700" fill="#1e4d3b">M</text>
      <text x="285" y="74" textAnchor="middle" fontSize="11" fontWeight="700" fill="#1e4d3b">N</text>
      <text x="438" y="74" textAnchor="middle" fontSize="10" fontWeight="700" fill="#274156">1:N</text>

      {/* Strong Entity: STUDENT */}
      <rect x="15" y="54" width="100" height="56" rx="4" fill="#e7f0eb" stroke="#1e4d3b" strokeWidth="2" />
      <text x="65" y="79" textAnchor="middle" fontSize="11" fontWeight="700" fill="#143327">STUDENT</text>
      <text x="65" y="95" textAnchor="middle" fontSize="9" fill="#4e4d47" textDecoration="underline">roll_no (PK)</text>

      {/* Relationship Diamond: ENROLLS */}
      <polygon points="217,44 260,82 217,120 174,82" fill="#f8efe0" stroke="#8a5311" strokeWidth="2" />
      <text x="217" y="86" textAnchor="middle" fontSize="10" fontWeight="700" fill="#5c360c">ENROLLS</text>

      {/* Strong Entity: COURSE */}
      <rect x="315" y="54" width="100" height="56" rx="4" fill="#e7f0eb" stroke="#1e4d3b" strokeWidth="2" />
      <text x="365" y="79" textAnchor="middle" fontSize="11" fontWeight="700" fill="#143327">COURSE</text>
      <text x="365" y="95" textAnchor="middle" fontSize="9" fill="#4e4d47" textDecoration="underline">course_id (PK)</text>

      {/* Weak Entity: LAB_SLOT */}
      <rect x="450" y="54" width="76" height="56" rx="4" fill="#eaf0f4" stroke="#274156" strokeWidth="2" />
      <rect x="454" y="58" width="68" height="48" rx="2" fill="none" stroke="#274156" strokeWidth="1.5" />
      <text x="488" y="79" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#1b3246">LAB_SLOT</text>
      <text x="488" y="95" textAnchor="middle" fontSize="8" fill="#4e4d47">slot_no (partial)</text>

      {/* Attribute ovals */}
      <ellipse cx="65" cy="18" rx="34" ry="12" fill="#f5f4ef" stroke="#8b887d" strokeWidth="1.2" />
      <text x="65" y="21" textAnchor="middle" fontSize="8.5" fill="#363530">name</text>
      <line x1="65" y1="30" x2="65" y2="54" stroke="#8b887d" strokeWidth="1.2" />

      <ellipse cx="217" cy="146" rx="36" ry="12" fill="#f5f4ef" stroke="#8b887d" strokeWidth="1.2" />
      <text x="217" y="149" textAnchor="middle" fontSize="8.5" fill="#363530">grade</text>
      <line x1="217" y1="120" x2="217" y2="134" stroke="#8b887d" strokeWidth="1.2" />
    </svg>
    <p className="text-[11px] text-slate-600">
      Double-bordered <strong className="text-cyan-800">LAB_SLOT</strong> represents a <strong>weak entity</strong> requiring owner <code className="font-mono">course_id</code> + partial key <code className="font-mono">slot_no</code>. M:N <strong className="text-amber-800">ENROLLS</strong> maps to a junction table with composite PK <code className="font-mono">(roll_no, course_id)</code>.
    </p>
  </div>
);

const CidrDiagram: React.FC = () => {
  const [prefix, setPrefix] = useState(26);
  const hostBits = 32 - prefix;
  const blockSize = Math.pow(2, hostBits);
  const usableHosts = Math.max(0, blockSize - 2);
  const lastOctetMask = 256 - blockSize;
  const networkPct = (prefix / 32) * 100;

  return (
    <div className="mt-3 rounded-xl border border-indigo-200 bg-white p-3.5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-900">
          <Network className="h-3.5 w-3.5 text-indigo-600" />
          CIDR Subnetting Visualizer (YCA5001 · p. 74)
        </span>
        <span className="rounded-md bg-indigo-50 px-2 py-0.5 font-mono text-xs font-bold text-indigo-700">
          192.168.10.0/{prefix}
        </span>
      </div>

      <div className="flex items-center gap-3">
        <label htmlFor="cidr-slider" className="shrink-0 font-mono text-[11px] text-slate-600">
          Prefix /{prefix}:
        </label>
        <input
          id="cidr-slider"
          type="range"
          min={24}
          max={30}
          value={prefix}
          onChange={(e) => setPrefix(Number(e.target.value))}
          className="w-full accent-indigo-600"
        />
      </div>

      {/* 32-bit visual bar */}
      <div>
        <div className="flex h-8 w-full overflow-hidden rounded-lg border border-slate-200 font-mono text-[10px] font-bold">
          <div
            className="flex items-center justify-center bg-indigo-600 text-white transition-all duration-300"
            style={{ width: `${networkPct}%` }}
          >
            Network ({prefix} bits)
          </div>
          <div
            className="flex items-center justify-center bg-emerald-500 text-white transition-all duration-300"
            style={{ width: `${100 - networkPct}%` }}
          >
            {hostBits}b
          </div>
        </div>
        <div className="mt-2 grid grid-cols-2 gap-2 text-[11px] sm:grid-cols-4">
          <div className="rounded-lg bg-slate-50 p-2">
            <span className="block text-[9px] uppercase text-slate-500">Subnet Mask</span>
            <span className="font-mono font-semibold text-slate-900">255.255.255.{lastOctetMask}</span>
          </div>
          <div className="rounded-lg bg-slate-50 p-2">
            <span className="block text-[9px] uppercase text-slate-500">Total / Usable</span>
            <span className="font-mono font-semibold text-emerald-700">{blockSize} / {usableHosts}</span>
          </div>
          <div className="rounded-lg bg-slate-50 p-2">
            <span className="block text-[9px] uppercase text-slate-500">First Host</span>
            <span className="font-mono font-semibold text-slate-900">.1</span>
          </div>
          <div className="rounded-lg bg-slate-50 p-2">
            <span className="block text-[9px] uppercase text-slate-500">Broadcast</span>
            <span className="font-mono font-semibold text-rose-700">.{blockSize - 1}</span>
          </div>
        </div>
      </div>
      <p className="font-mono text-[10px] text-slate-500">
        Formula: Usable Hosts = 2^(32 − {prefix}) − 2 = 2^{hostBits} − 2 = {usableHosts}
      </p>
    </div>
  );
};

export const SyllabusDiagram: React.FC<SyllabusDiagramProps> = ({ kind }) => {
  if (kind === 'avl') return <AvlDiagram />;
  if (kind === 'er') return <ErModelDiagram />;
  return <CidrDiagram />;
};
