/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { ScheduledJob } from '../types';
import { 
  Calendar, 
  ToggleLeft, 
  ToggleRight, 
  Play, 
  Plus, 
  Clock, 
  Trash2, 
  CheckCircle, 
  Activity,
  History,
  Timer
} from 'lucide-react';

interface CronSchedulerProps {
  schedules: ScheduledJob[];
  onTriggerSchedule: (id: string) => void;
  onUpdateSchedule: (scheduleArgs: Partial<ScheduledJob>) => void;
  onDeleteSchedule: (id: string) => void;
  onBulkDeleteSchedules?: (ids: string[]) => Promise<void>;
  onBulkTriggerSchedules?: (ids: string[]) => Promise<void>;
  onBulkToggleSchedulesActive?: (ids: string[], isActive: boolean) => Promise<void>;
}

export default function CronScheduler({
  schedules,
  onTriggerSchedule,
  onUpdateSchedule,
  onDeleteSchedule,
  onBulkDeleteSchedules,
  onBulkTriggerSchedules,
  onBulkToggleSchedulesActive
}: CronSchedulerProps) {
  const [isAdding, setIsAdding] = useState(false);
  const [name, setName] = useState('');
  const [intervalSec, setIntervalSec] = useState('60');
  const [scheduleType, setScheduleType] = useState<'interval' | 'cron'>('interval');
  const [cronExpression, setCronExpression] = useState('crontab(hour=9, minute=0)');
  const [objective, setObjective] = useState('');
  const [checkedIds, setCheckedIds] = useState<string[]>([]);

  const toggleCheck = (id: string) => {
    setCheckedIds(prev =>
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    );
  };

  const clearChecked = () => {
    setCheckedIds([]);
  };

  const handleToggleSelectAll = () => {
    const allIds = schedules.map(s => s.id);
    const isAllSelected = allIds.length > 0 && allIds.every(id => checkedIds.includes(id));

    if (isAllSelected) {
      setCheckedIds(prev => prev.filter(id => !allIds.includes(id)));
    } else {
      setCheckedIds(prev => {
        const toAdd = allIds.filter(id => !prev.includes(id));
        return [...prev, ...toAdd];
      });
    }
  };

  const handleBulkDelete = async () => {
    if (checkedIds.length === 0) return;
    if (onBulkDeleteSchedules) {
      await onBulkDeleteSchedules(checkedIds);
    } else {
      for (const id of checkedIds) {
        onDeleteSchedule(id);
      }
    }
    setCheckedIds([]);
  };

  const handleBulkTrigger = async () => {
    if (checkedIds.length === 0) return;
    if (onBulkTriggerSchedules) {
      await onBulkTriggerSchedules(checkedIds);
    } else {
      for (const id of checkedIds) {
        onTriggerSchedule(id);
      }
    }
    setCheckedIds([]);
  };

  const handleBulkToggleStatus = async (isActive: boolean) => {
    if (checkedIds.length === 0) return;
    if (onBulkToggleSchedulesActive) {
      await onBulkToggleSchedulesActive(checkedIds, isActive);
    } else {
      for (const id of checkedIds) {
        onUpdateSchedule({ id, isActive });
      }
    }
    setCheckedIds([]);
  };

  // Local helper to track current time for live counts
  const [nowTimestamp, setNowTimestamp] = useState(Date.now());

  useEffect(() => {
    const timer = setInterval(() => {
      setNowTimestamp(Date.now());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !objective.trim()) return;

    onUpdateSchedule({
      name,
      scheduleType,
      intervalSeconds: scheduleType === 'interval' ? Number(intervalSec) : undefined,
      cronExpression: scheduleType === 'cron' ? cronExpression : undefined,
      objective,
      isActive: true
    });

    setName('');
    setIntervalSec('60');
    setCronExpression('crontab(hour=9, minute=0)');
    setObjective('');
    setScheduleType('interval');
    setIsAdding(false);
  };

  const getCountdown = (nextRun: string) => {
    const remainingMs = new Date(nextRun).getTime() - nowTimestamp;
    if (remainingMs <= 0) return 'Executing...';
    const totalSecs = Math.ceil(remainingMs / 1000);
    const mins = Math.floor(totalSecs / 60);
    const secs = totalSecs % 60;
    return `${mins}m ${secs}s`;
  };

  return (
    <div id="cron-scheduler" className="bg-black/40 backdrop-blur-md border border-zinc-950 rounded-2xl p-6 shadow-xl space-y-4 relative overflow-hidden group">
      <div className="absolute top-0 right-0 w-32 h-32 bg-cyan-500/5 rounded-full blur-3xl group-hover:bg-cyan-500/10 transition-all duration-500"></div>
      
      <div className="flex items-center justify-between border-b border-zinc-950/80 pb-3 relative z-10">
        <div className="flex items-center gap-2">
          <Calendar className="w-4 h-4 text-cyan-400" />
          <h2 className="font-display font-medium text-zinc-100 text-xs uppercase tracking-widest">Cron Job Scheduler</h2>
        </div>
        <button
          onClick={() => setIsAdding(!isAdding)}
          className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-cyan-300 bg-cyan-500/10 hover:bg-cyan-500/20 rounded-xl border border-cyan-500/20 transition-all cursor-pointer shadow-sm hover:shadow active:scale-95"
        >
          <Plus className="w-3.5 h-3.5" />
          {isAdding ? 'Cancel' : 'Add Scheduled Cron'}
        </button>
      </div>

      {isAdding && (
        <form onSubmit={handleCreate} className="bg-black/60 p-4 rounded border border-cyan-500/30 space-y-3 relative z-10 transition-all">
          <h3 className="text-xs font-bold text-zinc-300 uppercase tracking-wider">New Cron Schedule Profile</h3>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-1">Job Name</label>
              <input
                type="text"
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder="e.g. Daily Status Report"
                required
                className="w-full text-xs p-2.5 bg-black border border-zinc-800 rounded-lg text-zinc-200 focus:outline-none focus:border-cyan-500 font-sans"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-1">
                Scheduler Engine
              </label>
              <select
                value={scheduleType}
                onChange={e => setScheduleType(e.target.value as 'interval' | 'cron')}
                className="w-full text-xs p-2.5 bg-black border border-zinc-800 rounded-lg text-zinc-300 focus:outline-none focus:border-cyan-500 font-sans"
              >
                <option value="interval">Interval Simulation (Seconds)</option>
                <option value="cron">Celery Beat Crontab / Cron</option>
              </select>
            </div>
            <div>
              {scheduleType === 'interval' ? (
                <>
                  <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-1">
                    Interval Duration
                  </label>
                  <select
                    value={intervalSec}
                    onChange={e => setIntervalSec(e.target.value)}
                    className="w-full text-xs p-2.5 bg-black border border-zinc-800 rounded-lg text-zinc-300 focus:outline-none focus:border-cyan-500 font-sans"
                  >
                    <option value="30">Every 30 seconds (Live Demo)</option>
                    <option value="60">Every 1 minute</option>
                    <option value="120">Every 2 minutes</option>
                    <option value="300">Every 5 minutes</option>
                    <option value="3600">Every 1 hour</option>
                  </select>
                </>
              ) : (
                <>
                  <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-1">
                    Cron / Celery Crontab Statement
                  </label>
                  <input
                    type="text"
                    value={cronExpression}
                    onChange={e => setCronExpression(e.target.value)}
                    placeholder="e.g. crontab(hour=9, minute=0) or 0 9 * * *"
                    required
                    className="w-full text-xs p-2.5 bg-black border border-zinc-800 rounded-lg text-zinc-200 focus:outline-none focus:border-cyan-500 font-mono"
                  />
                </>
              )}
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-1">Agent Action Command Objective</label>
            <textarea
              rows={2}
              value={objective}
              onChange={e => setObjective(e.target.value)}
              placeholder="Tell the agent exactly what to accomplish when triggered..."
              required
              className="w-full text-xs p-2.5 bg-black border border-zinc-800 rounded-lg text-zinc-200 focus:outline-none focus:border-cyan-500 font-sans"
            />
          </div>

          <div className="border-t border-zinc-800/80 pt-2.5">
            <span className="block text-[9px] font-bold text-zinc-500 uppercase tracking-widest mb-2">
              Action Blueprints Templates
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setName('Daily Status Report');
                  setScheduleType('cron');
                  setCronExpression('crontab(hour=9, minute=0)');
                  setObjective('Read report.md if it exists, compile high-level operational metrics (e.g. feedback averages), and write daily_status_report.md matching executive summary standards.');
                }}
                className="p-2.5 text-left bg-zinc-950/40 border border-zinc-900 hover:border-cyan-500/30 hover:bg-cyan-950/5 rounded-xl transition-all cursor-pointer group"
              >
                <div className="font-semibold text-[11px] text-zinc-305 group-hover:text-cyan-400 transition-colors">Daily Status Report Blueprint</div>
                <div className="text-[10px] text-zinc-500 mt-0.5">Loads metrics, compiles daily_status_report.md [crontab(hour=9, minute=0)]</div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setName('Hourly Feedback Digest');
                  setScheduleType('cron');
                  setCronExpression('0 * * * *');
                  setObjective('Read customer_feedback.json, compute average score, and write feedback_report.md.');
                }}
                className="p-2.5 text-left bg-zinc-950/40 border border-zinc-900 hover:border-cyan-500/30 hover:bg-cyan-950/5 rounded-xl transition-all cursor-pointer group"
              >
                <div className="font-semibold text-[11px] text-zinc-350 group-hover:text-cyan-400 transition-colors">Hourly Feedback Digest</div>
                <div className="text-[10px] text-zinc-500 mt-0.5">Processes updates, outputs feedback_report.md 每小时 [0 * * * *]</div>
              </button>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-zinc-800">
            <button
              type="submit"
              className="px-4 py-2 text-xs font-bold text-white bg-cyan-600 hover:bg-cyan-500 rounded-xl transition-all cursor-pointer shadow active:scale-95"
            >
              Start Schedule
            </button>
          </div>
        </form>
      )}

      {/* Bulk actions banner */}
      {checkedIds.length > 0 && (
        <div className="bg-cyan-950/20 border border-cyan-500/30 rounded-xl p-3 flex flex-wrap items-center justify-between gap-3 animate-fadeIn my-1">
          <div className="flex items-center gap-2">
            <span className="text-xs text-cyan-300 font-bold font-mono">
              {checkedIds.length} job(s) selected
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handleBulkTrigger}
              className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-cyan-300 bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/30 rounded transition-all cursor-pointer"
              title="Trigger all selected schedules immediately"
            >
              <Play className="w-2.5 h-2.5 fill-cyan-300" />
              <span>Bulk Run</span>
            </button>
            <button
              onClick={() => handleBulkToggleStatus(true)}
              className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-emerald-300 bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 rounded transition-all cursor-pointer"
              title="Enable all selected schedules animate-pulse"
            >
              <ToggleRight className="w-4 h-4 text-emerald-400" />
              <span>Enable Selected</span>
            </button>
            <button
              onClick={() => handleBulkToggleStatus(false)}
              className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-zinc-305 bg-zinc-500/15 hover:bg-zinc-500/25 border border-zinc-500/30 rounded transition-all cursor-pointer"
              title="Disable all selected schedules"
            >
              <ToggleLeft className="w-4 h-4 text-zinc-400" />
              <span>Disable Selected</span>
            </button>
            <button
              onClick={handleBulkDelete}
              className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold text-white bg-rose-700 hover:bg-rose-600 rounded transition-colors cursor-pointer"
              title="Delete all selected schedules"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Delete Selected</span>
            </button>
            <button
              onClick={clearChecked}
              className="px-2 py-1.5 text-xs text-zinc-405 hover:text-zinc-200 transition-colors cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Main Schedules Index Table list */}
      <div className="overflow-x-auto border border-zinc-800/80 rounded-xl bg-black/20">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="bg-black text-zinc-400 border-b border-zinc-800 uppercase tracking-wide text-[10px] font-bold">
              <th className="p-3 text-center w-10">
                <input
                  type="checkbox"
                  checked={schedules.length > 0 && schedules.every(s => checkedIds.includes(s.id))}
                  onChange={handleToggleSelectAll}
                  className="w-3.5 h-3.5 rounded text-cyan-600 bg-black border-zinc-800 focus:ring-0 focus:ring-offset-0 cursor-pointer"
                />
              </th>
              <th className="p-3">Job & Objective Parameters</th>
              <th className="p-3 text-center">Interval</th>
              <th className="p-3 text-center">Next Run Target</th>
              <th className="p-3 text-center text-zinc-400">Cycles</th>
              <th className="p-3 text-center">Trigger Mode</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-900">
            {schedules.length === 0 ? (
              <tr>
                <td colSpan={6} className="p-8 text-center text-zinc-500">
                  <Clock className="w-8 h-8 stroke-1 text-zinc-650 mx-auto mb-1" />
                  <p className="font-semibold text-zinc-400">No scheduled background jobs</p>
                </td>
              </tr>
            ) : (
              schedules.map(sched => (
                <tr key={sched.id} className="hover:bg-zinc-950/30 transition-colors bg-black/10">
                  <td className="p-3 text-center">
                    <input
                      type="checkbox"
                      checked={checkedIds.includes(sched.id)}
                      onChange={() => toggleCheck(sched.id)}
                      className="w-3.5 h-3.5 rounded text-cyan-600 bg-black border-zinc-800 focus:ring-0 focus:ring-offset-0 cursor-pointer"
                    />
                  </td>
                  <td className="p-3 space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-zinc-200 text-xs">{sched.name}</span>
                      <span className={`px-2 py-0.5 text-[9px] uppercase font-mono border rounded-full font-bold ${
                        sched.isActive 
                          ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' 
                          : 'bg-zinc-500/10 text-zinc-400 border-zinc-500/20'
                      }`}>
                        {sched.isActive ? 'Active' : 'Disabled'}
                      </span>
                    </div>
                    <p className="text-zinc-400 leading-normal max-w-sm font-sans">{sched.objective}</p>
                    {sched.lastRunAt && (
                      <div className="text-[10px] text-cyan-400 font-mono flex items-center gap-1 pt-0.5 animate-pulse">
                        <CheckCircle className="w-3 h-3" /> Last ran: {new Date(sched.lastRunAt).toLocaleTimeString()}
                      </div>
                    )}
                  </td>
                  <td className="p-3 text-center">
                    {sched.scheduleType === 'cron' ? (
                      <span className="font-mono bg-cyan-950/40 text-cyan-400 px-2.5 py-1 border border-cyan-800/40 rounded-lg text-[11px] whitespace-nowrap inline-block max-w-[160px] overflow-hidden text-ellipsis shadow-sm" title={sched.cronExpression}>
                        {sched.cronExpression}
                      </span>
                    ) : (
                      <span className="font-mono bg-zinc-900/50 text-zinc-400 px-2.5 py-1 border border-zinc-850 rounded-lg text-[11px] inline-block shadow-sm">
                        {sched.intervalSeconds}s
                      </span>
                    )}
                  </td>
                  <td className="p-3 text-center">
                    {sched.isActive ? (
                      <span className="font-mono bg-amber-500/10 text-amber-400 px-2 py-1 border border-amber-500/25 rounded font-semibold flex items-center justify-center gap-1 w-24 mx-auto text-[11px]">
                        <Timer className="w-3.5 h-3.5 animate-pulse" />
                        {getCountdown(sched.nextRunAt)}
                      </span>
                    ) : (
                      <span className="text-zinc-600 font-mono">—</span>
                    )}
                  </td>
                  <td className="p-3 text-center font-bold text-zinc-350 font-mono text-xs">
                    {sched.runCount}
                  </td>
                  <td className="p-3">
                    <div className="flex items-center justify-center gap-2">
                      <button
                        onClick={() => onUpdateSchedule({ id: sched.id, isActive: !sched.isActive })}
                        className={`p-1 rounded cursor-pointer transition-colors ${
                          sched.isActive ? 'text-cyan-400 hover:bg-zinc-950' : 'text-zinc-600 hover:bg-zinc-950'
                        }`}
                        title={sched.isActive ? 'Disable Schedule' : 'Enable Schedule'}
                      >
                        {sched.isActive ? <ToggleRight className="w-7 h-7" /> : <ToggleLeft className="w-7 h-7" />}
                      </button>
                      <button
                        onClick={() => onTriggerSchedule(sched.id)}
                        disabled={!sched.isActive}
                        className="px-2 py-1 text-[11px] bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-300 border border-cyan-500/30 font-semibold rounded cursor-pointer transition-all disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1"
                        title="Force Immediate Trigger"
                      >
                        <Play className="w-2.5 h-2.5 fill-cyan-300" />
                        Fire Run
                      </button>
                      <button
                        onClick={() => onDeleteSchedule(sched.id)}
                        className="p-1 hover:text-rose-400 text-zinc-600 transition-colors cursor-pointer"
                        title="Delete Schedule"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
