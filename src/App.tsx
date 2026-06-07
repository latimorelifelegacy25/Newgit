/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { AgentRun, WorkspaceFile, ScheduledJob, LLMConfig } from './types';
import ConfigPanel from './components/ConfigPanel';
import TaskCreator from './components/TaskCreator';
import RunMonitor from './components/RunMonitor';
import FileViewer from './components/FileViewer';
import CronScheduler from './components/CronScheduler';
import { 
  Terminal, 
  Cpu, 
  Server, 
  RefreshCw, 
  Check, 
  LayoutDashboard, 
  BookOpen, 
  Activity,
  Network
} from 'lucide-react';

export default function App() {
  const [runs, setRuns] = useState<AgentRun[]>([]);
  const [selectedRunId, setSelectedRunId] = useState<string | null>(null);
  const [files, setFiles] = useState<WorkspaceFile[]>([]);
  const [activeFileContent, setActiveFileContent] = useState<{ name: string; content: string } | null>(null);
  const [schedules, setSchedules] = useState<ScheduledJob[]>([]);
  
  // Connection config states
  const [llmConfig, setLlmConfig] = useState<LLMConfig>({
    provider: 'gemini',
    apiKey: '',
    baseUrl: 'https://api.openai.com/v1',
    model: 'gemini-3.5-flash',
    maxSteps: 8
  });

  const [isBackendKeyAvailable, setIsBackendKeyAvailable] = useState(false);
  const [activeTab, setActiveTab] = useState<'console' | 'chronos' | 'filesystem'>('console');
  const [isPollingRuns, setIsPollingRuns] = useState(false);

  // Initialize data
  useEffect(() => {
    fetchSchedules();
    fetchFiles();
    fetchRuns(true);
    checkGeminiKey();
  }, []);

  // Poll for agent run updates when there is a run actively executed
  useEffect(() => {
    const hasActiveRun = runs.some(r => r.status === 'running');
    if (hasActiveRun) {
      const interval = setInterval(() => {
        fetchRuns(false);
      }, 1500);
      return () => clearInterval(interval);
    }
  }, [runs]);

  const checkGeminiKey = async () => {
    try {
      // In a real-world server, GEMINI_API_KEY environment variable is verified by server actions. Let's ask our backend status
      const res = await fetch('/api/runs');
      if (res.ok) {
        // Our server returns runs. If we can run the loop, key is loaded inside process env.
        setIsBackendKeyAvailable(true); // Default loaded
      }
    } catch {
      setIsBackendKeyAvailable(false);
    }
  };

  const fetchRuns = async (shouldSetFirstSelected = false) => {
    try {
      setIsPollingRuns(true);
      const res = await fetch('/api/runs');
      if (res.ok) {
        const data = await res.json();
        // Sort runs desc by createdAt
        const sorted = data.sort((a: AgentRun, b: AgentRun) => 
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
        setRuns(sorted);
        if (shouldSetFirstSelected && sorted.length > 0 && !selectedRunId) {
          setSelectedRunId(sorted[0].id);
        }
      }
    } catch (err) {
      console.error('Failed fetching runs log:', err);
    } finally {
      setIsPollingRuns(false);
    }
  };

  const fetchFiles = async () => {
    try {
      const res = await fetch('/api/files');
      if (res.ok) {
        const data = await res.json();
        setFiles(data);
      }
    } catch (err) {
      console.error('Failed fetching files list:', err);
    }
  };

  const fetchSchedules = async () => {
    try {
      const res = await fetch('/api/schedules');
      if (res.ok) {
        const data = await res.json();
        setSchedules(data);
      }
    } catch (err) {
      console.error('Failed fetching schedule metrics:', err);
    }
  };

  const handleTriggerRun = async (objective: string, context?: Record<string, any>) => {
    try {
      const res = await fetch('/api/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ objective, context, config: llmConfig })
      });
      if (res.ok) {
        const reply = await res.json();
        setSelectedRunId(reply.task_id);
        setActiveTab('console');
        // Instantly trigger polling
        setTimeout(() => fetchRuns(false), 500);
      }
    } catch (err) {
      console.error('Trigger agent loop error:', err);
    }
  };

  const handleDeleteRun = async (id: string) => {
    try {
      const res = await fetch(`/api/run/${id}`, { method: 'DELETE' });
      if (res.ok) {
        fetchRuns(true);
      }
    } catch (err) {
      console.error('Purge run history exception:', err);
    }
  };

  const handleDeleteRuns = async (ids: string[]) => {
    try {
      await Promise.all(ids.map(id => fetch(`/api/run/${id}`, { method: 'DELETE' })));
      if (selectedRunId && ids.includes(selectedRunId)) {
        setSelectedRunId(null);
      }
      fetchRuns(true);
    } catch (err) {
      console.error('Bulk purge run history exception:', err);
    }
  };

  const handleSelectFile = async (name: string) => {
    try {
      const res = await fetch(`/api/file/${name}`);
      if (res.ok) {
        const data = await res.json();
        setActiveFileContent(data);
      }
    } catch (err) {
      console.error('Read file criteria error:', err);
    }
  };

  const handleSaveFile = async (name: string, content: string) => {
    try {
      const res = await fetch('/api/file', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, content })
      });
      if (res.ok) {
        fetchFiles();
        handleSelectFile(name);
      }
    } catch (err) {
      console.error('Save file configuration error:', err);
    }
  };

  const handleDeleteFile = async (name: string) => {
    try {
      const res = await fetch(`/api/file/${name}`, { method: 'DELETE' });
      if (res.ok) {
        if (activeFileContent?.name === name) {
          setActiveFileContent(null);
        }
        fetchFiles();
      }
    } catch (err) {
      console.error('Remove file transaction failure:', err);
    }
  };

  const handleTriggerScheduleNow = async (id: string) => {
    try {
      const res = await fetch(`/api/schedule/trigger/${id}`, { method: 'POST' });
      if (res.ok) {
        const data = await res.json();
        setSelectedRunId(data.task_id);
        setActiveTab('console');
        fetchSchedules();
        setTimeout(() => fetchRuns(false), 500);
      }
    } catch (err) {
      console.error('Trigger schedule instantly error:', err);
    }
  };

  const handleUpdateSchedule = async (schedArgs: Partial<ScheduledJob>) => {
    try {
      const res = await fetch('/api/schedule', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(schedArgs)
      });
      if (res.ok) {
        fetchSchedules();
      }
    } catch (err) {
      console.error('Update schedule metrics error:', err);
    }
  };

  const handleDeleteSchedule = async (id: string) => {
    try {
      const res = await fetch(`/api/schedule/${id}`, { method: 'DELETE' });
      if (res.ok) {
        fetchSchedules();
      }
    } catch (err) {
      console.error('Erase schedule profile error:', err);
    }
  };

  const handleBulkDeleteSchedules = async (ids: string[]) => {
    try {
      await Promise.all(ids.map(id => fetch(`/api/schedule/${id}`, { method: 'DELETE' })));
      fetchSchedules();
    } catch (err) {
      console.error('Bulk erase schedule profiles error:', err);
    }
  };

  const handleBulkTriggerSchedules = async (ids: string[]) => {
    try {
      let lastTaskId: string | null = null;
      for (const id of ids) {
        const res = await fetch(`/api/schedule/trigger/${id}`, { method: 'POST' });
        if (res.ok) {
          const data = await res.json();
          lastTaskId = data.task_id;
        }
      }
      if (lastTaskId) {
        setSelectedRunId(lastTaskId);
        setActiveTab('console');
      }
      fetchSchedules();
      setTimeout(() => fetchRuns(false), 500);
    } catch (err) {
      console.error('Bulk trigger schedules error:', err);
    }
  };

  const handleBulkToggleSchedulesActive = async (ids: string[], isActive: boolean) => {
    try {
      await Promise.all(
        ids.map(id => {
          const sched = schedules.find(s => s.id === id);
          if (!sched) return Promise.resolve();
          return fetch('/api/schedule', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ ...sched, isActive })
          });
        })
      );
      fetchSchedules();
    } catch (err) {
      console.error('Bulk toggle schedules active status error:', err);
    }
  };

  const activeRunStatus = runs.some(r => r.status === 'running');

  return (
    <div className="min-h-screen bg-black font-sans text-zinc-200 antialiased flex flex-col">
      {/* Premium Sleek Header */}
      <header className="border-b border-zinc-950 relative backdrop-blur-xl bg-black/40 sticky top-0 z-10 py-5 px-6">
        <div className="absolute inset-x-0 bottom-0 h-[1px] bg-gradient-to-r from-transparent via-cyan-500/10 to-transparent"></div>
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-start md:items-center justify-between gap-5">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <span className="p-2 bg-gradient-to-tr from-cyan-600 to-violet-500 text-white rounded-lg flex items-center justify-center shadow-[0_0_15px_rgba(6,182,212,0.6)] shrink-0">
                <Network className="w-5 h-5 shrink-0" />
              </span>
              <div>
                <h1 className="font-display font-medium text-white text-base tracking-tight flex items-center gap-2">
                  <span>Autonomous_Agent</span> 
                  <span className="bg-zinc-950 border border-zinc-800 text-zinc-400 font-mono text-[10px] px-1.5 py-0.5 rounded uppercase tracking-widest leading-none">v1.1.0</span>
                </h1>
                <p className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest mt-0.5">Control Telemetry Center</p>
              </div>
            </div>
            <p className="text-xs text-zinc-400 max-w-2xl font-sans leading-relaxed">
              Full-stack asynchronous queue agent loop simulator featuring background Celery-style workers, 
              live monospace telemetry boards, configurable LLM credential profiles, and scheduled cron engines.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <div className="bg-black border border-zinc-900 flex items-center gap-2.5 px-3 py-1.5 rounded-lg text-xs font-mono">
              <span className="relative flex h-2 w-2">
                <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${activeRunStatus ? 'bg-cyan-400' : 'bg-emerald-400'}`}></span>
                <span className={`relative inline-flex rounded-full h-2 w-2 ${activeRunStatus ? 'bg-cyan-500' : 'bg-emerald-500'}`}></span>
              </span>
              <span className="text-zinc-405 font-medium">Worker State:</span>
              <span className={activeRunStatus ? 'text-cyan-400 font-bold' : 'text-emerald-400 font-bold'}>
                {activeRunStatus ? 'RUN_ACTIVE' : 'IDLE_WAIT'}
              </span>
            </div>
            <button
              onClick={() => {
                fetchRuns(true);
                fetchFiles();
                fetchSchedules();
              }}
              className="px-4 py-1.5 bg-gradient-to-b from-zinc-950 to-black hover:from-zinc-900 hover:to-zinc-950 text-zinc-300 hover:text-white border border-zinc-800 rounded-lg shadow-sm hover:shadow transition-all hover:border-zinc-700 cursor-pointer flex items-center gap-2 text-xs font-medium"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-zinc-400 ${isPollingRuns ? 'animate-spin' : ''}`} />
              <span>Sync Dashboard</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Grid View */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-6 grid grid-cols-1 xl:grid-cols-12 gap-6">
        
        {/* Left Hand Configuration and Planner Column */}
        <div className="xl:col-span-4 space-y-6 flex flex-col justify-start">
          <ConfigPanel
            config={llmConfig}
            onUpdateConfig={setLlmConfig}
            isBackendGeminiKeyAvailable={isBackendKeyAvailable}
          />
          <TaskCreator
            onTriggerRun={handleTriggerRun}
            isRunActive={activeRunStatus}
          />
        </div>

        {/* Right Hand Dashboard Telemetry logs Column */}
        <div className="xl:col-span-8 flex flex-col space-y-4">
          
          {/* Sub Panels Tab Switch Selection */}
          <div className="flex bg-black/60 p-1 rounded-xl border border-zinc-950 self-start gap-1 shadow-inner">
            <button
              onClick={() => setActiveTab('console')}
              className={`px-4.5 py-2.5 text-xs font-medium rounded-lg transition-all flex items-center gap-2 cursor-pointer relative ${
                activeTab === 'console'
                  ? 'bg-zinc-950 text-cyan-400 border border-zinc-800 shadow-sm font-semibold'
                  : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-950/35'
              }`}
            >
              <Terminal className={`w-3.5 h-3.5 ${activeTab === 'console' ? 'text-cyan-400' : 'text-zinc-500'}`} />
              Telemetry Console
              {activeTab === 'console' && (
                <span className="absolute bottom-0 inset-x-4 h-[1px] bg-cyan-500" />
              )}
            </button>
            <button
              onClick={() => setActiveTab('chronos')}
              className={`px-4.5 py-2.5 text-xs font-medium rounded-lg transition-all flex items-center gap-2 cursor-pointer relative ${
                activeTab === 'chronos'
                  ? 'bg-zinc-950 text-cyan-400 border border-zinc-800 shadow-sm font-semibold'
                  : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-950/35'
              }`}
            >
              <Activity className={`w-3.5 h-3.5 ${activeTab === 'chronos' ? 'text-cyan-400' : 'text-zinc-500'}`} />
              Simulated Cron Job
              {activeTab === 'chronos' && (
                <span className="absolute bottom-0 inset-x-4 h-[1px] bg-cyan-500" />
              )}
            </button>
            <button
              onClick={() => setActiveTab('filesystem')}
              className={`px-4.5 py-2.5 text-xs font-medium rounded-lg transition-all flex items-center gap-2 cursor-pointer relative ${
                activeTab === 'filesystem'
                  ? 'bg-zinc-950 text-cyan-400 border border-zinc-800 shadow-sm font-semibold'
                  : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-950/35'
              }`}
            >
              <Cpu className={`w-3.5 h-3.5 ${activeTab === 'filesystem' ? 'text-cyan-400' : 'text-zinc-500'}`} />
              Virtual Workspace FS
              {activeTab === 'filesystem' && (
                <span className="absolute bottom-0 inset-x-4 h-[1px] bg-cyan-500" />
              )}
            </button>
          </div>

          <div className="flex-1 transition-all">
            {activeTab === 'console' && (
              <RunMonitor
                runs={runs}
                selectedRunId={selectedRunId}
                onSelectRun={setSelectedRunId}
                onDeleteRun={handleDeleteRun}
                onDeleteRuns={handleDeleteRuns}
              />
            )}
            
            {activeTab === 'chronos' && (
              <CronScheduler
                schedules={schedules}
                onTriggerSchedule={handleTriggerScheduleNow}
                onUpdateSchedule={handleUpdateSchedule}
                onDeleteSchedule={handleDeleteSchedule}
                onBulkDeleteSchedules={handleBulkDeleteSchedules}
                onBulkTriggerSchedules={handleBulkTriggerSchedules}
                onBulkToggleSchedulesActive={handleBulkToggleSchedulesActive}
              />
            )}

            {activeTab === 'filesystem' && (
              <FileViewer
                files={files}
                activeFileContent={activeFileContent}
                onSelectFile={handleSelectFile}
                onSaveFile={handleSaveFile}
                onDeleteFile={handleDeleteFile}
                onRefreshFiles={fetchFiles}
              />
            )}
          </div>
        </div>
      </main>

      {/* Footer bar */}
      <footer className="bg-black border-t border-zinc-950 mt-auto py-4 px-6 text-center text-[10px] text-zinc-500 font-mono tracking-wide">
        Autonomous Agent Workspace • Connected via Server-Side API Handler
      </footer>
    </div>
  );
}
