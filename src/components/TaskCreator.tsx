/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Target, Play, Lightbulb, HelpCircle, TableProperties } from 'lucide-react';

interface TaskCreatorProps {
  onTriggerRun: (objective: string, context?: Record<string, any>) => void;
  isRunActive: boolean;
}

export default function TaskCreator({ onTriggerRun, isRunActive }: TaskCreatorProps) {
  const [objective, setObjective] = useState('');
  const [tone, setTone] = useState('analytical');
  const [customKey, setCustomKey] = useState('');
  const [customValue, setCustomValue] = useState('');

  const taskPresets = [
    {
      title: 'Feedback Sentiment Synthesis',
      desc: 'Summarizes scores and remarks in customer_feedback.json into report.md',
      obj: 'Read customer_feedback.json. Run a calculations check to solve the average score out of all user comments, then synthesize a complete report.md summary file.'
    },
    {
      title: 'Settings Validation Report',
      desc: 'Audits config.ini and saves findings to custom_audit.txt',
      obj: 'Audit config.ini parameters to make sure the environment is correct. Write a comprehensive audit review to custom_audit.txt.'
    },
    {
      title: 'NVIDIA Stock and AI Grounding Trends',
      desc: 'Search tech trends, NVIDIA stocks, and write results.md',
      obj: 'Execute a web grounding query for NVIDIA stock prices and cloudoperations tech trends. Draft the findings concisely in a new document called results.md'
    }
  ];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!objective.trim()) return;

    const contextPayload: Record<string, any> = {
      tone: tone,
      triggeredAt: new Date().toISOString()
    };
    if (customKey && customValue) {
      contextPayload[customKey] = customValue;
    }

    onTriggerRun(objective, contextPayload);
    setObjective('');
    setCustomKey('');
    setCustomValue('');
  };

  return (
    <div id="task-creator" className="bg-black/40 backdrop-blur-md border border-zinc-950 rounded-2xl p-6 shadow-xl relative overflow-hidden group">
      <div className="absolute top-0 right-0 w-32 h-32 bg-cyan-500/5 rounded-full blur-3xl group-hover:bg-cyan-500/10 transition-all duration-500"></div>
      
      <div className="flex items-center gap-2 border-b border-zinc-950/80 pb-3 mb-4 relative z-10">
        <Target className="w-4 h-4 text-cyan-400" />
        <h2 className="font-display font-medium text-zinc-100 text-xs uppercase tracking-widest">Define Task Objective</h2>
      </div>

      {/* Preset Buttons */}
      <div className="relative z-10">
        <span className="block text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-2.5">
          Suggested Action Blueprints
        </span>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {taskPresets.map((preset, idx) => (
            <button
              key={idx}
              type="button"
              disabled={isRunActive}
              onClick={() => setObjective(preset.obj)}
              className="p-3 text-left bg-black/60 border border-zinc-950 hover:border-cyan-500/50 hover:bg-cyan-950/10 rounded-xl transition-all font-sans cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed group relative"
            >
              <div className="flex items-center gap-1.5 mb-1 text-zinc-200 font-semibold text-xs group-hover:text-cyan-400">
                <Lightbulb className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                <span>{preset.title}</span>
              </div>
              <p className="text-[10px] text-zinc-500 leading-relaxed font-sans">{preset.desc}</p>
            </button>
          ))}
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4 pt-3 relative z-10">
        <div>
          <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-1.5">
            Objective Directives Statement
          </label>
          <textarea
            rows={3}
            value={objective}
            onChange={e => setObjective(e.target.value)}
            placeholder="Tell the agent exactly what to accomplish (e.g. 'Read customer_feedback.json, compute average score, and write report.md')"
            required
            className="w-full text-xs p-3 bg-black border border-zinc-950 rounded-xl text-zinc-200 placeholder-zinc-700 min-h-[80px] focus:outline-none focus:border-cyan-500/60 focus:ring-1 focus:ring-cyan-500/10 font-sans resize-y transition-all"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-1.5">
              Communication Focus Profile
            </label>
            <select
              value={tone}
              onChange={e => setTone(e.target.value)}
              className="w-full text-xs p-2.5 bg-black border border-zinc-950 rounded-lg text-zinc-300 focus:outline-none focus:border-cyan-500/60 focus:ring-1 focus:ring-cyan-500/10 font-sans transition-all"
            >
              <option value="analytical">Analytical & Quantitative</option>
              <option value="concise">Bullet-point Concise</option>
              <option value="executive">Executive Summary</option>
              <option value="academic">Technical Review</option>
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-1.5 flex items-center justify-between">
              <span>Dynamic Keys Metadata</span>
              <span className="text-[9px] lowercase text-zinc-600 font-normal font-mono">optional kv-pair</span>
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Key"
                value={customKey}
                onChange={e => setCustomKey(e.target.value)}
                className="w-1/2 text-xs p-2.5 bg-black border border-zinc-950 rounded-lg text-zinc-200 focus:outline-none focus:border-cyan-500/60 focus:ring-1 focus:ring-cyan-500/10 font-mono placeholder-zinc-700 transition-all"
              />
              <input
                type="text"
                placeholder="Value"
                value={customValue}
                onChange={e => setCustomValue(e.target.value)}
                className="w-1/2 text-xs p-2.5 bg-black border border-zinc-950 rounded-lg text-zinc-200 focus:outline-none focus:border-cyan-500/60 focus:ring-1 focus:ring-cyan-500/10 font-sans placeholder-zinc-700 transition-all"
              />
            </div>
          </div>
        </div>

        <div className="flex justify-end pt-1">
          <button
            type="submit"
            disabled={isRunActive || !objective.trim()}
            className="w-full sm:w-auto px-5 py-3 font-semibold text-white bg-cyan-600 hover:bg-cyan-500 active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed rounded-xl transition-all flex items-center justify-center gap-2 shadow-[0_0_15px_rgba(6,182,212,0.25)] hover:shadow-[0_0_18px_rgba(6,182,212,0.4)] cursor-pointer text-xs uppercase tracking-wider"
          >
            <Play className="w-3.5 h-3.5 fill-white" />
            {isRunActive ? 'Queue Thread Occupied...' : 'Submit Mission To Worker Flow'}
          </button>
        </div>
      </form>
    </div>
  );
}
