import React, { useState } from 'react';
import {
  Compass,
  Search,
  BookOpen,
  Clock,
  ArrowRight,
  CheckCircle2,
  Lightbulb,
  PenTool,
  X
} from 'lucide-react';
import type { Technique, DrawingTool, DrawingSurface } from '../types';
import { TECHNIQUES_DATA } from '../data/techniques';

interface DiscoverProps {
  onLaunchInPad: (config: {
    tool: DrawingTool;
    surface: DrawingSurface;
    color: string;
    width: number;
    techniqueTitle?: string;
  }) => void;
}

export const Discover: React.FC<DiscoverProps> = ({ onLaunchInPad }) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [activeModalTechnique, setActiveModalTechnique] = useState<Technique | null>(null);

  const categories = ['All', 'Fundamentals', 'Shading & Texture', 'Color & Inking', 'Styles'];

  const filteredTechniques = TECHNIQUES_DATA.filter((tech) => {
    const matchesCategory = selectedCategory === 'All' || tech.category === selectedCategory;
    const matchesSearch =
      tech.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      tech.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      tech.tags.some(t => t.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesCategory && matchesSearch;
  });

  const getDifficultyColor = (diff: string) => {
    switch (diff) {
      case 'Beginner':
        return 'text-emerald-700 dark:text-emerald-300 bg-emerald-100 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-800';
      case 'Intermediate':
        return 'text-sky-700 dark:text-sky-300 bg-sky-100 dark:bg-sky-950/60 border-sky-200 dark:border-sky-800';
      case 'Advanced':
        return 'text-rose-700 dark:text-rose-300 bg-rose-100 dark:bg-rose-950/60 border-rose-200 dark:border-rose-800';
      default:
        return 'text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700';
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8 animate-fadeIn">
      
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-slate-200 dark:border-slate-800 pb-8">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-sky-100 dark:bg-sky-950/60 border border-sky-200 dark:border-sky-800 text-xs font-semibold text-sky-700 dark:text-sky-300">
            <Compass className="w-3.5 h-3.5" />
            <span>Discover Technique Library</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white font-display tracking-tight">
            Master the Craft of Drawing
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 max-w-2xl leading-relaxed">
            Explore curated techniques from gesture sketching and cross-hatching to marker blending and chiaroscuro. Click any technique to read steps or practice directly on <strong>The Pad</strong>.
          </p>
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search sketching, inking..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-white dark:bg-[#111827] border border-slate-300 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20 transition-all shadow-sm"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => setSelectedCategory(cat)}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
              selectedCategory === cat
                ? 'bg-sky-500 text-white shadow-md shadow-sky-500/20'
                : 'bg-white dark:bg-[#111827] hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-800'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredTechniques.map((tech) => (
          <div
            key={tech.id}
            className="p-5 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 hover:border-sky-300 dark:hover:border-sky-500/60 hover:shadow-lg transition-all duration-200 shadow-sm flex flex-col justify-between group"
          >
            <div className="space-y-4">
              
              <div 
                onClick={() => setActiveModalTechnique(tech)}
                className="relative rounded-xl overflow-hidden aspect-[16/9] bg-slate-50 dark:bg-[#0B0F19] border border-slate-200 dark:border-slate-800 flex items-center justify-center cursor-pointer group-hover:border-sky-300 dark:group-hover:border-sky-500/50 transition-colors"
              >
                <TechniqueIllustration type={tech.illustrationType} color={tech.recommendedColor} />
                
                <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
                  <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold border ${getDifficultyColor(tech.difficulty)}`}>
                    {tech.difficulty}
                  </span>
                </div>

                <div className="absolute bottom-2.5 right-2.5 px-2 py-0.5 rounded-lg bg-white/95 dark:bg-slate-900/95 text-[10px] text-slate-700 dark:text-slate-300 flex items-center gap-1 border border-slate-200 dark:border-slate-700 shadow-sm">
                  <Clock className="w-3 h-3 text-sky-600 dark:text-sky-400" />
                  <span>{tech.duration}</span>
                </div>
              </div>

              <div>
                <h3 
                  onClick={() => setActiveModalTechnique(tech)}
                  className="text-lg font-bold text-slate-900 dark:text-white group-hover:text-sky-600 dark:group-hover:text-sky-400 transition-colors cursor-pointer font-display"
                >
                  {tech.title}
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-2 line-clamp-2 leading-relaxed">
                  {tech.description}
                </p>
              </div>

              <div className="flex flex-wrap gap-1.5 pt-1">
                {tech.tags.map(tag => (
                  <span key={tag} className="text-[10px] px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-800">
                    #{tag}
                  </span>
                ))}
              </div>

            </div>

            <div className="pt-5 mt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
              <button
                onClick={() => setActiveModalTechnique(tech)}
                className="text-xs text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white font-semibold flex items-center gap-1"
              >
                <BookOpen className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                <span>Read Steps</span>
              </button>

              <button
                onClick={() => onLaunchInPad({
                  tool: tech.recommendedTool,
                  surface: tech.recommendedSurface,
                  color: tech.recommendedColor,
                  width: tech.recommendedWidth,
                  techniqueTitle: tech.title
                })}
                className="py-1.5 px-3 rounded-lg bg-sky-50 dark:bg-sky-950/60 hover:bg-sky-500 text-sky-700 dark:text-sky-300 hover:text-white border border-sky-200 dark:border-sky-800 text-xs font-bold transition-all flex items-center gap-1.5"
              >
                <PenTool className="w-3.5 h-3.5" />
                <span>Try in The Pad</span>
              </button>
            </div>

          </div>
        ))}
      </div>

      {filteredTechniques.length === 0 && (
        <div className="py-16 text-center text-slate-500 space-y-3">
          <p className="text-lg font-medium text-slate-700 dark:text-slate-300">No techniques found matching your search</p>
          <button
            onClick={() => { setSelectedCategory('All'); setSearchQuery(''); }}
            className="text-xs text-sky-600 dark:text-sky-400 underline font-medium"
          >
            Reset Filters
          </button>
        </div>
      )}

      {activeModalTechnique && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 dark:bg-black/80 backdrop-blur-sm animate-fadeIn">
          <div className="relative w-full max-w-3xl max-h-[90vh] flex flex-col bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl overflow-hidden text-slate-900 dark:text-slate-100">
            
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0D1322]">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-sky-100 dark:bg-sky-950/70 text-sky-600 dark:text-sky-400 flex items-center justify-center font-bold">
                  <Compass className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-slate-900 dark:text-white font-display">
                    {activeModalTechnique.title}
                  </h2>
                  <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className={`px-2 py-0.5 rounded-full font-semibold border ${getDifficultyColor(activeModalTechnique.difficulty)}`}>
                      {activeModalTechnique.difficulty}
                    </span>
                    <span>•</span>
                    <span>Estimated: {activeModalTechnique.duration}</span>
                  </div>
                </div>
              </div>

              <button
                onClick={() => setActiveModalTechnique(null)}
                className="p-2 text-slate-400 hover:text-slate-700 dark:hover:text-white rounded-lg hover:bg-slate-200/60 dark:hover:bg-slate-800 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-6 text-slate-700 dark:text-slate-300">
              
              <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center p-4 bg-slate-50 dark:bg-[#0B0F19] rounded-xl border border-slate-200 dark:border-slate-800">
                <div className="md:col-span-5 aspect-[16/10] rounded-lg overflow-hidden bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-center">
                  <TechniqueIllustration type={activeModalTechnique.illustrationType} color={activeModalTechnique.recommendedColor} />
                </div>
                <div className="md:col-span-7 space-y-2.5">
                  <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                    {activeModalTechnique.description}
                  </p>
                  <div className="p-2.5 rounded-lg bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 grid grid-cols-2 gap-2 text-[11px]">
                    <div>
                      <span className="text-slate-500 dark:text-slate-400 block">Recommended Tool:</span>
                      <span className="text-slate-900 dark:text-white font-semibold uppercase">{activeModalTechnique.recommendedTool}</span>
                    </div>
                    <div>
                      <span className="text-slate-500 dark:text-slate-400 block">Recommended Surface:</span>
                      <span className="text-rose-600 dark:text-rose-400 font-semibold uppercase">{activeModalTechnique.recommendedSurface}</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <span>Step-by-Step Execution</span>
                </h3>
                
                <div className="space-y-2.5">
                  {activeModalTechnique.steps.map((step) => (
                    <div key={step.number} className="p-3.5 bg-slate-50 dark:bg-[#0B0F19] rounded-xl border border-slate-200 dark:border-slate-800 flex items-start gap-3">
                      <span className="w-6 h-6 rounded-lg bg-sky-100 dark:bg-sky-950/70 text-sky-700 dark:text-sky-300 font-bold flex items-center justify-center text-xs shrink-0 mt-0.5">
                        {step.number}
                      </span>
                      <div className="space-y-1">
                        <h4 className="text-xs font-bold text-slate-900 dark:text-white">{step.title}</h4>
                        <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{step.description}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 space-y-2">
                <h4 className="text-xs font-bold text-amber-800 dark:text-amber-300 uppercase tracking-wider flex items-center gap-1.5">
                  <Lightbulb className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                  <span>Pro Artist Insights</span>
                </h4>
                <ul className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
                  {activeModalTechnique.tips.map((tip, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="text-amber-600 dark:text-amber-400 mt-0.5">•</span>
                      <span>{tip}</span>
                    </li>
                  ))}
                </ul>
              </div>

            </div>

            <div className="px-6 py-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0D1322] flex items-center justify-between gap-4">
              <button
                onClick={() => setActiveModalTechnique(null)}
                className="px-4 py-2 rounded-xl bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold transition-colors"
              >
                Close
              </button>

              <button
                onClick={() => {
                  onLaunchInPad({
                    tool: activeModalTechnique.recommendedTool,
                    surface: activeModalTechnique.recommendedSurface,
                    color: activeModalTechnique.recommendedColor,
                    width: activeModalTechnique.recommendedWidth,
                    techniqueTitle: activeModalTechnique.title
                  });
                  setActiveModalTechnique(null);
                }}
                className="py-2.5 px-5 rounded-xl bg-gradient-to-r from-sky-500 to-indigo-600 text-white hover:brightness-105 font-bold text-xs shadow-md transition-all flex items-center gap-2"
              >
                <PenTool className="w-4 h-4" />
                <span>Open in The Pad with these Presets</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
};

const TechniqueIllustration: React.FC<{ type: string; color: string }> = ({ type, color }) => {
  switch (type) {
    case 'gesture':
      return (
        <svg className="w-full h-full p-4" viewBox="0 0 200 120" fill="none">
          <path d="M30 90 C60 40, 100 20, 160 50 C180 60, 170 95, 140 100" stroke={color} strokeWidth="3" strokeLinecap="round" />
          <path d="M50 100 C70 70, 110 50, 130 85" stroke={color} strokeWidth="1.5" strokeDasharray="3 3" opacity="0.6" />
          <circle cx="150" cy="40" r="14" stroke={color} strokeWidth="2" opacity="0.7" />
          <line x1="140" y1="54" x2="110" y2="90" stroke={color} strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'hatching':
      return (
        <svg className="w-full h-full p-4" viewBox="0 0 200 120" fill="none">
          <circle cx="100" cy="60" r="38" stroke="#94A3B8" strokeWidth="2" fill="transparent" />
          <line x1="80" y1="45" x2="120" y2="55" stroke={color} strokeWidth="2" />
          <line x1="75" y1="55" x2="125" y2="65" stroke={color} strokeWidth="2" />
          <line x1="75" y1="65" x2="125" y2="75" stroke={color} strokeWidth="2" />
          <line x1="80" y1="75" x2="115" y2="85" stroke={color} strokeWidth="2" />
          <line x1="90" y1="45" x2="110" y2="85" stroke="#F43F5E" strokeWidth="2" />
          <line x1="100" y1="45" x2="120" y2="80" stroke="#F43F5E" strokeWidth="2" />
        </svg>
      );
    case 'stippling':
      return (
        <svg className="w-full h-full p-4" viewBox="0 0 200 120" fill="none">
          <circle cx="60" cy="60" r="2" fill={color} />
          <circle cx="75" cy="55" r="2.5" fill={color} />
          <circle cx="85" cy="65" r="2" fill={color} />
          <circle cx="95" cy="50" r="2" fill={color} />
          <circle cx="105" cy="62" r="2.5" fill={color} />
          <circle cx="115" cy="58" r="2" fill={color} />
          <circle cx="125" cy="55" r="3" fill={color} />
          <circle cx="128" cy="62" r="2.5" fill={color} />
          <circle cx="132" cy="57" r="3" fill={color} />
          <circle cx="136" cy="65" r="2.5" fill={color} />
          <circle cx="140" cy="59" r="3.5" fill={color} />
          <circle cx="144" cy="52" r="3" fill={color} />
          <circle cx="148" cy="62" r="3" fill={color} />
          <circle cx="152" cy="57" r="3.5" fill={color} />
        </svg>
      );
    case 'blending':
      return (
        <svg className="w-full h-full p-4" viewBox="0 0 200 120" fill="none">
          <defs>
            <linearGradient id="blendG" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#0EA5E9" stopOpacity="0.85" />
              <stop offset="50%" stopColor="#F59E0B" stopOpacity="0.85" />
              <stop offset="100%" stopColor="#F43F5E" stopOpacity="0.85" />
            </linearGradient>
          </defs>
          <rect x="30" y="35" width="140" height="50" rx="12" fill="url(#blendG)" />
          <path d="M40 70 C70 45, 130 45, 160 70" stroke="#FFFFFF" strokeWidth="2" strokeDasharray="4 4" opacity="0.85" />
        </svg>
      );
    case 'perspective':
      return (
        <svg className="w-full h-full p-4" viewBox="0 0 200 120" fill="none">
          <line x1="20" y1="60" x2="180" y2="60" stroke="#94A3B8" strokeWidth="1.5" strokeDasharray="3 3" />
          <circle cx="30" cy="60" r="3" fill="#10B981" />
          <circle cx="170" cy="60" r="3" fill="#10B981" />
          <line x1="100" y1="35" x2="100" y2="95" stroke="#64748B" strokeWidth="2.5" />
          <line x1="30" y1="60" x2="100" y2="35" stroke={color} strokeWidth="1.5" />
          <line x1="30" y1="60" x2="100" y2="95" stroke={color} strokeWidth="1.5" />
          <line x1="170" y1="60" x2="100" y2="35" stroke={color} strokeWidth="1.5" />
          <line x1="170" y1="60" x2="100" y2="95" stroke={color} strokeWidth="1.5" />
        </svg>
      );
    case 'lighting':
      return (
        <svg className="w-full h-full p-4" viewBox="0 0 200 120" fill="none">
          <circle cx="100" cy="60" r="38" fill="#CBD5E1" fillOpacity="0.4" stroke="#94A3B8" strokeWidth="1.5" />
          <path d="M100 22 A38 38 0 0 1 138 60 A38 38 0 0 1 100 98 Z" fill={color} opacity="0.8" />
          <circle cx="118" cy="45" r="10" fill="#FFFFFF" opacity="0.95" />
        </svg>
      );
    default:
      return (
        <svg className="w-full h-full p-4" viewBox="0 0 200 120" fill="none">
          <path d="M30 60 Q70 20, 100 60 T170 60" stroke={color} strokeWidth="3" strokeLinecap="round" />
          <circle cx="100" cy="60" r="18" stroke={color} strokeWidth="1.5" opacity="0.6" />
        </svg>
      );
  }
};
