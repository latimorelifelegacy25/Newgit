/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { WorkspaceFile } from '../types';
import { 
  FolderOpen, 
  FileText, 
  Calendar, 
  Edit3, 
  Trash2, 
  Plus, 
  Save, 
  X, 
  RefreshCw,
  HardDrive
} from 'lucide-react';

interface FileViewerProps {
  files: WorkspaceFile[];
  activeFileContent: { name: string; content: string } | null;
  onSelectFile: (name: string) => void;
  onSaveFile: (name: string, content: string) => void;
  onDeleteFile: (name: string) => void;
  onRefreshFiles: () => void;
}

export default function FileViewer({
  files,
  activeFileContent,
  onSelectFile,
  onSaveFile,
  onDeleteFile,
  onRefreshFiles
}: FileViewerProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [editingContent, setEditingContent] = useState('');
  const [newFileName, setNewFileName] = useState('');
  const [isCreatingNew, setIsCreatingNew] = useState(false);

  const startEdit = () => {
    if (activeFileContent) {
      setEditingContent(activeFileContent.content);
      setIsEditing(true);
    }
  };

  const handleSave = () => {
    if (activeFileContent) {
      onSaveFile(activeFileContent.name, editingContent);
      setIsEditing(false);
    }
  };

  const handleCreateNew = () => {
    if (!newFileName.trim()) return;
    onSaveFile(newFileName, '{\n  "placeholder": "value"\n}');
    setNewFileName('');
    setIsCreatingNew(false);
  };

  const formatSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const dm = 1;
    const sizes = ['Bytes', 'KB', 'MB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
  };

  return (
    <div id="file-viewer" className="bg-black/40 backdrop-blur-md border border-zinc-950 rounded-2xl p-6 shadow-xl relative overflow-hidden group">
      <div className="absolute top-0 right-0 w-32 h-32 bg-cyan-500/5 rounded-full blur-3xl group-hover:bg-cyan-500/10 transition-all duration-500"></div>
      
      <div className="flex items-center justify-between border-b border-zinc-950/80 pb-3 mb-4 relative z-10">
        <div className="flex items-center gap-2">
          <HardDrive className="w-4 h-4 text-cyan-400" />
          <h2 className="font-display font-medium text-zinc-100 text-xs uppercase tracking-widest">Virtual File Explorer</h2>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={onRefreshFiles}
            className="p-1.5 text-zinc-500 hover:text-cyan-400 hover:bg-zinc-950/30 rounded-xl border border-zinc-950 transition-all cursor-pointer"
            title="Refresh Files"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
          <button
            onClick={() => setIsCreatingNew(!isCreatingNew)}
            className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-cyan-300 bg-cyan-500/10 hover:bg-cyan-500/20 rounded-xl border border-cyan-500/20 transition-all cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Create File
          </button>
        </div>
      </div>

      {isCreatingNew && (
        <div className="bg-black/60 p-3 rounded border border-cyan-500/30 mb-4 flex items-center gap-2">
          <input
            type="text"
            placeholder="e.g. data_check.json"
            value={newFileName}
            onChange={e => setNewFileName(e.target.value)}
            className="flex-1 text-xs p-2 bg-black border border-zinc-800 rounded text-zinc-200 focus:outline-none focus:border-cyan-500 font-mono"
          />
          <button
            onClick={handleCreateNew}
            disabled={!newFileName.trim()}
            className="px-3 py-2 text-xs font-bold text-white bg-cyan-600 hover:bg-cyan-500 disabled:opacity-40 rounded cursor-pointer"
          >
            Create
          </button>
          <button
            onClick={() => setIsCreatingNew(false)}
            className="p-2 text-zinc-500 hover:text-zinc-350 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-12 gap-5 mt-2">
        {/* Left Side File Directory list */}
        <div className="md:col-span-4 h-[350px] overflow-y-auto border border-zinc-800/80 rounded-xl bg-black/40 p-2 space-y-1">
          {files.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center p-4 text-center text-zinc-500">
              <FolderOpen className="w-8 h-8 stroke-1 text-zinc-600" />
              <p className="text-xs font-medium mt-1">Directory Empty</p>
            </div>
          ) : (
            files.map(file => {
              const isSelected = activeFileContent?.name === file.name;
              return (
                <div
                  key={file.name}
                  onClick={() => {
                    setIsEditing(false);
                    onSelectFile(file.name);
                  }}
                  className={`p-2.5 rounded flex items-center justify-between border cursor-pointer group transition-all ${
                    isSelected
                      ? 'bg-cyan-950/20 border-cyan-500/40 text-cyan-300 shadow-inner'
                      : 'bg-black/40 hover:bg-zinc-950/60 border-zinc-900 text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  <div className="flex items-center gap-2 overflow-hidden">
                    <FileText className={`w-4 h-4 shrink-0 ${isSelected ? 'text-cyan-400 font-bold' : 'text-zinc-600'}`} />
                    <div className="overflow-hidden">
                      <span className="block text-xs font-bold font-mono truncate">{file.name}</span>
                      <span className="text-[10px] text-zinc-500 block mt-0.5">
                        {formatSize(file.size)}
                      </span>
                    </div>
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteFile(file.name);
                    }}
                    className="opacity-0 group-hover:opacity-100 p-1 text-zinc-500 hover:text-rose-455 rounded transition-opacity cursor-pointer duration-200"
                    title="Delete File"
                  >
                    <Trash2 className="w-3.5 h-3.5 hover:text-rose-400 text-zinc-505" />
                  </button>
                </div>
              );
            })
          )}
        </div>

        {/* Right Side File content detail inspector */}
        <div className="md:col-span-8 border border-zinc-900 bg-zinc-950/20 rounded-xl h-[350px] overflow-hidden flex flex-col">
          {activeFileContent ? (
            <div className="flex-1 flex flex-col overflow-hidden">
              {/* Toolbar header */}
              <div className="bg-black border-b border-zinc-900 px-4 py-2 flex items-center justify-between shrink-0">
                <div className="flex items-center gap-2">
                  <FileText className="w-4 h-4 text-cyan-400" />
                  <span className="text-xs font-bold font-mono text-zinc-300">{activeFileContent.name}</span>
                </div>
                <div className="flex gap-2">
                  {isEditing ? (
                    <>
                      <button
                        onClick={() => setIsEditing(false)}
                        className="px-2.5 py-1 text-xs border border-zinc-800 text-zinc-400 hover:bg-zinc-950 rounded cursor-pointer transition-all"
                      >
                        Cancel
                      </button>
                      <button
                        onClick={handleSave}
                        className="px-2.5 py-1 text-xs bg-cyan-600 hover:bg-cyan-500 text-white rounded font-bold cursor-pointer transition-all flex items-center gap-1.5 shadow-sm"
                      >
                        <Save className="w-3 h-3" />
                        Save File
                      </button>
                    </>
                  ) : (
                    <button
                      onClick={startEdit}
                      className="px-2.5 py-1 text-xs border border-cyan-500/30 hover:bg-cyan-500/15 text-cyan-300 hover:text-cyan-200 rounded font-semibold cursor-pointer transition-all flex items-center gap-1"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      Edit Content
                    </button>
                  )}
                </div>
              </div>

              {/* Text Area Content display */}
              <div className="flex-1 overflow-auto bg-black p-4 font-mono text-xs text-zinc-200 select-text">
                {isEditing ? (
                  <textarea
                    value={editingContent}
                    onChange={e => setEditingContent(e.target.value)}
                    className="w-full h-full bg-black text-emerald-450 p-2.5 rounded border border-zinc-800 font-mono text-xs focus:outline-none focus:border-cyan-500 resize-none leading-relaxed select-text text-emerald-400"
                  />
                ) : (
                  <pre className="whitespace-pre-wrap leading-relaxed select-text font-mono text-xs text-cyan-200/90">{activeFileContent.content}</pre>
                )}
              </div>
            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-zinc-500 text-center p-4">
              <FolderOpen className="w-10 h-10 stroke-1 text-zinc-700 mb-1" />
              <p className="text-xs font-semibold text-zinc-400 font-display">No workspace file chosen</p>
              <p className="text-[11px] text-zinc-500 max-w-xs mt-1">
                Select one of the files from the virtual directory map to examine audits, logs, or reports written by the background AI loop.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
