import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Download,
  Flame,
  Map,
  Mic,
  Smartphone,
  Sparkles,
  WifiOff,
  Zap,
} from 'lucide-react';
import { FreeStudio } from './components/FreeStudio';
import { LearningPath } from './components/LearningPath';
import { LessonPlayer } from './components/LessonPlayer';
import { VocalGuide } from './components/VocalGuide';
import { VoiceRangeTestModal } from './components/VoiceRangeTestModal';
import { BrandLogoMark } from './components/VoxIcons';
import { usePwaInstall } from './pwa/usePwaInstall';
import type { LessonDef, VoiceRangeProfile, VoiceType } from './types/vocal';

type TabId = 'learn' | 'studio' | 'guide';

const STORAGE_KEY = 'voxlingo_state_v1';

interface SavedProgress {
  xp: number;
  streak: number;
  completedLessons: string[];
  voiceType: VoiceType;
  voiceProfile?: VoiceRangeProfile;
}

function loadProgress(): SavedProgress {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<SavedProgress>;
      return {
        xp: parsed.xp ?? 0,
        streak: parsed.streak ?? 1,
        completedLessons: Array.isArray(parsed.completedLessons) ? parsed.completedLessons : [],
        voiceType: parsed.voiceType ?? 'female',
        voiceProfile: parsed.voiceProfile,
      };
    }
  } catch {
    // ignore storage errors
  }
  return { xp: 0, streak: 1, completedLessons: [], voiceType: 'female' };
}

export function App() {
  const [tab, setTab] = useState<TabId>('learn');
  const [progress, setProgress] = useState<SavedProgress>(loadProgress);
  const [activeLesson, setActiveLesson] = useState<LessonDef | null>(null);
  const [showRangeTest, setShowRangeTest] = useState(false);
  const { canInstall, isInstalled, isIos, isOnline, promptInstall } = usePwaInstall();

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch {
      // ignore storage errors
    }
  }, [progress]);

  const handleLessonComplete = (lessonId: string, earnedXp: number) => {
    setProgress((prev) => ({
      ...prev,
      xp: prev.xp + earnedXp,
      completedLessons: prev.completedLessons.includes(lessonId)
        ? prev.completedLessons
        : [...prev.completedLessons, lessonId],
    }));
  };

  // Full-screen Duolingo Lesson Mode
  if (activeLesson) {
    return (
      <LessonPlayer
        lesson={activeLesson}
        voiceType={progress.voiceType}
        customRootMidi={progress.voiceProfile?.customRootMidi}
        onExit={() => setActiveLesson(null)}
        onComplete={handleLessonComplete}
      />
    );
  }

  const dailyGoalXp = 60;
  const dailyPct = Math.min(100, Math.round((progress.xp / dailyGoalXp) * 100));

  const navItems: { id: TabId; label: string; icon: React.ReactNode; activeColor: string }[] = [
    {
      id: 'learn',
      label: '学习路径',
      icon: <Map className="h-5 w-5" />,
      activeColor: 'border-[#84D8FF] bg-[#DDF4FF] text-[#147DB3]',
    },
    {
      id: 'studio',
      label: '自由魔镜',
      icon: <Mic className="h-5 w-5" />,
      activeColor: 'border-[#E0B3FF] bg-[#F3E5FF] text-[#8C42C2]',
    },
    {
      id: 'guide',
      label: '发声图鉴',
      icon: <BookOpen className="h-5 w-5" />,
      activeColor: 'border-[#A5ED6E] bg-[#D7FFB8] text-[#468A00]',
    },
  ];

  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#3C3C3C]">
      {/* Offline ready subtle banner when network disconnects */}
      {!isOnline && (
        <div className="flex items-center justify-center gap-2 bg-[#FFF0D6] px-4 py-1.5 text-xs font-extrabold text-[#C26B00]">
          <WifiOff className="h-3.5 w-3.5" />
          <span>当前处于离线模式：所有音准与共振峰功能均可在本地离线继续使用</span>
        </div>
      )}

      <div className="mx-auto flex min-h-screen max-w-[1360px]">
        {/* Left Duolingo Sidebar (Desktop) */}
        <aside className="sticky top-0 hidden h-screen w-[240px] shrink-0 flex-col border-r-2 border-[#E5E5E5] bg-white px-4 py-6 md:flex">
          <div className="mb-7 flex items-center gap-2.5 px-1.5">
            <BrandLogoMark size={42} />
            <div>
              <span className="block text-xl font-black tracking-tight text-[#58CC02]">
                音语 VoxLingo
              </span>
              <span className="block text-[10px] font-extrabold uppercase tracking-wider text-[#AFAFAF]">
                AI 声乐可视化私教
              </span>
            </div>
          </div>

          <nav className="space-y-2">
            {navItems.map((item) => {
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setTab(item.id)}
                  className={`flex w-full cursor-pointer items-center gap-3.5 rounded-2xl border-2 px-4 py-3 text-sm font-black transition-all ${
                    active
                      ? item.activeColor
                      : 'border-transparent text-[#777777] hover:bg-[#F7F7F7]'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* PWA Install & Offline Ready Card */}
          <div className="mt-auto space-y-3">
            {canInstall ? (
              <div className="rounded-2xl border-2 border-[#B7F287] bg-[#F3FFE8] p-3.5">
                <div className="flex items-center gap-1.5 text-xs font-black text-[#468A00]">
                  <Download className="h-4 w-4" />
                  <span>安装为独立应用</span>
                </div>
                <p className="mt-1 text-[11px] font-bold leading-snug text-[#4E7A20]">
                  一键添加到桌面/主屏幕，全屏无地址栏，支持离线开嗓练声！
                </p>
                <button
                  onClick={() => void promptInstall()}
                  className="duo-btn-green mt-2.5 flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-black"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>立即安装 PWA</span>
                </button>
              </div>
            ) : isInstalled ? (
              <div className="flex items-center gap-2 rounded-2xl border-2 border-[#C6F29E] bg-[#F3FFE8] px-3.5 py-2.5 text-xs font-extrabold text-[#468A00]">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>已安装为离线应用</span>
              </div>
            ) : (
              <div className="rounded-2xl border-2 border-[#DDF4FF] bg-[#F4FBFF] p-3.5">
                <div className="flex items-center gap-1.5 text-xs font-black text-[#147DB3]">
                  <Smartphone className="h-4 w-4" />
                  <span>支持离线安装 (PWA)</span>
                </div>
                <p className="mt-1 text-[11px] font-bold leading-snug text-[#3D7694]">
                  {isIos
                    ? '在 Safari 点底部「分享」→「添加到主屏幕」，即可像原生 App 一样离线练声。'
                    : '点击浏览器地址栏右侧的「安装」图标，即可保存到桌面或手机主屏幕。'}
                </p>
              </div>
            )}

            {/* Compact Tip Card at Sidebar Footer */}
            <div className="rounded-2xl border-2 border-[#F0E6FF] bg-[#FAF5FF] p-3.5">
              <div className="flex items-center gap-1.5 text-xs font-black text-[#8C42C2]">
                <Sparkles className="h-4 w-4" />
                <span>共振峰是什么？</span>
              </div>
              <p className="mt-1 text-xs font-bold leading-relaxed text-[#6E498C]">
                每个母音（呜/啊/衣）在口腔里的共鸣频率不同。软件能「听声辨口型」，帮你把口型和音准一起调到位！
              </p>
            </div>
          </div>
        </aside>

        {/* Main Content + Mobile Top Bar */}
        <div className="flex flex-1 flex-col">
          {/* Mobile Header */}
          <header className="sticky top-0 z-20 flex items-center justify-between border-b-2 border-[#E5E5E5] bg-white px-4 py-3 md:hidden">
            <div className="flex items-center gap-2">
              <BrandLogoMark size={32} />
              <span className="text-lg font-black text-[#58CC02]">音语 VoxLingo</span>
            </div>
            <div className="flex items-center gap-2.5 text-sm font-black">
              {canInstall && (
                <button
                  onClick={() => void promptInstall()}
                  className="duo-btn-green inline-flex cursor-pointer items-center gap-1 rounded-xl px-2.5 py-1 text-xs font-black"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>安装</span>
                </button>
              )}
              <span className="inline-flex items-center gap-1 text-[#FF9600]">
                <Flame className="h-4 w-4 fill-[#FF9600]" />
                {progress.streak}
              </span>
              <span className="inline-flex items-center gap-1 text-[#1CB0F6]">
                <Zap className="h-4 w-4 fill-[#1CB0F6]" />
                {progress.xp}
              </span>
            </div>
          </header>

          <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
            {tab === 'learn' && (
              <LearningPath
                completedLessonIds={progress.completedLessons}
                voiceType={progress.voiceType}
                voiceProfile={progress.voiceProfile}
                onChangeVoiceType={(vt) =>
                  setProgress((p) => ({ ...p, voiceType: vt, voiceProfile: undefined }))
                }
                onOpenRangeTest={() => setShowRangeTest(true)}
                onStartLesson={setActiveLesson}
              />
            )}
            {tab === 'studio' && (
              <FreeStudio
                voiceType={progress.voiceType}
                customRootMidi={progress.voiceProfile?.customRootMidi}
              />
            )}
            {tab === 'guide' && (
              <VocalGuide
                voiceType={progress.voiceType}
                customRootMidi={progress.voiceProfile?.customRootMidi}
              />
            )}
          </main>
        </div>

        {/* Right Gamified HUD Panel (Large Desktop, on Learn tab) */}
        {tab === 'learn' && (
          <aside className="sticky top-0 hidden h-screen w-[310px] shrink-0 flex-col gap-5 px-5 py-6 xl:flex">
            {/* Streak & XP Pills */}
            <div className="flex items-center justify-around rounded-2xl border-2 border-[#E5E5E5] bg-white py-3">
              <div className="flex items-center gap-1.5 font-black text-[#FF9600]">
                <Flame className="h-5 w-5 fill-[#FF9600]" />
                <span>{progress.streak} 天连胜</span>
              </div>
              <div className="h-5 w-0.5 bg-[#E5E5E5]" />
              <div className="flex items-center gap-1.5 font-black text-[#1CB0F6]">
                <Zap className="h-5 w-5 fill-[#1CB0F6]" />
                <span>{progress.xp} XP</span>
              </div>
            </div>

            {/* Daily Goal Card */}
            <div className="duo-card p-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-black text-[#3C3C3C]">今日练声目标</h3>
                <span className="text-xs font-black text-[#D49B00]">
                  {Math.min(progress.xp, dailyGoalXp)} / {dailyGoalXp} XP
                </span>
              </div>
              <div className="mt-3 h-4 w-full overflow-hidden rounded-full bg-[#E5E5E5]">
                <div
                  className="h-full rounded-full bg-[#FFC800] transition-all duration-300"
                  style={{ width: `${Math.max(8, dailyPct)}%` }}
                />
              </div>
              <p className="mt-2 flex items-center gap-1.5 text-xs font-bold text-[#777777]">
                {dailyPct >= 100 ? (
                  <>
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[#58CC02]" />
                    <span>今日目标已达成！声带越来越稳啦！</span>
                  </>
                ) : (
                  <span>每天练声 5 分钟，比一周狂吼 2 小时更有效！</span>
                )}
              </p>
            </div>

            {/* Quick Launch Free Studio */}
            <div className="duo-card border-[#E8D0FF] bg-[#FAF5FF] p-4">
              <h3 className="flex items-center gap-2 text-sm font-black text-[#7D32B8]">
                <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#CE82FF] text-white">
                  <Mic className="h-3.5 w-3.5" />
                </span>
                <span>想马上测自己的「呜」？</span>
              </h3>
              <p className="mt-1.5 text-xs font-bold text-[#6E498C]">
                直接进入自由魔镜，点黑键变音、看实时共振峰口型靶盘！
              </p>
              <button
                onClick={() => setTab('studio')}
                className="duo-btn-purple mt-3 w-full cursor-pointer rounded-xl py-2.5 text-xs font-black"
              >
                打开自由音准魔镜
              </button>
            </div>
          </aside>
        )}
      </div>

      {/* Interactive 30-second Voice Range Test Modal */}
      {showRangeTest && (
        <VoiceRangeTestModal
          initialVoiceType={progress.voiceType}
          onClose={() => setShowRangeTest(false)}
          onApplyProfile={(profile) =>
            setProgress((p) => ({
              ...p,
              voiceType: profile.recommendedVoiceType,
              voiceProfile: profile,
            }))
          }
        />
      )}

      {/* Mobile Bottom Tab Bar */}
      <nav className="fixed bottom-0 left-0 right-0 z-20 flex items-center justify-around border-t-2 border-[#E5E5E5] bg-white px-2 py-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] md:hidden">
        {navItems.map((item) => {
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setTab(item.id)}
              className={`flex flex-col items-center gap-0.5 rounded-xl px-4 py-1.5 text-xs font-black ${
                active ? 'text-[#58CC02]' : 'text-[#AFAFAF]'
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}

export default App;
