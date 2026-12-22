import { ArrowUpRight, CheckCheck, Clock3, Sparkles, Pause, Play, Flame } from 'lucide-react';
import type { BoardStats } from '../types/task';

interface WorkspaceHeroProps {
  stats: BoardStats;
  greeting: string;
  onNewTask: () => void;
  motionEnabled: boolean;
  onToggleMotion: () => void;
  dailyStreak?: number;
  isStreakActiveToday?: boolean;
}

export function WorkspaceHero({
  stats,
  greeting,
  onNewTask,
  motionEnabled,
  onToggleMotion,
  dailyStreak = 0,
  isStreakActiveToday = false,
}: WorkspaceHeroProps) {
  const rate = Math.max(0, Math.min(100, stats.completionRate));
  const active = stats.total - stats.done;
  return <section className="workspace-hero" aria-label="Your productivity overview">
    <div className="workspace-hero-copy">
      <p className="workspace-eyebrow"><span /> YOUR PERSONAL WORKSPACE</p>
      <h1>A little clarity.<br /><span>A lot of possibility.</span></h1>
      <p className="workspace-hero-greeting">{greeting}. Make room for what matters.</p>
      <div className="workspace-hero-buttons">
        <button onClick={onNewTask} className="workspace-hero-cta">Make your next move <ArrowUpRight size={17} /></button>
        <button type="button" className="workspace-motion-toggle" onClick={onToggleMotion} aria-label={motionEnabled ? 'Pause 3D animations' : 'Enable 3D animations'} title={motionEnabled ? 'Pause 3D animations' : 'Enable 3D animations'} aria-pressed={motionEnabled}>
          {motionEnabled ? <Pause size={13} /> : <Play size={13} />}<span>3D motion</span>
        </button>
        <div
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-extrabold border shadow-2xs transition-all ${
            dailyStreak > 0
              ? 'bg-gradient-to-r from-amber-500/15 via-orange-500/15 to-rose-500/15 text-orange-700 dark:text-amber-300 border-orange-300/80 dark:border-orange-500/40'
              : 'bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
          }`}
          title={isStreakActiveToday ? 'Activity logged today — streak safe!' : 'Complete a task or reading session today to keep your fire going!'}
        >
          <Flame className={`w-4 h-4 ${dailyStreak > 0 ? 'text-orange-500 fill-orange-500 animate-pulse' : 'text-slate-400'}`} />
          <span>{dailyStreak > 0 ? `${dailyStreak}d Fire Streak` : 'Start 1d Streak'}</span>
          {isStreakActiveToday && (
            <span className="ml-0.5 px-1.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold">
              Active today
            </span>
          )}
        </div>
      </div>
    </div>
    <div className="workspace-orbit" aria-label={`${rate}% of tasks completed`}>
      <div className="orbit-halo" aria-hidden="true" />
      <div className="orbit-depth" aria-hidden="true"><div className="orbit-sculpture">
        <span className="orbit-ring ring-one" /><span className="orbit-ring ring-two" /><span className="orbit-ring ring-three" />
        <span className="orbit-satellite" /><span className="orbit-satellite satellite-two" />
      </div></div>
      <svg viewBox="0 0 240 240" aria-hidden="true">
        <circle cx="120" cy="120" r="111" className="orbit-guide" />
        <circle cx="120" cy="120" r="85" className="orbit-guide" />
        <path d="M120 9V231M9 120H231" className="orbit-guide" />
        <circle cx="120" cy="120" r="98" className="orbit-track" />
        <circle cx="120" cy="120" r="98" className="orbit-progress" pathLength="100" strokeDasharray={`${rate} 100`} transform="rotate(-90 120 120)" />
        <circle cx="120" cy="22" r="5" fill="#ff725f" />
      </svg>
      <div className="workspace-orbit-label"><strong>{rate}<small>%</small></strong><span>completion</span></div>
    </div>
    <div className="workspace-hero-summary">
      <p className="workspace-hero-date">{new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}</p>
      <div className="workspace-metrics">
        <div className="workspace-metric metric-coral"><CheckCheck size={23} /><span>Completed</span><strong>{stats.done}</strong></div>
        <div className="workspace-metric metric-glass"><Sparkles size={23} /><span>In motion</span><strong>{stats.doing}</strong></div>
        <div className="workspace-metric metric-white"><Clock3 size={23} /><span>Focus minutes</span><strong>{stats.totalFocusMinutes}</strong></div>
      </div>
      <div className="workspace-hero-footnote"><span>{active} active {active === 1 ? 'task' : 'tasks'}</span><span>{stats.todayCount} starred for today</span></div>
    </div>
  </section>;
}
