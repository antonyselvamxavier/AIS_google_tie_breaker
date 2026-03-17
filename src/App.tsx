/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import { 
  Scale, 
  Plus, 
  Minus, 
  Table as TableIcon, 
  Target, 
  Loader2, 
  ChevronRight, 
  Trash2,
  AlertCircle,
  CheckCircle2,
  XCircle,
  TrendingUp,
  ShieldAlert
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

// Initialize Gemini
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

type AnalysisType = 'pros_cons' | 'comparison' | 'swot';

interface AnalysisResult {
  type: AnalysisType;
  title: string;
  summary: string;
  data: any;
}

export default function App() {
  const [decision, setDecision] = useState('');
  const [options, setOptions] = useState<string[]>(['', '']);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const addOption = () => setOptions([...options, '']);
  const removeOption = (index: number) => {
    if (options.length > 2) {
      setOptions(options.filter((_, i) => i !== index));
    }
  };

  const updateOption = (index: number, value: string) => {
    const newOptions = [...options];
    newOptions[index] = value;
    setOptions(newOptions);
  };

  const analyze = async (type: AnalysisType) => {
    if (!decision.trim()) {
      setError('Please describe the decision you need to make.');
      return;
    }
    
    const activeOptions = options.filter(o => o.trim());

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      let prompt = '';
      let schema: any = {};

      if (type === 'pros_cons') {
        prompt = `Analyze the pros and cons for the following decision statement: "${decision}". Provide a comprehensive list of advantages and disadvantages.`;
        schema = {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            summary: { type: Type.STRING },
            data: {
              type: Type.OBJECT,
              properties: {
                pros: { type: Type.ARRAY, items: { type: Type.STRING } },
                cons: { type: Type.ARRAY, items: { type: Type.STRING } }
              },
              required: ['pros', 'cons']
            }
          },
          required: ['title', 'summary', 'data']
        };
      } else if (type === 'comparison') {
        if (activeOptions.length > 0) {
          prompt = `Based on the decision context: "${decision}", compare these specific options: ${activeOptions.join(', ')}. Analyze each option's pros, cons, and provide a verdict.`;
        } else {
          prompt = `Analyze the decision statement: "${decision}". Identify the different options or paths implied in this statement and compare them. For each identified option, provide pros, cons, and a verdict.`;
        }
        schema = {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            summary: { type: Type.STRING },
            data: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  option: { type: Type.STRING },
                  pros: { type: Type.ARRAY, items: { type: Type.STRING } },
                  cons: { type: Type.ARRAY, items: { type: Type.STRING } },
                  verdict: { type: Type.STRING }
                },
                required: ['option', 'pros', 'cons', 'verdict']
              }
            }
          },
          required: ['title', 'summary', 'data']
        };
      } else if (type === 'swot') {
        prompt = `Perform a detailed SWOT analysis (Strengths, Weaknesses, Opportunities, Threats) for the following decision or situation: "${decision}".`;
        schema = {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            summary: { type: Type.STRING },
            data: {
              type: Type.OBJECT,
              properties: {
                strengths: { type: Type.ARRAY, items: { type: Type.STRING } },
                weaknesses: { type: Type.ARRAY, items: { type: Type.STRING } },
                opportunities: { type: Type.ARRAY, items: { type: Type.STRING } },
                threats: { type: Type.ARRAY, items: { type: Type.STRING } }
              },
              required: ['strengths', 'weaknesses', 'opportunities', 'threats']
            }
          },
          required: ['title', 'summary', 'data']
        };
      }

      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: schema,
        },
      });

      const parsed = JSON.parse(response.text);
      setResult({ ...parsed, type });
    } catch (err) {
      console.error(err);
      setError('Failed to generate analysis. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const reset = () => {
    setDecision('');
    setOptions(['', '']);
    setResult(null);
    setError(null);
  };

  return (
    <div className="min-h-screen bg-[#f5f5f5] text-[#1a1a1a] font-sans selection:bg-black selection:text-white">
      {/* Header */}
      <header className="max-w-4xl mx-auto pt-16 pb-8 px-6">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center gap-3 mb-4"
        >
          <div className="w-10 h-10 bg-black rounded-full flex items-center justify-center text-white">
            <Scale size={20} />
          </div>
          <h1 className="text-3xl font-semibold tracking-tight">The Tiebreaker</h1>
          {(decision || result) && (
            <button 
              onClick={reset}
              className="ml-auto text-xs font-bold uppercase tracking-widest text-neutral-400 hover:text-black transition-colors"
            >
              Reset
            </button>
          )}
        </motion.div>
        <p className="text-lg text-neutral-500 max-w-xl">
          AI-powered decision assistant. Get clarity through structured analysis, pros/cons, and comparisons.
        </p>
      </header>

      <main className="max-w-4xl mx-auto px-6 pb-24">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
          {/* Input Section */}
          <div className="md:col-span-5 space-y-8">
            <section className="bg-white p-6 rounded-2xl shadow-sm border border-neutral-200">
              <label className="block text-xs font-bold uppercase tracking-widest text-neutral-400 mb-3">
                The Decision
              </label>
              <textarea
                value={decision}
                onChange={(e) => setDecision(e.target.value)}
                placeholder="e.g., Should I move to a new city for a job offer?"
                className="w-full h-32 p-4 bg-neutral-50 border border-neutral-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-black/5 focus:border-black transition-all resize-none"
              />
            </section>

            <section className="bg-white p-6 rounded-2xl shadow-sm border border-neutral-200">
              <div className="flex items-center justify-between mb-4">
                <label className="text-xs font-bold uppercase tracking-widest text-neutral-400">
                  Options (Optional)
                </label>
                <button 
                  onClick={addOption}
                  className="p-1 hover:bg-neutral-100 rounded-full transition-colors"
                >
                  <Plus size={16} />
                </button>
              </div>
              <div className="space-y-3">
                {options.map((opt, i) => (
                  <div key={i} className="flex gap-2">
                    <input
                      value={opt}
                      onChange={(e) => updateOption(i, e.target.value)}
                      placeholder={`Option ${i + 1}`}
                      className="flex-1 p-3 bg-neutral-50 border border-neutral-200 rounded-xl focus:outline-none focus:border-black transition-all"
                    />
                    {options.length > 2 && (
                      <button 
                        onClick={() => removeOption(i)}
                        className="p-3 text-neutral-400 hover:text-red-500 transition-colors"
                      >
                        <Trash2 size={18} />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </section>

            <div className="space-y-3">
              <label className="block text-xs font-bold uppercase tracking-widest text-neutral-400 mb-1 ml-1">
                Analysis Mode
              </label>
              <button
                disabled={loading}
                onClick={() => analyze('pros_cons')}
                className="w-full flex items-center justify-between p-4 bg-white border border-neutral-200 rounded-xl hover:border-black hover:shadow-md transition-all group disabled:opacity-50"
              >
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-blue-50 text-blue-600 rounded-lg group-hover:bg-blue-600 group-hover:text-white transition-colors">
                    <Scale size={18} />
                  </div>
                  <span className="font-medium">Pros & Cons</span>
                </div>
                <ChevronRight size={18} className="text-neutral-300 group-hover:text-black" />
              </button>

              <button
                disabled={loading}
                onClick={() => analyze('comparison')}
                className="w-full flex items-center justify-between p-4 bg-white border border-neutral-200 rounded-xl hover:border-black hover:shadow-md transition-all group disabled:opacity-50"
              >
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-emerald-50 text-emerald-600 rounded-lg group-hover:bg-emerald-600 group-hover:text-white transition-colors">
                    <TableIcon size={18} />
                  </div>
                  <span className="font-medium">Comparison Table</span>
                </div>
                <ChevronRight size={18} className="text-neutral-300 group-hover:text-black" />
              </button>

              <button
                disabled={loading}
                onClick={() => analyze('swot')}
                className="w-full flex items-center justify-between p-4 bg-white border border-neutral-200 rounded-xl hover:border-black hover:shadow-md transition-all group disabled:opacity-50"
              >
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-amber-50 text-amber-600 rounded-lg group-hover:bg-amber-600 group-hover:text-white transition-colors">
                    <Target size={18} />
                  </div>
                  <span className="font-medium">SWOT Analysis</span>
                </div>
                <ChevronRight size={18} className="text-neutral-300 group-hover:text-black" />
              </button>
            </div>
          </div>

          {/* Results Section */}
          <div className="md:col-span-7">
            <AnimatePresence mode="wait">
              {loading ? (
                <motion.div
                  key="loading"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="h-full min-h-[400px] flex flex-col items-center justify-center bg-white rounded-3xl border border-neutral-200 border-dashed"
                >
                  <Loader2 className="animate-spin text-neutral-300 mb-4" size={40} />
                  <p className="text-neutral-400 font-medium">Weighing the options...</p>
                </motion.div>
              ) : error ? (
                <motion.div
                  key="error"
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="p-8 bg-red-50 border border-red-100 rounded-3xl text-red-600 flex items-start gap-4"
                >
                  <AlertCircle className="shrink-0" />
                  <p>{error}</p>
                </motion.div>
              ) : result ? (
                <motion.div
                  key="result"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="space-y-6"
                >
                  <div className="bg-white p-8 rounded-3xl shadow-sm border border-neutral-200">
                    <h2 className="text-2xl font-semibold mb-2">{result.title}</h2>
                    <p className="text-neutral-500 leading-relaxed mb-8">{result.summary}</p>

                    {result.type === 'pros_cons' && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                        <div className="space-y-4">
                          <div className="flex items-center gap-2 text-emerald-600 font-bold text-xs uppercase tracking-widest">
                            <CheckCircle2 size={16} />
                            Pros
                          </div>
                          <ul className="space-y-3">
                            {result.data.pros.map((item: string, i: number) => (
                              <li key={i} className="flex gap-3 text-sm text-neutral-600">
                                <span className="text-emerald-500 mt-1">•</span>
                                {item}
                              </li>
                            ))}
                          </ul>
                        </div>
                        <div className="space-y-4">
                          <div className="flex items-center gap-2 text-red-600 font-bold text-xs uppercase tracking-widest">
                            <XCircle size={16} />
                            Cons
                          </div>
                          <ul className="space-y-3">
                            {result.data.cons.map((item: string, i: number) => (
                              <li key={i} className="flex gap-3 text-sm text-neutral-600">
                                <span className="text-red-500 mt-1">•</span>
                                {item}
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    )}

                    {result.type === 'comparison' && (
                      <div className="space-y-8">
                        {result.data.map((item: any, i: number) => (
                          <div key={i} className="border-b border-neutral-100 last:border-0 pb-8 last:pb-0">
                            <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                              <span className="w-6 h-6 bg-neutral-100 rounded-full flex items-center justify-center text-xs text-neutral-500">
                                {i + 1}
                              </span>
                              {item.option}
                            </h3>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
                              <div className="p-4 bg-emerald-50/50 rounded-xl">
                                <div className="text-[10px] font-bold uppercase text-emerald-600 mb-2">Key Pros</div>
                                <ul className="text-xs space-y-1 text-neutral-600">
                                  {item.pros.map((p: string, pi: number) => <li key={pi}>• {p}</li>)}
                                </ul>
                              </div>
                              <div className="p-4 bg-red-50/50 rounded-xl">
                                <div className="text-[10px] font-bold uppercase text-red-600 mb-2">Key Cons</div>
                                <ul className="text-xs space-y-1 text-neutral-600">
                                  {item.cons.map((c: string, ci: number) => <li key={ci}>• {c}</li>)}
                                </ul>
                              </div>
                            </div>
                            <div className="p-4 bg-neutral-50 rounded-xl border border-neutral-100">
                              <div className="text-[10px] font-bold uppercase text-neutral-400 mb-1">Verdict</div>
                              <p className="text-sm text-neutral-700 italic">"{item.verdict}"</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {result.type === 'swot' && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="p-6 bg-blue-50 rounded-2xl border border-blue-100">
                          <div className="flex items-center gap-2 text-blue-600 font-bold text-[10px] uppercase tracking-widest mb-3">
                            <TrendingUp size={14} />
                            Strengths
                          </div>
                          <ul className="text-sm space-y-2 text-neutral-600">
                            {result.data.strengths.map((s: string, i: number) => <li key={i}>• {s}</li>)}
                          </ul>
                        </div>
                        <div className="p-6 bg-amber-50 rounded-2xl border border-amber-100">
                          <div className="flex items-center gap-2 text-amber-600 font-bold text-[10px] uppercase tracking-widest mb-3">
                            <ShieldAlert size={14} />
                            Weaknesses
                          </div>
                          <ul className="text-sm space-y-2 text-neutral-600">
                            {result.data.weaknesses.map((w: string, i: number) => <li key={i}>• {w}</li>)}
                          </ul>
                        </div>
                        <div className="p-6 bg-emerald-50 rounded-2xl border border-emerald-100">
                          <div className="flex items-center gap-2 text-emerald-600 font-bold text-[10px] uppercase tracking-widest mb-3">
                            <CheckCircle2 size={14} />
                            Opportunities
                          </div>
                          <ul className="text-sm space-y-2 text-neutral-600">
                            {result.data.opportunities.map((o: string, i: number) => <li key={i}>• {o}</li>)}
                          </ul>
                        </div>
                        <div className="p-6 bg-red-50 rounded-2xl border border-red-100">
                          <div className="flex items-center gap-2 text-red-600 font-bold text-[10px] uppercase tracking-widest mb-3">
                            <AlertCircle size={14} />
                            Threats
                          </div>
                          <ul className="text-sm space-y-2 text-neutral-600">
                            {result.data.threats.map((t: string, i: number) => <li key={i}>• {t}</li>)}
                          </ul>
                        </div>
                      </div>
                    )}
                  </div>
                </motion.div>
              ) : (
                <div className="h-full min-h-[400px] flex flex-col items-center justify-center bg-white rounded-3xl border border-neutral-200 border-dashed opacity-50">
                  <Scale className="text-neutral-200 mb-4" size={48} />
                  <p className="text-neutral-400 font-medium">Analysis will appear here</p>
                </div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="max-w-4xl mx-auto px-6 py-12 border-t border-neutral-200">
        <div className="flex justify-between items-center text-xs font-bold uppercase tracking-widest text-neutral-400">
          <span>The Tiebreaker v1.0</span>
          <span>Powered by Gemini AI</span>
        </div>
      </footer>
    </div>
  );
}
