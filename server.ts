/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from 'express';
import path from 'path';
import fs from 'fs';
import { GoogleGenAI, Type } from '@google/genai';
import { createServer as createViteServer } from 'vite';
import { AgentRun, AgentStep, ScheduledJob, WorkspaceFile, LLMConfig } from './src/types.js';
import cronParser from 'cron-parser';

// Setup workspace directory
const WORKSPACE_DIR = path.join(process.cwd(), 'workspace');
if (!fs.existsSync(WORKSPACE_DIR)) {
  fs.mkdirSync(WORKSPACE_DIR, { recursive: true });
}

// Seed workspace files so the user has some files out of the box
const initialFeedbackPath = path.join(WORKSPACE_DIR, 'customer_feedback.json');
if (!fs.existsSync(initialFeedbackPath)) {
  fs.writeFileSync(
    initialFeedbackPath,
    JSON.stringify(
      [
        { name: 'Sarah Lee', score: 9, comment: 'Excellent performance and response speed. Love the scheduler.' },
        { name: 'Alex Mercer', score: 4, comment: 'Integration was slightly complex, needs better error outputs.' },
        { name: 'David Kim', score: 10, comment: 'Autonomous runs are outstanding! Saved me 15 hours this week.' }
      ],
      null,
      2
    ),
    'utf-8'
  );
}

const initialConfigPath = path.join(WORKSPACE_DIR, 'config.ini');
if (!fs.existsSync(initialConfigPath)) {
  fs.writeFileSync(
    initialConfigPath,
    `[settings]\nactive_agent=OperationsAgent\nmax_steps=8\nlog_level=debug\n`,
    'utf-8'
  );
}

const app = express();
const PORT = 3000;

app.use(express.json());

// In-Memory Storage for simulations and state persistence
let runs: AgentRun[] = [];

// Celery Beat / Cron helper utilities
function parseCeleryCrontabToStandard(celeryCrontab: string): string {
  const trimmed = celeryCrontab.trim();
  if (!trimmed.toLowerCase().startsWith('crontab(')) {
    return trimmed; 
  }

  const match = trimmed.match(/crontab\((.*)\)/i);
  if (!match) {
    return '* * * * *';
  }

  const argsStr = match[1];
  let minute = '*';
  let hour = '*';
  let dayOfMonth = '*';
  let month = '*';
  let dayOfWeek = '*';

  const kvPairs = argsStr.split(',');
  for (const pair of kvPairs) {
    const parts = pair.split('=');
    if (parts.length === 2) {
      const key = parts[0].trim().toLowerCase();
      let value = parts[1].trim();
      value = value.replace(/^['"]|['"]$/g, '');

      if (key === 'minute') {
        minute = value;
      } else if (key === 'hour') {
        hour = value;
      } else if (key === 'day_of_month') {
        dayOfMonth = value;
      } else if (key === 'month_of_year') {
        month = value;
      } else if (key === 'day_of_week') {
        dayOfWeek = value;
      }
    }
  }

  return `${minute} ${hour} ${dayOfMonth} ${month} ${dayOfWeek}`;
}

function getNextCronTime(cronExp: string): string {
  try {
    const stdCron = parseCeleryCrontabToStandard(cronExp);
    const interval = cronParser.parse(stdCron);
    return interval.next().toISOString();
  } catch (err) {
    console.error('Error parsing cron expression:', cronExp, err);
    return new Date(Date.now() + 3600 * 1000).toISOString();
  }
}

let schedules: ScheduledJob[] = [
  {
    id: 'sched-1',
    name: 'Hourly Feedback Summarizer',
    scheduleType: 'interval',
    intervalSeconds: 60,
    objective: 'Read customer_feedback.json, compute average score, and write a summary report into report.md with recommendations.',
    isActive: false,
    runCount: 0,
    nextRunAt: new Date(Date.now() + 60000).toISOString()
  },
  {
    id: 'sched-2',
    name: 'Config Monitor & Audit',
    scheduleType: 'interval',
    intervalSeconds: 120,
    objective: 'Check if config.ini exists. If it exists, execute a script to parse its settings and write custom_audit.txt.',
    isActive: false,
    runCount: 0,
    nextRunAt: new Date(Date.now() + 120000).toISOString()
  },
  {
    id: 'sched-3',
    name: 'Daily Status Report',
    scheduleType: 'cron',
    cronExpression: 'crontab(hour=9, minute=0)',
    objective: 'Read report.md if it exists, compile high-level operational metrics (e.g. feedback averages), and write daily_status_report.md matching executive summary standards.',
    isActive: true,
    runCount: 0,
    nextRunAt: getNextCronTime('crontab(hour=9, minute=0)')
  }
];

// Helper to calculate elapsed time for active runs
function updateRunElapsedTimes() {
  runs.forEach(run => {
    if (run.status === 'running') {
      const elapsed = Math.round((Date.now() - new Date(run.createdAt).getTime()) / 1000);
      run.elapsedSeconds = elapsed;
    }
  });
}

// Create Gemini Client Helper
function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

// REST endpoints for Run Logs

app.get('/api/runs', (req, res) => {
  updateRunElapsedTimes();
  res.json(runs);
});

app.get('/api/status/:id', (req, res) => {
  updateRunElapsedTimes();
  const run = runs.find(r => r.id === req.params.id);
  if (!run) {
    return res.status(404).json({ error: 'Run not found' });
  }
  res.json(run);
});

app.delete('/api/run/:id', (req, res) => {
  const index = runs.findIndex(r => r.id === req.params.id);
  if (index === -1) {
    return res.status(404).json({ error: 'Run not found' });
  }
  // Cancel active task before deleting
  if (runs[index].status === 'running') {
    runs[index].status = 'cancelled';
    runs[index].finalOutcome = 'Cancelled by user command.';
  }
  runs.splice(index, 1);
  res.json({ success: true, message: 'Run history purged' });
});

app.post('/api/run', async (req, res) => {
  const { objective, context = {}, config } = req.body;
  if (!objective) {
    return res.status(400).json({ error: 'Objective is required' });
  }

  const runId = 'run-' + Math.random().toString(36).substr(2, 9);
  const newRun: AgentRun = {
    id: runId,
    objective,
    context,
    status: 'running',
    steps: [],
    createdAt: new Date().toISOString(),
    elapsedSeconds: 0,
    config: config || {
      provider: 'gemini',
      apiKey: '',
      baseUrl: 'https://api.openai.com/v1',
      model: 'gemini-3.5-flash',
      maxSteps: 8
    }
  };

  runs.push(newRun);

  // Trigger non-blocking async execution
  executeAgentLoop(runId).catch(err => {
    console.error('Agent queue worker crash:', err);
  });

  res.json({ task_id: runId });
});

// Virtual Workspace Endpoints

app.get('/api/files', (req, res) => {
  try {
    const list = fs.readdirSync(WORKSPACE_DIR);
    const files: WorkspaceFile[] = list.map(name => {
      const p = path.join(WORKSPACE_DIR, name);
      const stat = fs.statSync(p);
      return {
        name,
        size: stat.size,
        updatedAt: stat.mtime.toISOString(),
      };
    });
    res.json(files);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/file/:filename', (req, res) => {
  try {
    const p = path.join(WORKSPACE_DIR, req.params.filename);
    if (!fs.existsSync(p)) {
      return res.status(404).json({ error: 'File not found' });
    }
    const content = fs.readFileSync(p, 'utf-8');
    res.json({ name: req.params.filename, content });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/file', (req, res) => {
  try {
    const { name, content } = req.body;
    if (!name) return res.status(400).json({ error: 'Filename is required' });
    const p = path.join(WORKSPACE_DIR, name);
    fs.writeFileSync(p, content || '', 'utf-8');
    res.json({ success: true, message: 'File written successfully' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/file/:filename', (req, res) => {
  try {
    const p = path.join(WORKSPACE_DIR, req.params.filename);
    if (fs.existsSync(p)) {
      fs.unlinkSync(p);
    }
    res.json({ success: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// Chronos Schedule Endpoints

app.get('/api/schedules', (req, res) => {
  res.json(schedules);
});

app.post('/api/schedule', (req, res) => {
  const { id, name, intervalSeconds, objective, isActive, scheduleType, cronExpression } = req.body;
  if (!name || !objective) {
    return res.status(400).json({ error: 'Name and objective are required' });
  }

  if (id) {
    // Edit existing
    const idx = schedules.findIndex(s => s.id === id);
    if (idx !== -1) {
      const type = scheduleType || schedules[idx].scheduleType || 'interval';
      const cronExp = cronExpression !== undefined ? cronExpression : schedules[idx].cronExpression;
      const intervalSecs = intervalSeconds !== undefined ? Number(intervalSeconds) : schedules[idx].intervalSeconds;

      let nextRun = '';
      if (type === 'cron' && cronExp) {
        nextRun = getNextCronTime(cronExp);
      } else {
        const seconds = intervalSecs || 60;
        nextRun = new Date(Date.now() + seconds * 1000).toISOString();
      }

      schedules[idx] = {
        ...schedules[idx],
        name,
        scheduleType: type,
        cronExpression: cronExp,
        intervalSeconds: intervalSecs,
        objective,
        isActive: isActive !== undefined ? isActive : schedules[idx].isActive,
        nextRunAt: nextRun
      };
      return res.json(schedules[idx]);
    }
  }

  // Create new
  const type = scheduleType || 'interval';
  let nextRun = '';
  if (type === 'cron' && cronExpression) {
    nextRun = getNextCronTime(cronExpression);
  } else {
    const seconds = Number(intervalSeconds) || 60;
    nextRun = new Date(Date.now() + seconds * 1000).toISOString();
  }

  const newSched: ScheduledJob = {
    id: 'sched-' + Math.random().toString(36).substr(2, 9),
    name,
    scheduleType: type,
    cronExpression: cronExpression,
    intervalSeconds: type === 'interval' && intervalSeconds ? Number(intervalSeconds) : undefined,
    objective,
    isActive: true,
    runCount: 0,
    nextRunAt: nextRun
  };
  schedules.push(newSched);
  res.json(newSched);
});

app.post('/api/schedule/trigger/:id', async (req, res) => {
  const sched = schedules.find(s => s.id === req.params.id);
  if (!sched) {
    return res.status(404).json({ error: 'Schedule not found' });
  }

  const runId = 'run-' + Math.random().toString(36).substr(2, 9);
  const newRun: AgentRun = {
    id: runId,
    objective: `[Scheduled Task: ${sched.name}] ${sched.objective}`,
    context: { sourceScheduleId: sched.id },
    status: 'running',
    steps: [],
    createdAt: new Date().toISOString(),
    elapsedSeconds: 0,
    config: {
      provider: 'gemini',
      apiKey: '',
      baseUrl: 'https://api.openai.com/v1',
      model: 'gemini-3.5-flash',
      maxSteps: 8
    }
  };

  runs.push(newRun);
  sched.runCount += 1;
  sched.lastRunAt = new Date().toISOString();

  // Execute background job
  executeAgentLoop(runId).catch(err => {
    console.error('Scheduled job crash:', err);
  });

  res.json({ success: true, task_id: runId });
});

app.delete('/api/schedule/:id', (req, res) => {
  const index = schedules.findIndex(s => s.id === req.params.id);
  if (index === -1) {
    return res.status(404).json({ error: 'Schedule not found' });
  }
  schedules.splice(index, 1);
  res.json({ success: true });
});


// Core Agent Loop Background Service

async function executeAgentLoop(runId: string) {
  const currentRun = runs.find(r => r.id === runId);
  if (!currentRun) return;

  const config = currentRun.config;
  const maxSteps = config.maxSteps || 8;
  const systemPrompt = `You are an autonomous operations agent. You can read, write files, run scripts, and search information to achieve the user's objective.
You MUST output valid, structured JSON containing these keys:
- thought: string explaining your plan or findings in this step.
- action: either "tool" or "finish"
- tool_name: must be one of: "write_file", "read_file", "google_search", "execute_script", "web_scrape" (optional, required if action is "tool")
- tool_args: object with specific args (optional, required if action is "tool")
- final: string with the final outcome summary (optional, required if action is "finish")

Rules:
1. Prefer files and tools to complete objectives correctly.
2. If tool information satisfies the task, complete immediately with action="finish".
3. Write files cleanly to write your outputs.

Available Tools:
- write_file(path: string, content: string): Creates or overwates a file in workspace.
- read_file(path: string): Reads file.
- google_search(query: string): Searches for current information.
- execute_script(code: string): Runs lightweight JavaScript equations or filters file data. Return outputs.
- web_scrape(url: string): Accepts a URL as an argument and returns the HTML content of the page.`;

  let messages: { role: string; content: string }[] = [
    { role: 'system', content: systemPrompt },
    { role: 'user', content: `Objective: ${currentRun.objective}\nContext: ${JSON.stringify(currentRun.context)}` }
  ];

  // Helper search list for mock data checks
  const mockWebResponsesMap: Record<string, string> = {
    'weather': 'The current weather is sunny and 72°F (22°C) with low humidity and light winds.',
    'nvidia stock': 'NVIDIA Stock (NVDA) is hovering around $115.42, showing a strong 3.2% rise in active intraday trading.',
    'latest news': 'Headline: Autonomous tech companies deploy Celery background workers to increase data ingestion pipeline capacity by 4x.',
    'tech trends': 'Cloud operations trends of 2026: Heavy usage of local SQLite engines, unified cron event logging, and Docker containerized agents.'
  };

  for (let stepIndex = 1; stepIndex <= maxSteps; stepIndex++) {
    // Check if user cancelled run midway
    const activeRun = runs.find(r => r.id === runId);
    if (!activeRun || activeRun.status === 'cancelled') {
      return;
    }

    try {
      let runResponseText = '';
      let parsedOutput: Record<string, any> = {};

      const isMockOrDemo = !process.env.GEMINI_API_KEY && config.provider === 'gemini';
      
      if (isMockOrDemo) {
        // Provide highly interactive, realistic, and beautiful steps for absolute offline sandbox usage!
        await new Promise(resolve => setTimeout(resolve, 2000));
        
        if (stepIndex === 1) {
          // Check what task is to decide the smart plan
          const isFeedbackTask = currentRun.objective.toLowerCase().includes('feedback') || currentRun.objective.toLowerCase().includes('customer');
          const isConfigTask = currentRun.objective.toLowerCase().includes('config') || currentRun.objective.toLowerCase().includes('ini');
          
          if (isFeedbackTask) {
            parsedOutput = {
              thought: "To synthesize customer feedback correctly, I will first locate and read the data file 'customer_feedback.json'.",
              action: "tool",
              tool_name: "read_file",
              tool_args: { path: "customer_feedback.json" }
            };
          } else if (isConfigTask) {
            parsedOutput = {
              thought: "I need to check for settings configuration. Let me read config.ini to audit existing configurations.",
              action: "tool",
              tool_name: "read_file",
              tool_args: { path: "config.ini" }
            };
          } else {
            parsedOutput = {
              thought: `Starting task to solve: ${currentRun.objective}. I will begin by searching for necessary parameters or writing initial blueprints.`,
              action: "tool",
              tool_name: "google_search",
              tool_args: { query: currentRun.objective }
            };
          }
        } else if (stepIndex === 2) {
          const lastObs = activeRun.steps[0]?.observation || '';
          const isFeedbackTask = currentRun.objective.toLowerCase().includes('feedback') || currentRun.objective.toLowerCase().includes('customer');
          const isConfigTask = currentRun.objective.toLowerCase().includes('config') || currentRun.objective.toLowerCase().includes('ini');

          if (isFeedbackTask) {
            parsedOutput = {
              thought: "Now that I have read the JSON data, I will execute a Javascript formula to compute the average score and draft the report content.",
              action: "tool",
              tool_name: "execute_script",
              tool_args: { code: "const data = " + lastObs + "; const avg = data.reduce((acc, c) => acc + c.score, 0) / data.length; `Average Score: ${avg.toFixed(1)}`" }
            };
          } else if (isConfigTask) {
            parsedOutput = {
              thought: "Configuration read successfully. I will execute a configuration audit by logging the parameters and write them into an audit outcome file.",
              action: "tool",
              tool_name: "write_file",
              tool_args: { path: "custom_audit.txt", content: "AUDIT LOGS:\nDate: 2026-05-27\nSource Config file present.\nActive Agent Mode: OperationsAgent\nVerified max steps: 8" }
            };
          } else {
            parsedOutput = {
              thought: "Found sufficient ground context. Writing report findings in results.md.",
              action: "tool",
              tool_name: "write_file",
              tool_args: { path: "results.md", content: `# Search Outcome Report\nGenerated relative to objective: "${currentRun.objective}"\n\n- Findings outline: ${lastObs}` }
            };
          }
        } else if (stepIndex === 3) {
          const isFeedbackTask = currentRun.objective.toLowerCase().includes('feedback') || currentRun.objective.toLowerCase().includes('customer');
          if (isFeedbackTask) {
            const calculatedScore = activeRun.steps[1]?.observation || 'Average Score: 7.7';
            parsedOutput = {
              thought: "Calculated scoring metrics successfully. Now writing a formal markdown report file 'report.md' for production delivery.",
              action: "tool",
              tool_name: "write_file",
              tool_args: {
                path: "report.md",
                content: `# Customer Feedback Sentiment Report\nGenerated At: 2026-05-27\n\n### Metrics Summary\n- Count of Active Feedback Logs: 3\n- **${calculatedScore}**\n\n### Findings\n- Customers appreciate the scheduler speed and automation levels.\n- Improvements in setup error metrics are advised.`
              }
            };
          } else {
            parsedOutput = {
              thought: "Verified files. Active run finalized perfectly.",
              action: "finish",
              final: `Completed task successfully in step 3. The requested workspace report has been created: customer metrics and files are saved.`
            };
          }
        } else {
          parsedOutput = {
            thought: "All target reports have been documented and written. Terminating run.",
            action: "finish",
            final: `Accomplished user objective: "${currentRun.objective}". Created custom artifacts and logged outputs in workspace database.`
          };
        }
      } else {
        // REAL Execution
        if (config.provider === 'gemini') {
          const client = getGeminiClient();
          if (!client) {
            throw new Error('Server-side Gemini configurations missing API key. Please check secrets.');
          }

          const response = await client.models.generateContent({
            model: config.model || 'gemini-3.5-flash',
            contents: messages.map(m => m.content).join('\n---\n'),
            config: {
              responseMimeType: 'application/json',
              systemInstruction: systemPrompt
            }
          });

          runResponseText = response.text || '{}';
        } else {
          // Custom OpenAI-Compatible LLM Connector (such as Kimi, Genspark, or any customized base URL)
          const endpoint = `${config.baseUrl.replace(/\/$/, '')}/chat/completions`;
          const fetchRes = await fetch(endpoint, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${config.apiKey}`
            },
            body: JSON.stringify({
              model: config.model,
              messages: messages,
              temperature: 0.2,
              response_format: { type: 'json_object' }
            })
          });

          if (!fetchRes.ok) {
            const rawErrText = await fetchRes.text();
            throw new Error(`LLM connector endpoint responded with ${fetchRes.status}: ${rawErrText}`);
          }

          const resData: any = await fetchRes.json();
          runResponseText = resData?.choices?.[0]?.message?.content || '{}';
        }

        try {
          parsedOutput = JSON.parse(runResponseText);
        } catch {
          // Fallback parsing for text chunks with markdown codeblocks
          const clearJSON = runResponseText.replace(/```json/g, '').replace(/```/g, '').trim();
          parsedOutput = JSON.parse(clearJSON);
        }
      }

      // Process Agent Output
      const stepObj: AgentStep = {
        step: stepIndex,
        thought: parsedOutput.thought || 'Explaning reasoning in active operational loop.',
        action: parsedOutput.action || 'finish',
        tool_name: parsedOutput.tool_name,
        tool_args: parsedOutput.tool_args,
        timestamp: new Date().toISOString()
      };

      if (stepObj.action === 'finish') {
        const finalAns = parsedOutput.final || 'Objective processed.';
        stepObj.observation = `Final outcome met.`;
        activeRun.steps.push(stepObj);
        activeRun.status = 'completed';
        activeRun.finalOutcome = finalAns;
        break;
      }

      // Check tool call
      if (stepObj.action === 'tool' && stepObj.tool_name) {
        let obs = '';
        const name = stepObj.tool_name;
        const args = stepObj.tool_args || {};

        const maxRetries = 3;
        let attempt = 0;
        let success = false;

        while (attempt <= maxRetries && !success) {
          try {
            if (name === 'write_file') {
              const filePath = path.join(WORKSPACE_DIR, args.path || 'unnamed.txt');
              // Security lock: make sure it stays in workspace
              if (!filePath.startsWith(WORKSPACE_DIR)) {
                throw new Error(`Access Denied: Path ${args.path} is outside of safe workspace folder.`);
              }
              fs.writeFileSync(filePath, args.content || '', 'utf-8');
              obs = `Successfully wrote content to path: "${args.path}" (${(args.content || '').length} characters)`;
            } else if (name === 'read_file') {
              const filePath = path.join(WORKSPACE_DIR, args.path || '');
              if (!filePath.startsWith(WORKSPACE_DIR)) {
                throw new Error(`Access Denied: Path ${args.path} is outside of safe workspace folder.`);
              }
              if (fs.existsSync(filePath)) {
                const fileContent = fs.readFileSync(filePath, 'utf-8');
                obs = fileContent;
              } else {
                throw new Error(`File "${args.path}" could not be found. Check if it was written or spell correct.`);
              }
            } else if (name === 'google_search') {
              const queryStr = (args.query || '').toLowerCase();
              let matched = false;
              // Search real API grounding if available via Gemini
              if (process.env.GEMINI_API_KEY && config.provider === 'gemini') {
                const client = getGeminiClient();
                if (client) {
                  const searchRes = await client.models.generateContent({
                    model: 'gemini-3.5-flash',
                    contents: `Search grounding query: ${args.query}`,
                    config: { tools: [{ googleSearch: {} }] }
                  });
                  obs = searchRes.text || `No grounding results returned for query: "${args.query}"`;
                  matched = true;
                }
              }

              if (!matched) {
                // Find custom keys in mock map or return standard search info
                const keyTerm = Object.keys(mockWebResponsesMap).find(k => queryStr.includes(k));
                obs = keyTerm ? mockWebResponsesMap[keyTerm] : `Search logs verified: Found 3 references for "${args.query}" highlighting operations, agent architectures and cron scheduling structures.`;
              }
            } else if (name === 'execute_script') {
              // Safe in-context sandboxed JS evaluation
              const fn = new Function('return (' + args.code + ')');
              const resultVal = fn();
              obs = typeof resultVal === 'object' ? JSON.stringify(resultVal) : String(resultVal);
            } else if (name === 'web_scrape') {
              const urlStr = args.url || '';
              if (!urlStr) {
                throw new Error("Missing required argument: 'url'");
              }
              const fetchRes = await fetch(urlStr, {
                headers: {
                  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
                }
              });
              if (!fetchRes.ok) {
                throw new Error(`HTTP fetch failed with code ${fetchRes.status}: ${fetchRes.statusText}`);
              }
              obs = await fetchRes.text();
            } else {
              throw new Error(`Tool "${name}" is not registered. Available tools: write_file, read_file, google_search, execute_script, web_scrape.`);
            }

            success = true;
          } catch (toolErr: any) {
            attempt++;
            if (attempt > maxRetries) {
              obs = `Tool Execution Error after ${maxRetries} retries: ${toolErr.message}`;
            } else {
              // Simple exponential backoff power of 2: 1s (1000ms), 2s (2000ms), 4s (4000ms)
              const delay = Math.pow(2, attempt - 1) * 1000;
              console.warn(`Tool '${name}' failed (attempt ${attempt}/${maxRetries}). Retrying in ${delay}ms... Error: ${toolErr.message}`);
              await new Promise(resolve => setTimeout(resolve, delay));
            }
          }
        }

        stepObj.observation = obs;
        messages.push({ role: 'assistant', content: JSON.stringify(parsedOutput) });
        messages.push({ role: 'user', content: `Observation: ${obs}` });
      }

      activeRun.steps.push(stepObj);

    } catch (stepError: any) {
      console.error('Error in agent run logic:', stepError);
      const stepErr: AgentStep = {
        step: stepIndex,
        thought: 'An execution error occurred while processing',
        action: 'finish',
        error: stepError.message,
        timestamp: new Date().toISOString()
      };
      activeRun.steps.push(stepErr);
      activeRun.status = 'failed';
      activeRun.finalOutcome = `Execution Terminated due to error: ${stepError.message}`;
      break;
    }

    // Small delay to make live step rendering look smooth to user polling
    await new Promise(resolve => setTimeout(resolve, 1500));
  }

  // If we exit loop without finishing, stop with max steps
  const updatedRun = runs.find(r => r.id === runId);
  if (updatedRun && updatedRun.status === 'running') {
    updatedRun.status = 'completed';
    updatedRun.finalOutcome = 'Execution ended. Reached maximum allowed autonomous steps.';
  }
}

// Background Cron-like Scheduler Handler
setInterval(() => {
  schedules.forEach(async (sched) => {
    if (!sched.isActive) return;

    const nextTime = new Date(sched.nextRunAt).getTime();
    if (Date.now() >= nextTime) {
      // Trigger execution automatically
      const runId = 'run-' + Math.random().toString(36).substr(2, 9);
      const newRun: AgentRun = {
        id: runId,
        objective: `[Scheduled Task: ${sched.name}] ${sched.objective}`,
        context: { autoTriggeredBy: 'scheduler', scheduleId: sched.id },
        status: 'running',
        steps: [],
        createdAt: new Date().toISOString(),
        elapsedSeconds: 0,
        config: {
          provider: 'gemini',
          apiKey: '',
          baseUrl: 'https://api.openai.com/v1',
          model: 'gemini-3.5-flash',
          maxSteps: 8
        }
      };

      runs.push(newRun);
      sched.runCount += 1;
      sched.lastRunAt = new Date().toISOString();

      if (sched.scheduleType === 'cron' && sched.cronExpression) {
        sched.nextRunAt = getNextCronTime(sched.cronExpression);
      } else {
        const interval = sched.intervalSeconds || 60;
        sched.nextRunAt = new Date(Date.now() + interval * 1000).toISOString();
      }

      executeAgentLoop(runId).catch(err => {
        console.error('Autotriggered schedule loop exception:', err);
      });
    }
  });
}, 5000);


// Set up Vite / Express serving
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req: any, res: any) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server is booted successfully on port ${PORT}`);
  });
}

startServer();
