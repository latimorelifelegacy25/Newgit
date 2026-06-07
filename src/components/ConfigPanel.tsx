/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { LLMConfig, LLMProvider } from '../types';
import { Settings, Shield, Cpu, RefreshCw, Layers } from 'lucide-react';

interface ConfigPanelProps {
  config: LLMConfig;
  onUpdateConfig: (newConfig: LLMConfig) => void;
  isBackendGeminiKeyAvailable: boolean;
}

export default function ConfigPanel({
  config,
  onUpdateConfig,
  isBackendGeminiKeyAvailable
}: ConfigPanelProps) {
  const [provider, setProvider] = useState<LLMProvider>(config.provider);
  const [apiKey, setApiKey] = useState(config.apiKey);
  const [baseUrl, setBaseUrl] = useState(config.baseUrl);
  const [model, setModel] = useState(config.model);
  const [maxSteps, setMaxSteps] = useState(config.maxSteps);

  const [savedMsg, setSavedMsg] = useState(false);

  const applyPreset = (preset: 'gemini' | 'kimi' | 'genspark') => {
    if (preset === 'gemini') {
      setProvider('gemini');
      setBaseUrl('');
      setModel('gemini-3.5-flash');
      setMaxSteps(8);
    } else if (preset === 'kimi') {
      setProvider('openai_compatible');
      setBaseUrl('https://api.moonshot.cn/v1');
      setModel('moonshot-v1-8k');
      setMaxSteps(8);
    } else if (preset === 'genspark') {
      setProvider('openai_compatible');
      setBaseUrl('https://api.genspark.ai/v1');
      setModel('genspark-agent');
      setMaxSteps(8);
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateConfig({
      provider,
      apiKey,
      baseUrl,
      model,
      maxSteps: Number(maxSteps)
    });
    setSavedMsg(true);
    setTimeout(() => setSavedMsg(false), 3000);
  };

  return (
    <div id="config-panel" className="bg-black/40 backdrop-blur-md border border-zinc-950 rounded-2xl p-6 shadow-xl relative overflow-hidden group">
      <div className="absolute top-0 right-0 w-32 h-32 bg-cyan-500/5 rounded-full blur-3xl group-hover:bg-cyan-500/10 transition-all duration-500"></div>
      
      <div className="flex items-center justify-between mb-5 border-b border-zinc-950/80 pb-3 relative z-10">
        <div className="flex items-center gap-2">
          <Settings className="w-4 h-4 text-cyan-400" />
          <h2 className="font-display font-medium text-zinc-100 text-xs uppercase tracking-widest">Connection Setup</h2>
        </div>
        <div className="flex gap-1 bg-zinc-950/50 p-0.5 rounded-lg border border-zinc-950">
          <button
            type="button"
            onClick={() => applyPreset('gemini')}
            className={`px-2 py-1 text-[10px] font-medium rounded-md transition-all cursor-pointer ${
              provider === 'gemini' 
                ? 'bg-cyan-600 text-white font-semibold' 
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            Gemini
          </button>
          <button
            type="button"
            onClick={() => applyPreset('kimi')}
            className={`px-2 py-1 text-[10px] font-medium rounded-md transition-all cursor-pointer ${
              provider === 'openai_compatible' && baseUrl.includes('moonshot')
                ? 'bg-cyan-600 text-white font-semibold'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            Kimi
          </button>
          <button
            type="button"
            onClick={() => applyPreset('genspark')}
            className={`px-2 py-1 text-[10px] font-medium rounded-md transition-all cursor-pointer ${
              provider === 'openai_compatible' && baseUrl.includes('genspark')
                ? 'bg-cyan-600 text-white font-semibold'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            Genspark
          </button>
        </div>
      </div>

      <form onSubmit={handleSave} className="space-y-4 relative z-10 font-sans">
        {/* State Indicators */}
        <div className="bg-black/60 rounded-xl p-3 text-xs space-y-2 border border-zinc-950">
          <div className="flex items-center justify-between">
            <span className="text-zinc-400 font-medium flex items-center gap-1">
              <Shield className="w-3.5 h-3.5 text-cyan-400" /> Key Status:
            </span>
            <span className={`px-2 py-0.5 rounded-md font-mono font-bold text-[9px] uppercase tracking-wide border ${
              isBackendGeminiKeyAvailable 
                ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' 
                : 'bg-amber-500/10 text-amber-400 border-amber-500/20'
            }`}>
              {isBackendGeminiKeyAvailable ? 'Raw Key Active' : 'Offline Simulator'}
            </span>
          </div>
          <p className="text-[10px] text-zinc-500 leading-relaxed font-sans">
            {isBackendGeminiKeyAvailable 
              ? 'The system successfully loaded a server-side GEMINI_API_KEY. Gemini models will execute real code, queries, and background summarization.' 
              : 'Keys not provided. Running in high-fidelity Sandbox Simulation mode—completely safe, sandbox processes with identical structures.'}
          </p>
        </div>

        <div>
          <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-2">Carrier Engine</label>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                setProvider('gemini');
                setModel('gemini-3.5-flash');
              }}
              className={`p-2 bg-black text-xs rounded-xl border font-medium cursor-pointer transition-all flex items-center justify-center gap-1.5 ${
                provider === 'gemini'
                  ? 'border-cyan-500/60 bg-cyan-500/5 text-cyan-300'
                  : 'border-zinc-950 hover:bg-zinc-950 text-zinc-400 hover:border-zinc-800'
              }`}
            >
              <Cpu className="w-4 h-4 text-cyan-400" />
              Gemini
            </button>
            <button
              type="button"
              onClick={() => {
                setProvider('openai_compatible');
                if (baseUrl === '') setBaseUrl('https://api.openai.com/v1');
                if (model.startsWith('gemini')) setModel('gpt-4o-mini');
              }}
              className={`p-2 bg-black text-xs rounded-xl border font-medium cursor-pointer transition-all flex items-center justify-center gap-1.5 ${
                provider === 'openai_compatible'
                  ? 'border-cyan-500/60 bg-cyan-500/5 text-cyan-300'
                  : 'border-zinc-950 hover:bg-zinc-950 text-zinc-400 hover:border-zinc-800'
              }`}
            >
              <Layers className="w-4 h-4 text-cyan-400" />
              OpenAI Proxy
            </button>
          </div>
        </div>

        {provider === 'openai_compatible' && (
          <div className="space-y-3">
            <div>
              <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-1.5">API Base Endpoint</label>
              <input
                type="url"
                value={baseUrl}
                onChange={e => setBaseUrl(e.target.value)}
                placeholder="https://api.moonshot.cn/v1"
                required
                className="w-full text-xs p-2.5 bg-black border border-zinc-950 rounded-lg text-zinc-200 focus:outline-none focus:border-cyan-500/60 focus:ring-1 focus:ring-cyan-500/20 font-mono transition-all"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-1.5 font-sans">Bearer Access Credential</label>
              <input
                type="password"
                value={apiKey}
                onChange={e => setApiKey(e.target.value)}
                placeholder="sk-..."
                className="w-full text-xs p-2.5 bg-black border border-zinc-950 rounded-lg text-zinc-200 focus:outline-none focus:border-cyan-500/60 focus:ring-1 focus:ring-cyan-500/20 font-mono transition-all"
              />
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-1.5 font-sans">Model Schema</label>
            <input
              type="text"
              value={model}
              onChange={e => setModel(e.target.value)}
              placeholder={provider === 'gemini' ? 'gemini-3.5-flash' : 'moonshot-v1-8k'}
              required
              className="w-full text-xs p-2.5 bg-black border border-zinc-950 rounded-lg text-zinc-200 focus:outline-none focus:border-cyan-500/60 focus:ring-1 focus:ring-cyan-500/20 font-mono transition-all"
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-1.5 font-sans">Max Search Steps</label>
            <div className="flex items-center gap-1.5">
              <input
                type="number"
                min="1"
                max="15"
                value={maxSteps}
                onChange={e => setMaxSteps(Number(e.target.value))}
                className="w-full text-xs p-2.5 bg-black border border-zinc-950 rounded-lg text-zinc-200 focus:outline-none focus:border-cyan-500/60 focus:ring-1 focus:ring-cyan-500/20 font-mono transition-all"
              />
              <span className="text-[10px] text-zinc-500 font-mono uppercase tracking-wider">ticks</span>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between pt-3.5 border-t border-zinc-950/80">
          <span className="text-[9px] text-zinc-500 font-mono uppercase tracking-wider">
            {provider === 'gemini' ? 'NATIVE_RPC' : 'COMPAT_REST'}
          </span>
          <button
            type="submit"
            className="px-4 py-2 text-xs font-semibold text-white bg-cyan-600 hover:bg-cyan-500 active:scale-95 cursor-pointer rounded-lg transition-all flex items-center gap-1.5 shadow-[0_0_15px_rgba(6,182,212,0.25)] hover:shadow-[0_0_18px_rgba(6,182,212,0.4)]"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Apply Profile
          </button>
        </div>

        {savedMsg && (
          <div className="text-center text-[10px] text-emerald-400 font-mono mt-1 bg-emerald-500/5 py-1 rounded border border-emerald-500/10 animate-pulse">
            ✓ Credential profile loaded into worker session registry.
          </div>
        )}
      </form>
    </div>
  );
}
