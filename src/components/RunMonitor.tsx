/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { AgentRun, AgentStep } from '../types';
import { 
  Terminal, 
  Cpu, 
  Clock, 
  Layers, 
  Play, 
  CheckCircle, 
  AlertTriangle, 
  XOctagon, 
  ChevronRight, 
  FolderOpen, 
  Globe, 
  Code, 
  Lightbulb, 
  Trash2,
  ListRestart,
  Search,
  HelpCircle
} from 'lucide-react';

interface RunMonitorProps {
  runs: AgentRun[];
  selectedRunId: string | null;
  onSelectRun: (id: string) => void;
  onDeleteRun: (id: string) => void;
  onDeleteRuns?: (ids: string[]) => Promise<void>;
}

export default function RunMonitor({
  runs,
  selectedRunId,
  onSelectRun,
  onDeleteRun,
  onDeleteRuns
}: RunMonitorProps) {
  const [searchQuery, setSearchQuery] = React.useState('');
  const [checkedIds, setCheckedIds] = React.useState<string[]>([]);

  const filteredRuns = runs.filter(run =>
    run.objective.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const toggleCheck = (id: string) => {
    setCheckedIds(prev =>
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    );
  };

  const clearChecked = () => {
    setCheckedIds([]);
  };

  const handleToggleSelectAll = () => {
    const allFilteredIds = filteredRuns.map(r => r.id);
    const isAllSelected = allFilteredIds.length > 0 && allFilteredIds.every(id => checkedIds.includes(id));

    if (isAllSelected) {
      setCheckedIds(prev => prev.filter(id => !allFilteredIds.includes(id)));
    } else {
      setCheckedIds(prev => {
        const toAdd = allFilteredIds.filter(id => !prev.includes(id));
        return [...prev, ...toAdd];
      });
    }
  };

  const handleBulkDelete = async () => {
    if (checkedIds.length === 0) return;
    if (onDeleteRuns) {
      await onDeleteRuns(checkedIds);
    } else {
      for (const id of checkedIds) {
        onDeleteRun(id);
      }
    }
    setCheckedIds([]);
  };

  const selectedRun = runs.find(r => r.id === selectedRunId) || filteredRuns[0] || runs[0];

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'running':
        return (
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 text-[10px] font-mono font-bold text-cyan-400 bg-cyan-500/10 border border-cyan-500/20 rounded animate-pulse">
            <span className="w-1.5 h-1.5 bg-cyan-500 rounded-full inline-block animate-ping" />
            RUNNING
          </span>
        );
      case 'completed':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-mono font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 rounded">
            SUCCESS
          </span>
        );
      case 'failed':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-mono font-bold text-rose-400 bg-rose-500/10 border border-rose-500/20 rounded">
            FAILED
          </span>
         );
      case 'cancelled':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-mono font-bold text-amber-450 bg-amber-500/10 border border-amber-500/20 rounded">
            TERMINATED
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-mono font-bold text-zinc-400 bg-zinc-500/10 border border-zinc-500/20 rounded">
            PENDING
          </span>
        );
    }
  };

  const getToolIcon = (toolName?: string) => {
    if (!toolName) return <Cpu className="w-4 h-4 text-zinc-500" />;
    switch (toolName) {
      case 'write_file':
        return <Layers className="w-4 h-4 text-cyan-400" />;
      case 'read_file':
        return <FolderOpen className="w-4 h-4 text-amber-450" />;
      case 'google_search':
        return <Globe className="w-4 h-4 text-cyan-400" />;
      case 'execute_script':
        return <Code className="w-4 h-4 text-emerald-400" />;
      case 'web_scrape':
        return <Globe className="w-4 h-4 text-teal-400" />;
      default:
        return <Cpu className="w-4 h-4 text-cyan-400" />;
    }
  };

  return (
    <div id="run-monitor" className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Run Selection History Panel */}
      <div className="lg:col-span-4 bg-black/40 backdrop-blur-md border border-zinc-950 rounded-2xl p-4.5 shadow-xl flex flex-col h-[520px]">
        <div className="flex items-center justify-between mb-4.5 border-b border-zinc-950 pb-2.5">
          <h3 className="font-display font-medium text-zinc-100 text-xs flex items-center gap-1.5 uppercase tracking-widest">
            <ListRestart className="w-3.5 h-3.5 text-cyan-400" />
            Runs Registry Queue
          </h3>
          <span className="text-[9px] bg-zinc-950/80 border border-zinc-800 px-2 py-0.5 font-mono text-zinc-400 rounded-md font-semibold tracking-wide uppercase">
            {searchQuery ? `${filteredRuns.length}/${runs.length}` : `${runs.length} Runs`}
          </span>
        </div>

        {runs.length > 0 && (
          <div className="space-y-2.5 shrink-0 mb-3">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-zinc-550 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Search objectives..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full text-xs pl-8.5 pr-3 py-2 bg-black/80 border border-zinc-950 focus:border-cyan-500/60 focus:ring-1 focus:ring-cyan-500/10 rounded-xl text-zinc-200 placeholder-zinc-700 font-sans transition-all focus:outline-none"
              />
            </div>
            
            <div className="flex items-center justify-between px-1 text-[11px] text-zinc-400 select-none">
              <label className="flex items-center gap-1.5 cursor-pointer hover:text-zinc-200">
                <input
                  type="checkbox"
                  checked={filteredRuns.length > 0 && filteredRuns.every(r => checkedIds.includes(r.id))}
                  onChange={handleToggleSelectAll}
                  className="w-3 h-3 rounded text-cyan-600 bg-black border-zinc-800 focus:ring-0 focus:ring-offset-0 cursor-pointer"
                />
                <span>Select All ({filteredRuns.length})</span>
              </label>
              {checkedIds.length > 0 && (
                <button
                  onClick={clearChecked}
                  className="text-zinc-500 hover:text-zinc-300 text-[10px]"
                >
                  Deselect All ({checkedIds.length})
                </button>
              )}
            </div>

            {checkedIds.length > 0 && (
              <div className="bg-rose-950/20 border border-rose-900/45 rounded p-2 flex items-center justify-between gap-2 animate-fadeIn">
                <span className="text-[11px] text-rose-300 font-semibold font-mono">
                  {checkedIds.length} run(s) selected
                </span>
                <div className="flex gap-1.5">
                  <button
                    onClick={handleBulkDelete}
                    className="flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold text-white bg-rose-700 hover:bg-rose-600 rounded transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3" />
                    Delete Selected
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {runs.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center p-6 text-zinc-500">
            <Terminal className="w-10 h-10 stroke-1 mb-2 text-zinc-600" />
            <p className="text-xs font-semibold">Buffer queue is empty</p>
            <p className="text-[11px] text-zinc-500 mt-1 leading-relaxed">
              Define and submit an objective to witness the live agent planning loop and output files.
            </p>
          </div>
        ) : filteredRuns.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center p-6 text-zinc-500">
            <Search className="w-8 h-8 stroke-1 mb-2 text-zinc-600" />
            <p className="text-xs font-semibold text-zinc-400">No matches found</p>
            <p className="text-[11px] text-zinc-500 mt-1 leading-relaxed">
              No task runs match your current objective search filter.
            </p>
          </div>
        ) : (
           <div className="flex-1 overflow-y-auto space-y-2.5 pr-1.5 scrollbar-thin">
            {filteredRuns.map(run => {
              const isSelected = selectedRunId ? run.id === selectedRunId : run.id === (filteredRuns[0]?.id || runs[0]?.id);
              const isChecked = checkedIds.includes(run.id);
              return (
                <div
                  key={run.id}
                  onClick={() => onSelectRun(run.id)}
                  className={`p-3.5 rounded-xl border text-left cursor-pointer transition-all duration-200 flex gap-3 items-start relative overflow-hidden group/item ${
                    isSelected
                      ? 'bg-cyan-950/15 border-cyan-500/30 shadow-[0_0_15px_rgba(6,182,212,0.08)]'
                      : 'bg-black/50 hover:bg-zinc-950/45 border-zinc-950 hover:border-zinc-800'
                  }`}
                >
                  {isSelected && (
                    <div className="absolute left-0 top-0 bottom-0 w-[3px] bg-cyan-500 rounded-r-sm"></div>
                  )}
                  <div className="pt-1.5 shrink-0" onClick={(e) => e.stopPropagation()}>
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => toggleCheck(run.id)}
                      className="w-3.5 h-3.5 rounded text-cyan-600 bg-black border-zinc-800 focus:ring-0 focus:ring-offset-0 cursor-pointer accent-cyan-600"
                    />
                  </div>
                  
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between items-center gap-2 mb-1">
                      <span className="text-[9px] uppercase font-bold text-zinc-500 font-mono tracking-wider">
                        {run.id}
                      </span>
                      <span className="text-[9px] text-zinc-500 font-mono">
                        {new Date(run.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                      </span>
                    </div>
                    <h4 className="text-xs font-semibold text-zinc-200 line-clamp-1 mb-2.5 font-sans group-hover/item:text-cyan-400 transition-colors">
                      {run.objective}
                    </h4>
                    <div className="flex items-center justify-between gap-1.5/item">
                      <span className="text-[10px] text-zinc-500 font-mono">
                        Steps: {run.steps.filter(s => s.thought).length}
                      </span>
                      <div className="flex items-center gap-2">
                        {getStatusBadge(run.status)}
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteRun(run.id);
                          }}
                          className="p-1 hover:text-rose-450 text-zinc-600 hover:bg-rose-955/20 rounded-md transition-all cursor-pointer"
                          title="Purge Log"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Main Execution Board detail */}
      <div className="lg:col-span-8 bg-black/40 backdrop-blur-md border border-zinc-950 rounded-2xl p-5 shadow-xl flex flex-col h-[520px] text-zinc-200">
        {!selectedRun ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center p-6 text-zinc-500">
            <Terminal className="w-12 h-12 stroke-1 text-zinc-700 mb-3 animate-pulse" />
            <p className="text-sm font-semibold text-zinc-400">No Mission Trace Selected</p>
            <p className="text-xs text-zinc-600 mt-1.5 max-w-xs leading-relaxed">Please select an existing task run from the registry queue panel to observe active system logs.</p>
          </div>
        ) : (
          <div className="flex-1 flex flex-col overflow-hidden">
            {/* Header dashboard stats */}
            <div className="border-b border-zinc-950 pb-4 mb-4 shrink-0">
              <div className="flex items-start justify-between gap-4 mb-2.5">
                <div>
                  <div className="flex items-center gap-1.5 text-cyan-400 text-[10px] font-bold font-mono uppercase tracking-widest">
                    <Terminal className="w-3.5 h-3.5 text-cyan-400" />
                    <span>Live Telemetry Streams • {selectedRun.id}</span>
                  </div>
                  <h3 className="font-display font-medium text-white text-sm mt-1 line-clamp-2 leading-relaxed">
                    "{selectedRun.objective}"
                  </h3>
                </div>
                <div className="shrink-0 pt-1">
                  {getStatusBadge(selectedRun.status)}
                </div>
              </div>

              {/* Stat strips */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-2">
                <div className="bg-black/60 p-2.5 rounded-xl border border-zinc-950">
                  <span className="block text-[8px] text-zinc-500 uppercase font-bold tracking-widest font-mono">Carrier Node</span>
                  <span className="font-mono text-[11px] text-cyan-300 font-semibold truncate block mt-0.5">
                    {selectedRun.config.model}
                  </span>
                </div>
                <div className="bg-black/60 p-2.5 rounded-xl border border-zinc-950">
                  <span className="block text-[8px] text-zinc-500 uppercase font-bold tracking-widest font-mono">Process Stage</span>
                  <span className={`font-mono text-[11px] font-semibold block mt-0.5 uppercase tracking-wider ${
                    selectedRun.status === 'completed' ? 'text-emerald-400' :
                    selectedRun.status === 'running' ? 'text-cyan-400 animate-pulse' : 'text-zinc-400'
                  }`}>
                    {selectedRun.status}
                  </span>
                </div>
                <div className="bg-black/60 p-2.5 rounded-xl border border-zinc-950">
                  <span className="block text-[8px] text-zinc-500 uppercase font-bold tracking-widest font-mono">Process Time</span>
                  <span className="font-mono text-[11px] text-zinc-300 font-semibold flex items-center justify-center gap-1 mt-0.5">
                    <Clock className="w-3 h-3 text-zinc-550 shrink-0" />
                    {selectedRun.elapsedSeconds}s
                  </span>
                </div>
                <div className="bg-black/60 p-2.5 rounded-xl border border-zinc-950">
                  <span className="block text-[8px] text-zinc-500 uppercase font-bold tracking-widest font-mono">Trace Iterations</span>
                  <span className="font-mono text-[11px] text-zinc-300 font-semibold block mt-0.5">
                    {selectedRun.steps.filter(s => s.thought).length} Cycles
                  </span>
                </div>
              </div>
            </div>

            {/* Steps Scroller Console log */}
            <div className="flex-1 overflow-y-auto space-y-4 pr-1 mb-2 font-mono text-xs">
              {selectedRun.steps.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-zinc-500 py-12">
                  <div className="flex items-center gap-2 mb-1 text-zinc-400 font-semibold font-display text-sm">
                    <span className="w-2 h-2 rounded-full bg-cyan-500 animate-ping inline-block" />
                    Connecting to Queue Stream...
                  </div>
                  <p className="text-[11px] leading-relaxed text-center px-4 max-w-sm">
                    Waiting for worker processes to pick up this objective, trigger planning matrices, and stream back findings.
                  </p>
                </div>
              ) : (
                selectedRun.steps.map((step, idx) => {
                  const isLast = idx === selectedRun.steps.length - 1;
                  return (
                    <div 
                      key={idx} 
                      className={`p-3 rounded border ${
                        step.error ? 'bg-rose-950/20 border-rose-900/50' : 
                        step.action === 'finish' ? 'bg-emerald-950/20 border-emerald-900/50' : 'bg-zinc-950/20 border-zinc-900 hover:bg-zinc-950/30'
                      } transition-all space-y-2`}
                    >
                      {/* Step Header */}
                      <div className="flex items-center justify-between text-[11px] font-bold border-b border-zinc-900 pb-1.5 mb-1.5">
                        <span className="flex items-center gap-1.5 text-cyan-400 font-mono">
                          <Lightbulb className="w-3.5 h-3.5 text-cyan-400" />
                          AGENT TICK #{step.step}
                        </span>
                        <span className="text-zinc-500 font-normal font-mono">
                          {step.timestamp ? new Date(step.timestamp).toLocaleTimeString() : ''}
                        </span>
                      </div>

                      {/* Thoughts */}
                      <div className="text-zinc-300 leading-relaxed pl-1 font-sans">
                        <span className="text-zinc-400 font-mono font-bold">Thought process: </span>
                        {step.thought}
                      </div>

                      {/* Tool selection details */}
                      {step.action === 'tool' && (
                        <div className="bg-zinc-950/95 p-2.5 rounded border border-zinc-800 space-y-1 my-1.5 font-mono">
                          <div className="flex items-center gap-1.5 text-cyan-400 text-[11px] font-bold relative group">
                            {getToolIcon(step.tool_name)}
                            <span className="uppercase tracking-wider">Tool Action Invoked: {step.tool_name}</span>
                            {step.tool_name === 'web_scrape' && (
                              <div className="relative inline-block ml-1">
                                <HelpCircle className="w-3.5 h-3.5 text-cyan-400 cursor-help" />
                                <div className="absolute left-0 bottom-full mb-2 hidden group-hover:block w-64 p-3 bg-black text-[11px] text-zinc-350 font-sans normal-case rounded border border-zinc-800 shadow-xl z-50 leading-relaxed font-normal">
                                  <p className="font-bold text-cyan-400 mb-1 flex items-center gap-1">
                                    <Globe className="w-3.5 h-3.5" /> Web Scrape Status Info
                                  </p>
                                  <p className="mb-1.5">
                                    <strong className="text-amber-400">Rate Limiting:</strong> Web servers apply request density limits. Rapid successive scraping of the same remote host may trigger temporary IP blocks, HTTP 429 status codes, or captcha gates.
                                  </p>
                                  <p>
                                    <strong className="text-amber-400">Timeout behavior:</strong> Requests can timeout if the remote server responds slow. Handled with explicit HTTP timeouts and a 3-try exponential backoff automatic retry configuration (1s, 2s, 4s delays).
                                  </p>
                                </div>
                              </div>
                            )}
                          </div>
                          {step.tool_args && Object.keys(step.tool_args).length > 0 && (
                            <div className="text-[11px] text-zinc-500 mt-1 overflow-x-auto select-text font-mono">
                              <span className="text-zinc-600">arguments:</span> {JSON.stringify(step.tool_args, null, 2)}
                            </div>
                          )}
                        </div>
                      )}

                      {/* Monospace Observation Display */}
                      {step.observation !== undefined && (
                        <div className="bg-black rounded p-2.5 border border-zinc-900 space-y-1">
                          <div className="text-[10px] text-zinc-500 font-bold uppercase tracking-wider flex items-center justify-between">
                            <span>Observation Output</span>
                            <span className="text-emerald-500 uppercase text-[9px] font-mono tracking-widest terminal-accent-glow">✓ raw logs</span>
                          </div>
                          <pre className="text-emerald-400 whitespace-pre-wrap font-mono text-[11px] leading-relaxed max-h-40 overflow-y-auto select-text break-all">
                            {step.observation}
                          </pre>
                        </div>
                      )}

                      {/* Error report if any */}
                      {step.error && (
                        <div className="bg-rose-950/40 rounded p-2.5 border border-rose-900/60 mt-1">
                          <span className="font-bold text-rose-400 block text-[11px] uppercase">Execution Failure</span>
                          <p className="text-rose-300 font-mono text-xs">{step.error}</p>
                        </div>
                      )}
                    </div>
                  );
                })
              )}

              {/* Outcome summary at footer */}
              {selectedRun.status === 'completed' && selectedRun.finalOutcome && (
                <div className="bg-cyan-950/15 border border-cyan-500/30 rounded-lg p-4 space-y-2 mt-4">
                  <div className="flex items-center gap-1.5 text-cyan-300 font-bold font-display uppercase tracking-wider text-[11px]">
                    <CheckCircle className="w-4 h-4 text-cyan-400" />
                    <span>FINAL OUTCOME ARCHIVE STATEMENT</span>
                  </div>
                  <p className="text-cyan-100 font-sans leading-relaxed text-xs select-text">
                    {selectedRun.finalOutcome}
                  </p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
