
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { GeminiService } from './services/geminiService';
import { AppState, Message, Step, OdysseyPlan, PastExperience } from './types';
import { PlanCard } from './components/PlanCard';

const INITIAL_GREETING = "你好！我是你的‘奥德赛计划’主设计师。很高兴能陪你一起探索人生的无限可能。\n\n在《设计你的人生》中，我们相信人生不是被‘发现’的，而是被‘设计’出来的。通过制定三份并行的计划，我们可以跳出单一路径的焦虑，发现那些藏在心底的可能性。\n\n让我们先从**现状锚定**开始吧：请告诉我你现在的职业、大致的年龄阶段、居住地，以及目前最困扰你或你最想实现的一个愿望。另外，如果你愿意分享 1-2 个过去的里程碑，我会帮你记录在‘经验时间轴’上。";

export default function App() {
  const [appState, setAppState] = useState<AppState>({
    currentStep: Step.ANCHOR,
    messages: [{ role: 'model', text: INITIAL_GREETING }],
    plans: [],
    userProfile: {
      pastExperiences: []
    }
  });
  const [inputValue, setInputValue] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const geminiRef = useRef<GeminiService | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    geminiRef.current = new GeminiService();
  }, []);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [appState.messages]);

  const handleSendMessage = async () => {
    if (!inputValue.trim() || isTyping || !geminiRef.current) return;

    const userMessage: Message = { role: 'user', text: inputValue };
    setAppState(prev => ({
      ...prev,
      messages: [...prev.messages, userMessage]
    }));
    setInputValue('');
    setIsTyping(true);

    try {
      const response = await geminiRef.current.sendMessage(inputValue);
      
      const isValidPlan = response.planData && response.planData.id && response.planData.title && response.planData.considerations;
      
      const modelMessage: Message = { 
        role: 'model', 
        text: response.chatText,
        planUpdate: isValidPlan ? response.planData : undefined,
        pastExperiencesUpdate: response.pastExperiencesUpdate
      };

      setAppState(prev => {
        const newPlans = isValidPlan ? [...prev.plans, response.planData] : prev.plans;
        
        // Merge experiences
        const updatedExperiences = [...prev.userProfile.pastExperiences];
        if (response.pastExperiencesUpdate) {
          response.pastExperiencesUpdate.forEach((exp: PastExperience) => {
            if (!updatedExperiences.some(e => e.event === exp.event)) {
              updatedExperiences.push(exp);
            }
          });
          // Sort by year
          updatedExperiences.sort((a, b) => parseInt(a.year) - parseInt(b.year));
        }

        let nextStep = prev.currentStep;
        if (newPlans.length === 1) nextStep = Step.PLAN_B;
        if (newPlans.length === 2) nextStep = Step.PLAN_C;
        if (newPlans.length === 3) nextStep = Step.REFLECT;

        return {
          ...prev,
          messages: [...prev.messages, modelMessage],
          plans: newPlans,
          currentStep: nextStep,
          userProfile: {
            ...prev.userProfile,
            pastExperiences: updatedExperiences
          }
        };
      });
    } catch (error) {
      console.error("Gemini API Error:", error);
      setAppState(prev => ({
        ...prev,
        messages: [...prev.messages, { role: 'model', text: "非常抱歉，我刚才走神了（连接出现问题）。我们能再聊聊刚刚那个点吗？" }]
      }));
    } finally {
      setIsTyping(false);
    }
  };

  const currentStepInfo = {
    [Step.ANCHOR]: { label: '现状锚定', icon: 'fa-anchor', color: 'text-blue-500' },
    [Step.PLAN_A]: { label: '计划 A: 当前延续', icon: 'fa-arrow-right', color: 'text-emerald-500' },
    [Step.PLAN_B]: { label: '计划 B: 替代路径', icon: 'fa-shuffle', color: 'text-amber-500' },
    [Step.PLAN_C]: { label: '计划 C: 疯狂梦想', icon: 'fa-rocket', color: 'text-rose-500' },
    [Step.REFLECT]: { label: '综合对比', icon: 'fa-check-double', color: 'text-indigo-500' },
  };

  return (
    <div className="flex h-screen overflow-hidden bg-slate-50 text-slate-800">
      {/* Sidebar - Desktop Only */}
      <aside className="hidden lg:flex w-72 flex-col bg-white border-r border-slate-200">
        <div className="p-6 border-b border-slate-100">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center text-white">
              <i className="fa-solid fa-compass"></i>
            </div>
            <h1 className="font-bold text-lg tracking-tight">Odyssey Plans</h1>
          </div>
          <p className="text-xs text-slate-500 leading-relaxed">
            Stanford Life Design Framework
          </p>
        </div>

        <nav className="flex-1 p-4 overflow-y-auto custom-scrollbar">
          <h2 className="px-2 mb-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">设计进度</h2>
          <div className="space-y-1 mb-8">
            {Object.entries(currentStepInfo).map(([stepKey, info]) => {
              const isActive = appState.currentStep === stepKey;
              const isDone = appState.plans.some(p => p.type === stepKey.split('_')[1]) || (stepKey === Step.ANCHOR && appState.plans.length > 0);
              
              return (
                <div 
                  key={stepKey}
                  className={`flex items-center gap-3 p-3 rounded-xl transition-all ${
                    isActive ? 'bg-indigo-50 text-indigo-700 shadow-sm' : 'text-slate-400 opacity-70'
                  }`}
                >
                  <i className={`fa-solid ${info.icon} ${isActive ? info.color : ''}`}></i>
                  <span className="text-sm font-medium">{info.label}</span>
                  {isDone && <i className="fa-solid fa-circle-check text-emerald-500 ml-auto text-xs"></i>}
                </div>
              );
            })}
          </div>

          {appState.userProfile.pastExperiences.length > 0 && (
            <div className="px-2 mt-8">
              <h2 className="mb-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest">经验时间轴 (Past)</h2>
              <div className="relative pl-4 border-l-2 border-slate-100 space-y-6">
                {appState.userProfile.pastExperiences.map((exp, i) => (
                  <div key={i} className="relative">
                    <div className="absolute -left-[21px] top-1.5 w-3 h-3 rounded-full bg-white border-2 border-indigo-400"></div>
                    <div className="text-[10px] font-bold text-indigo-400 mb-1">{exp.year}</div>
                    <div className="text-xs text-slate-600 font-medium">{exp.event}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </nav>

        <div className="p-6 mt-auto">
          <div className="bg-slate-50 rounded-2xl p-4 border border-slate-100">
            <h3 className="text-xs font-bold text-slate-500 mb-2">小贴士</h3>
            <p className="text-[11px] text-slate-400 leading-normal">
              “生活不只是工作，还有通过意念掰弯汤勺这种趣事。”
            </p>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col md:flex-row h-full overflow-hidden">
        
        {/* Chat Section */}
        <section className="flex-1 flex flex-col h-full md:w-1/2 bg-white relative">
          <div className="lg:hidden p-4 border-b border-slate-100 flex items-center justify-between">
            <h1 className="font-bold text-slate-700">Odyssey Plan</h1>
            <div className={`text-xs font-bold px-3 py-1 rounded-full bg-indigo-50 ${currentStepInfo[appState.currentStep].color}`}>
               {currentStepInfo[appState.currentStep].label}
            </div>
          </div>

          <div 
            ref={scrollRef}
            className="flex-1 overflow-y-auto p-4 md:p-8 space-y-6"
          >
            {appState.messages.map((msg, idx) => (
              <div 
                key={idx}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'} animate-in fade-in slide-in-from-bottom-2 duration-300`}
              >
                <div className={`max-w-[85%] rounded-2xl p-4 text-sm leading-relaxed ${
                  msg.role === 'user' 
                    ? 'bg-indigo-600 text-white rounded-tr-none' 
                    : 'bg-slate-100 text-slate-800 rounded-tl-none border border-slate-200 shadow-sm'
                }`}>
                  <p className="whitespace-pre-wrap">{msg.text}</p>
                </div>
              </div>
            ))}
            {isTyping && (
              <div className="flex justify-start">
                <div className="bg-slate-100 p-4 rounded-2xl rounded-tl-none border border-slate-200 flex gap-1">
                  <div className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce"></div>
                  <div className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce [animation-delay:0.2s]"></div>
                  <div className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce [animation-delay:0.4s]"></div>
                </div>
              </div>
            )}
          </div>

          <div className="p-4 md:p-8 bg-white border-t border-slate-100">
            <div className="max-w-3xl mx-auto flex gap-3">
              <textarea
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSendMessage();
                  }
                }}
                placeholder="在此输入你的想法..."
                className="flex-1 resize-none bg-slate-50 border border-slate-200 rounded-xl p-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all min-h-[50px] max-h-[150px]"
                rows={1}
              />
              <button
                onClick={handleSendMessage}
                disabled={!inputValue.trim() || isTyping}
                className="w-12 h-12 bg-indigo-600 text-white rounded-xl flex items-center justify-center hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-md active:scale-95"
              >
                <i className="fa-solid fa-paper-plane"></i>
              </button>
            </div>
            <p className="text-[10px] text-center text-slate-400 mt-3">
              按 Enter 发送，Shift+Enter 换行
            </p>
          </div>
        </section>

        {/* Board Section */}
        <section className="hidden md:flex flex-col md:w-1/2 h-full bg-slate-50 overflow-y-auto border-l border-slate-200 p-8 custom-scrollbar">
          <div className="max-w-2xl mx-auto w-full">
            <div className="flex items-center justify-between mb-8">
              <h2 className="text-xl font-bold text-slate-800">Life Design Board</h2>
              <div className="flex gap-2">
                <button 
                  onClick={() => alert('提示：您可以点击每个计划卡片右上角的图标进行导出或复制。')}
                  className="text-xs text-indigo-600 font-medium hover:underline"
                >
                  如何导出？
                </button>
              </div>
            </div>

            {appState.plans.length === 0 ? (
              <div className="h-[60vh] flex flex-col items-center justify-center text-slate-400 bg-white/50 border-2 border-dashed border-slate-200 rounded-3xl p-12 text-center">
                <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mb-4">
                    <i className="fa-solid fa-diagram-project text-2xl"></i>
                </div>
                <h3 className="font-semibold mb-2">计划画板为空</h3>
                <p className="text-sm max-w-xs leading-relaxed">
                  随着我们谈话的深入，你的 5 年奥德赛计划将在这里实时生成并可视化。
                </p>
              </div>
            ) : (
              <div className="space-y-4 pb-20">
                {appState.plans.map(plan => (
                  <PlanCard key={plan.id} plan={plan} />
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Mobile View Toggle for Board (Floating Button) */}
        <button 
          onClick={() => {
              const board = document.getElementById('mobile-board');
              if (board) board.classList.toggle('hidden');
          }}
          className="md:hidden fixed bottom-24 right-6 w-14 h-14 bg-indigo-600 text-white rounded-full shadow-lg flex items-center justify-center z-50"
        >
          <i className="fa-solid fa-layer-group"></i>
        </button>

        {/* Mobile Overlay Board */}
        <div id="mobile-board" className="hidden fixed inset-0 bg-slate-50 z-[100] overflow-y-auto p-4 md:hidden">
            <div className="flex justify-between items-center mb-6 sticky top-0 bg-slate-50/90 backdrop-blur-sm py-2">
                <h2 className="text-lg font-bold">设计画板</h2>
                <button 
                    onClick={() => document.getElementById('mobile-board')?.classList.add('hidden')}
                    className="p-2 text-slate-500"
                >
                    <i className="fa-solid fa-xmark text-xl"></i>
                </button>
            </div>
            <div className="space-y-4">
                {appState.plans.map(plan => (
                    <PlanCard key={plan.id} plan={plan} />
                ))}
                {appState.plans.length === 0 && <p className="text-center text-slate-400 py-20">暂无计划生成</p>}
            </div>
        </div>

      </main>

      <style dangerouslySetInnerHTML={{ __html: `
        .custom-scrollbar::-webkit-scrollbar { width: 6px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #e2e8f0; border-radius: 10px; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: #cbd5e1; }
      `}} />
    </div>
  );
}
