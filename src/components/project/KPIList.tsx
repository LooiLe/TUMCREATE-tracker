'use client';

import React, { useState } from 'react';
import { useStore } from '@/lib/store';
import { Project, ProjectKPI, KPIStatus } from '@/types';
import { isProjectLead } from '@/lib/permissions';
import { 
  Gauge, 
  Plus, 
  TrendingUp, 
  AlertTriangle, 
  CheckCircle2, 
  XCircle, 
  Edit3, 
  Trash2, 
  HelpCircle,
  Clock
} from 'lucide-react';

interface KPIListProps {
  project: Project;
}

export function KPIList({ project }: KPIListProps) {
  const { kpis, addKPI, updateKPI, deleteKPI, currentUser } = useStore();
  const isLead = isProjectLead(currentUser, project);

  const projectKpis = kpis.filter(k => k.projectId === project.id);

  // Modal / Inline Add State
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingKpiId, setEditingKpiId] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [target, setTarget] = useState('');
  const [current, setCurrent] = useState('');
  const [unit, setUnit] = useState('');
  const [status, setStatus] = useState<KPIStatus>('on_track');
  const [notes, setNotes] = useState('');

  const handleOpenAdd = () => {
    setName('');
    setTarget('');
    setCurrent('');
    setUnit('');
    setStatus('on_track');
    setNotes('');
    setEditingKpiId(null);
    setShowAddModal(true);
  };

  const handleOpenEdit = (kpi: ProjectKPI) => {
    setName(kpi.name);
    setTarget(kpi.target);
    setCurrent(kpi.current);
    setUnit(kpi.unit || '');
    setStatus(kpi.status);
    setNotes(kpi.notes || '');
    setEditingKpiId(kpi.id);
    setShowAddModal(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !target.trim() || !current.trim()) return;

    if (editingKpiId) {
      updateKPI(editingKpiId, {
        name,
        target,
        current,
        unit: unit.trim() || undefined,
        status,
        notes: notes.trim() || undefined,
      });
    } else {
      addKPI({
        projectId: project.id,
        name,
        target,
        current,
        unit: unit.trim() || undefined,
        status,
        notes: notes.trim() || undefined,
      });
    }

    setShowAddModal(false);
  };

  const getStatusBadge = (st: KPIStatus) => {
    switch (st) {
      case 'on_track':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>On Track</span>
          </span>
        );
      case 'at_risk':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
            <span>At Risk</span>
          </span>
        );
      case 'blocked':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800">
            <XCircle className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />
            <span>Blocked</span>
          </span>
        );
    }
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white dark:bg-zinc-900 p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 shadow-xs">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            <Gauge className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
              Project Performance KPIs & Benchmarks
            </h3>
            <span className="text-xs px-2 py-0.5 rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 font-semibold">
              {projectKpis.length}
            </span>
          </div>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Measurable technical targets and quantitative indicators for {project.name}.
          </p>
        </div>

        {isLead && (
          <button
            onClick={handleOpenAdd}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-xs transition-colors self-start sm:self-auto"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add KPI Metric</span>
          </button>
        )}
      </div>

      {/* KPI List / Grid */}
      {projectKpis.length === 0 ? (
        <div className="p-8 text-center bg-white dark:bg-zinc-900 rounded-2xl border border-dashed border-zinc-200 dark:border-zinc-800 space-y-2">
          <Gauge className="w-8 h-8 mx-auto text-zinc-300 dark:text-zinc-600" />
          <p className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
            No quantitative KPIs defined for this project yet.
          </p>
          {isLead ? (
            <p className="text-[11px] text-zinc-400">
              As Project Lead, click &quot;Add KPI Metric&quot; to define latency, throughput, energy, or accuracy goals.
            </p>
          ) : (
            <p className="text-[11px] text-zinc-400">
              Project leads can define measurable targets to track research performance.
            </p>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {projectKpis.map((kpi) => (
            <div 
              key={kpi.id}
              className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 p-5 shadow-xs flex flex-col justify-between gap-4 hover:border-zinc-300 dark:hover:border-zinc-700 transition-colors"
            >
              {/* KPI Header & Name */}
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <h4 className="text-sm font-bold text-zinc-900 dark:text-zinc-100 leading-snug">
                    {kpi.name}
                  </h4>
                  <div className="flex items-center gap-1.5 flex-shrink-0">
                    {getStatusBadge(kpi.status)}
                    {isLead && (
                      <div className="flex items-center gap-1 ml-1">
                        <button
                          onClick={() => handleOpenEdit(kpi)}
                          title="Edit KPI"
                          className="p-1 text-zinc-400 hover:text-blue-600 rounded-md hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => deleteKPI(kpi.id)}
                          title="Delete KPI"
                          className="p-1 text-zinc-400 hover:text-rose-600 rounded-md hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {kpi.notes && (
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
                    {kpi.notes}
                  </p>
                )}
              </div>

              {/* Metrics Box */}
              <div className="bg-zinc-50 dark:bg-zinc-800/60 rounded-xl p-3 border border-zinc-200/70 dark:border-zinc-700/60 flex items-center justify-between gap-4">
                <div>
                  <span className="text-[11px] font-semibold text-zinc-400 block uppercase tracking-wider">
                    Target Goal
                  </span>
                  <span className="text-sm font-extrabold text-zinc-700 dark:text-zinc-300 font-mono">
                    {kpi.target} {kpi.unit}
                  </span>
                </div>

                <div className="text-right">
                  <span className="text-[11px] font-semibold text-zinc-400 block uppercase tracking-wider">
                    Current Measured
                  </span>
                  <span className={`text-base font-black font-mono ${
                    kpi.status === 'on_track' 
                      ? 'text-emerald-600 dark:text-emerald-400' 
                      : kpi.status === 'at_risk' 
                      ? 'text-amber-600 dark:text-amber-400' 
                      : 'text-rose-600 dark:text-rose-400'
                  }`}>
                    {kpi.current} {kpi.unit}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add / Edit KPI Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-zinc-200 dark:border-zinc-800 p-6 w-full max-w-md shadow-2xl space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-100">
                {editingKpiId ? 'Edit KPI Metric' : 'Add Project KPI Metric'}
              </h3>
              <button
                onClick={() => setShowAddModal(false)}
                className="text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 text-sm font-semibold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                  Metric Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Inference Latency, Cycle Life, Throughput"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                    Target Value *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. < 10.0 or > 95%"
                    value={target}
                    onChange={(e) => setTarget(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                    Current Value *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 7.2 or 91%"
                    value={current}
                    onChange={(e) => setCurrent(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                    Unit (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. ms, GB/s, %, FPS"
                    value={unit}
                    onChange={(e) => setUnit(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                    Health Status *
                  </label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as KPIStatus)}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="on_track">On Track (Meeting Target)</option>
                    <option value="at_risk">At Risk (Degraded)</option>
                    <option value="blocked">Blocked (Critical Gap)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                  Context / Notes (Optional)
                </label>
                <textarea
                  rows={2}
                  placeholder="e.g. Measurement setup, baseline reference, or bottlenecks..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-3.5 py-2 text-xs font-medium text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100 rounded-xl hover:bg-zinc-100 dark:hover:bg-zinc-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-xs transition-colors"
                >
                  {editingKpiId ? 'Save Changes' : 'Create KPI'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
