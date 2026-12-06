import DashboardLayout from '@/components/dashboard-layout';
import AchievementsClient from '@/components/achievements-client';
import { getCurrentDbUserAsync } from '@/lib/db-data';
import { Lock } from 'lucide-react';

export const dynamic = 'force-dynamic';

const ALL_BADGES = [
  { icon: '🎉', name: 'Joined BitScholar', key: 'joined', description: 'Signed up to BitScholar Academy' },
  { icon: '🎯', name: 'First Lesson', key: 'first_lesson', description: 'Completed your first lesson' },
  { icon: '🔥', name: '7-Day Streak', key: 'streak_7', description: 'Learned 7 days in a row' },
  { icon: '⚡', name: 'Speed Learner', key: 'speed_learner', description: 'Completed 3 lessons in a day' },
  { icon: '🏆', name: 'Course Complete', key: 'course_complete', description: 'Finished an entire course' },
  { icon: '💎', name: 'Top Performer', key: 'top_performer', description: 'Scored 100% on a quiz' },
];

export default async function AchievementsPage() {
  const dbUser = await getCurrentDbUserAsync();
  const userAchievements = dbUser?.achievements || [];
  const userEnrollments = dbUser?.enrollments || [];

  const earnedKeys = new Set(['joined', ...userAchievements.map((a) => a.title)]);
  const completedCourses = userEnrollments.filter((e) => e.progress === 100);
  if (completedCourses.length > 0) earnedKeys.add('course_complete');

  const unlockedCount = ALL_BADGES.filter((b) => earnedKeys.has(b.key)).length;

  return (
    <DashboardLayout>
      <div className="max-w-7xl mx-auto space-y-8">
        <div>
          <h1 className="text-3xl font-extrabold text-white">Achievements &amp; Badges</h1>
          <p className="text-sm text-white/70 mt-1">Track your unlocked accomplishments and download certificates.</p>
        </div>

        <AchievementsClient completedCourses={completedCourses} />

        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-white">All Badges</h2>
            <span className="text-xs text-[#A8D8FF] font-bold">{unlockedCount} / {ALL_BADGES.length} Unlocked</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-4">
            {ALL_BADGES.map((badge) => {
              const earned = earnedKeys.has(badge.key);
              return (
                <div
                  key={badge.key}
                  className={`p-5 rounded-2xl border text-center transition-all group relative ${
                    earned
                      ? 'border-[#A8D8FF]/45 bg-[#A8D8FF]/15 text-white shadow-xl'
                      : 'border-[#A8D8FF]/10 bg-[#0A1124] opacity-50 text-white/60'
                  }`}
                >
                  <div className="text-4xl mb-3">
                    {earned ? badge.icon : <Lock size={28} className="mx-auto text-[#A8D8FF]/50" />}
                  </div>
                  <div className="text-xs font-bold">{badge.name}</div>
                  <div className="text-[10px] mt-1 text-[#A8D8FF]/75">
                    {earned ? 'Unlocked' : 'Locked'}
                  </div>
                  <div className="absolute -top-10 left-1/2 -translate-x-1/2 w-36 bg-[#050914] border border-[#A8D8FF]/25 rounded-lg px-2 py-1.5 text-[10px] text-white/85 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-10">
                    {badge.description}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
