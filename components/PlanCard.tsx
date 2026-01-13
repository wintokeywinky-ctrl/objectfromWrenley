
import React, { useRef, useState } from 'react';
import { OdysseyPlan } from '../types';
import * as htmlToImage from 'html-to-image';

interface DashboardItemProps {
  label: string;
  value: number;
  icon: string;
  desc: string;
}

const DashboardItem: React.FC<DashboardItemProps> = ({ label, value, icon, desc }) => {
  const bars = Math.round((value || 0) / 10);
  return (
    <div className="mb-3">
      <div className="flex justify-between items-center mb-1">
        <span className="text-sm font-semibold flex items-center gap-2">
          {icon} {label}
        </span>
        <span className="text-xs text-slate-500">{value || 0}%</span>
      </div>
      <div className="flex gap-1">
        {Array.from({ length: 10 }).map((_, i) => (
          <div
            key={i}
            className={`h-2 flex-1 rounded-sm ${
              i < bars ? 'bg-indigo-500' : 'bg-slate-200'
            }`}
          />
        ))}
      </div>
      <p className="text-[10px] text-slate-400 mt-1">{desc}</p>
    </div>
  );
};

export const PlanCard: React.FC<{ plan: OdysseyPlan }> = ({ plan }) => {
  const cardRef = useRef<HTMLDivElement>(null);
  const [isExporting, setIsExporting] = useState(false);

  if (!plan) return null;

  const typeLabels = {
    A: '现状延续 (Current Path)',
    B: '替代路径 (The Pivot)',
    C: '疯狂梦想 (The Wildcard)'
  };

  const typeColors = {
    A: 'bg-emerald-100 text-emerald-700',
    B: 'bg-amber-100 text-amber-700',
    C: 'bg-rose-100 text-rose-700'
  };

  const considerations = plan.considerations || {
    location: '未知地点',
    identity: '探索者',
    impact: '正在评估中...'
  };

  const downloadAsImage = async () => {
    if (!cardRef.current) return;
    setIsExporting(true);
    try {
      // Small delay to ensure any transient UI states are settled
      await new Promise(r => setTimeout(r, 100));
      const dataUrl = await htmlToImage.toPng(cardRef.current, {
        backgroundColor: '#f8fafc',
        style: {
          borderRadius: '0',
          boxShadow: 'none'
        }
      });
      const link = document.createElement('a');
      link.download = `odyssey-plan-${plan.type}-${plan.title}.png`;
      link.href = dataUrl;
      link.click();
    } catch (err) {
      console.error('Download failed', err);
    } finally {
      setIsExporting(false);
    }
  };

  const copyAsMarkdown = () => {
    let md = `### Plan ${plan.type}: ${plan.title}\n\n`;
    md += `| 年份 | 事业 | 个人 | 里程碑 |\n`;
    md += `| :--- | :--- | :--- | :--- |\n`;
    plan.timeline.forEach(t => {
      md += `| Year ${t.year} | ${t.career} | ${t.personal} | ${t.milestone} |\n`;
    });
    
    navigator.clipboard.writeText(md);
    alert('表格 Markdown 已复制到剪贴板！');
  };

  return (
    <div 
      ref={cardRef}
      className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden mb-8 animate-in fade-in slide-in-from-bottom-4 duration-700 relative group"
    >
      {/* Action Buttons Overlay */}
      <div className="absolute top-4 right-4 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity no-export">
        <button 
          onClick={copyAsMarkdown}
          className="p-2 bg-white/90 backdrop-blur rounded-lg shadow-sm border border-slate-200 text-slate-600 hover:text-indigo-600 hover:bg-white transition-all text-xs flex items-center gap-1"
          title="复制 Markdown 表格"
        >
          <i className="fa-solid fa-copy"></i>
        </button>
        <button 
          onClick={downloadAsImage}
          disabled={isExporting}
          className="p-2 bg-white/90 backdrop-blur rounded-lg shadow-sm border border-slate-200 text-slate-600 hover:text-indigo-600 hover:bg-white transition-all text-xs flex items-center gap-1"
          title="下载图片"
        >
          <i className={`fa-solid ${isExporting ? 'fa-spinner fa-spin' : 'fa-download'}`}></i>
        </button>
      </div>

      <div className="p-6 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className={`px-2 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${typeColors[plan.type] || 'bg-slate-100'}`}>
            Plan {plan.type}
          </span>
          <h2 className="text-2xl font-bold mt-2 text-slate-800">{plan.title || '无标题计划'}</h2>
          <p className="text-slate-500 text-sm">{typeLabels[plan.type]}</p>
        </div>
        <div className="flex gap-2 text-slate-400">
            <i className="fa-solid fa-map-location-dot"></i>
            <span className="text-xs">{considerations.location}</span>
        </div>
      </div>

      <div className="p-6">
        <div className="mb-8">
          <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-4">5-Year Visual Timeline</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100">
                  <th className="py-3 px-4 text-xs font-semibold text-slate-600">年份</th>
                  <th className="py-3 px-4 text-xs font-semibold text-slate-600">职业/事业 (Career)</th>
                  <th className="py-3 px-4 text-xs font-semibold text-slate-600">个人/生活 (Personal/Fun)</th>
                  <th className="py-3 px-4 text-xs font-semibold text-slate-600">关键里程碑</th>
                </tr>
              </thead>
              <tbody>
                {(plan.timeline || []).map((entry) => (
                  <tr key={entry.year} className="border-b border-slate-50 hover:bg-slate-50 transition-colors">
                    <td className="py-4 px-4 font-bold text-indigo-600">Year {entry.year}</td>
                    <td className="py-4 px-4 text-sm text-slate-700">{entry.career}</td>
                    <td className="py-4 px-4 text-sm text-slate-700">{entry.personal}</td>
                    <td className="py-4 px-4">
                      <span className="text-xs bg-indigo-50 text-indigo-700 px-2 py-1 rounded-md">
                        {entry.milestone}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div>
            <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-4">Dashboard 评估</h3>
            <DashboardItem 
              label="物力 (Resources)" 
              value={plan.dashboard?.resources || 0} 
              icon="🔋" 
              desc="时间、金钱、人脉是否充足？"
            />
            <DashboardItem 
              label="喜欢程度 (Likability)" 
              value={plan.dashboard?.likability || 0} 
              icon="❤️" 
              desc="你对这个计划感到兴奋吗？"
            />
            <DashboardItem 
              label="自信心 (Confidence)" 
              value={plan.dashboard?.confidence || 0} 
              icon="💪" 
              desc="你相信自己能做到吗？"
            />
            <DashboardItem 
              label="一致性 (Coherence)" 
              value={plan.dashboard?.coherence || 0} 
              icon="🧩" 
              desc="符合你的人生观和价值观吗？"
            />
          </div>

          <div>
            <h3 className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-4">核心探索问题</h3>
            <ul className="space-y-3">
              {(plan.questions || []).map((q, i) => (
                <li key={i} className="flex gap-3 text-sm text-slate-700 bg-slate-50 p-3 rounded-lg border border-slate-100 italic">
                  <span className="text-indigo-500 font-bold">?</span>
                  {q}
                </li>
              ))}
            </ul>

            <div className="mt-6 p-4 bg-indigo-50/50 rounded-xl border border-indigo-100">
                <h4 className="text-xs font-bold text-indigo-800 uppercase mb-2">身份转变 & 影响</h4>
                <p className="text-xs text-indigo-700 leading-relaxed">
                   你将成为：<span className="font-semibold">{considerations.identity}</span><br/>
                   长期后果：{considerations.impact}
                </p>
            </div>
          </div>
        </div>
      </div>
      
      {/* Brand Footer for exported image only */}
      <div className="hidden export-only p-4 text-center text-[10px] text-slate-400 bg-slate-50 border-t">
        Odyssey Plan Architect - Life Design Based on Stanford Methodology
      </div>

      <style dangerouslySetInnerHTML={{ __html: `
        @media screen {
          .export-only { display: none !important; }
        }
        @media print {
          .no-export { display: none !important; }
        }
      `}} />
    </div>
  );
};
