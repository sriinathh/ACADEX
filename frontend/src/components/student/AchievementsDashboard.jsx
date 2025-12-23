import React, { useEffect, useState } from 'react';
import { FaTrophy, FaClock, FaFire, FaStar, FaCertificate, FaChartLine, FaMedal } from 'react-icons/fa';
import { getAchievements, getLearningAnalytics, getSkillBadges, getCertificates } from '../../api/studentApi';
import SkillBadge from './SkillBadge';
import CertificateCard from './CertificateCard';

export default function AchievementsDashboard() {
  const [achievements, setAchievements] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [badges, setBadges] = useState([]);
  const [certificates, setCertificates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [achievementsData, analyticsData, badgesData, certificatesData] = await Promise.allSettled([
        getAchievements(),
        getLearningAnalytics(),
        getSkillBadges(),
        getCertificates(),
      ]);

      if (achievementsData.status === 'fulfilled') setAchievements(achievementsData.value);
      if (analyticsData.status === 'fulfilled') setAnalytics(analyticsData.value);
      if (badgesData.status === 'fulfilled') setBadges(badgesData.value || []);
      if (certificatesData.status === 'fulfilled') setCertificates(certificatesData.value || []);
    } catch (err) {
      console.error('Error fetching achievements data:', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-xl p-8 shadow-sm">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-200 rounded w-1/3"></div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-24 bg-gray-200 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  const stats = [
    {
      label: 'Total XP',
      value: achievements?.totalXP || 0,
      icon: FaTrophy,
      color: 'from-yellow-400 to-orange-500',
    },
    {
      label: 'Learning Hours',
      value: analytics?.totalHours || 0,
      icon: FaClock,
      color: 'from-blue-400 to-blue-600',
    },
    {
      label: 'Day Streak',
      value: achievements?.streak || 0,
      icon: FaFire,
      color: 'from-red-400 to-orange-600',
    },
    {
      label: 'Certificates',
      value: certificates.length,
      icon: FaCertificate,
      color: 'from-purple-400 to-purple-600',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-indigo-500 to-purple-600 rounded-xl p-6 text-white shadow-lg">
        <div className="flex items-center space-x-3 mb-4">
          <FaTrophy className="text-4xl" />
          <div>
            <h2 className="text-2xl font-bold">Achievements & Analytics</h2>
            <p className="text-indigo-100 text-sm">Track your learning progress and milestones</p>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {stats.map((stat, index) => {
            const Icon = stat.icon;
            return (
              <div key={index} className="bg-white/10 backdrop-blur rounded-lg p-4 text-center">
                <div className={`w-12 h-12 bg-gradient-to-br ${stat.color} rounded-full flex items-center justify-center mx-auto mb-2`}>
                  <Icon className="text-white text-xl" />
                </div>
                <div className="text-2xl font-bold">{stat.value}</div>
                <div className="text-sm text-indigo-100">{stat.label}</div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="flex border-b border-gray-200">
          {[
            { id: 'overview', label: 'Overview', icon: FaChartLine },
            { id: 'badges', label: 'Skill Badges', icon: FaMedal },
            { id: 'certificates', label: 'Certificates', icon: FaCertificate },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex-1 py-3 px-4 font-medium transition-all flex items-center justify-center space-x-2 ${
                  activeTab === tab.id
                    ? 'bg-blue-50 text-blue-600 border-b-2 border-blue-600'
                    : 'text-gray-600 hover:bg-gray-50'
                }`}
              >
                <Icon />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <div className="p-6">
          {/* Overview Tab */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              {/* Level Progress */}
              <div>
                <div className="flex justify-between items-center mb-2">
                  <h3 className="font-semibold text-gray-800">
                    Level {achievements?.level || 1} - {achievements?.levelName || 'Beginner'}
                  </h3>
                  <span className="text-sm text-gray-600">
                    {achievements?.currentLevelXP || 0} / {achievements?.nextLevelXP || 100} XP
                  </span>
                </div>
                <div className="bg-gray-200 rounded-full h-3 overflow-hidden">
                  <div
                    className="bg-gradient-to-r from-blue-500 to-purple-600 h-full transition-all"
                    style={{
                      width: `${((achievements?.currentLevelXP || 0) / (achievements?.nextLevelXP || 100)) * 100}%`,
                    }}
                  />
                </div>
              </div>

              {/* Recent Achievements */}
              {achievements?.recentAchievements && achievements.recentAchievements.length > 0 && (
                <div>
                  <h3 className="font-semibold text-gray-800 mb-3">Recent Achievements</h3>
                  <div className="space-y-2">
                    {achievements.recentAchievements.map((achievement, index) => (
                      <div
                        key={index}
                        className="flex items-center space-x-3 bg-gradient-to-r from-blue-50 to-purple-50 p-3 rounded-lg border border-blue-100"
                      >
                        <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center">
                          <FaStar className="text-white" />
                        </div>
                        <div className="flex-1">
                          <h4 className="font-medium text-gray-800">{achievement.title}</h4>
                          <p className="text-sm text-gray-600">{achievement.description}</p>
                        </div>
                        <span className="text-sm font-semibold text-purple-600">+{achievement.xp} XP</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Learning Analytics */}
              {analytics && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {analytics.topicProgress && analytics.topicProgress.length > 0 && (
                    <div>
                      <h3 className="font-semibold text-gray-800 mb-3">Topic Progress</h3>
                      <div className="space-y-2">
                        {analytics.topicProgress.map((topic, index) => (
                          <div key={index} className="bg-gray-50 rounded-lg p-3">
                            <div className="flex justify-between items-center mb-1">
                              <span className="text-sm font-medium text-gray-700">{topic.name}</span>
                              <span className="text-sm font-semibold">{topic.progress}%</span>
                            </div>
                            <div className="bg-gray-200 rounded-full h-2 overflow-hidden">
                              <div
                                className="bg-gradient-to-r from-green-400 to-green-600 h-full"
                                style={{ width: `${topic.progress}%` }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {analytics.weeklyActivity && (
                    <div>
                      <h3 className="font-semibold text-gray-800 mb-3">Weekly Activity</h3>
                      <div className="bg-gray-50 rounded-lg p-4">
                        <div className="flex justify-between items-end h-32">
                          {analytics.weeklyActivity.map((day, index) => (
                            <div key={index} className="flex flex-col items-center flex-1">
                              <div className="w-full mx-1">
                                <div
                                  className="bg-gradient-to-t from-blue-500 to-purple-600 rounded-t"
                                  style={{
                                    height: `${(day.hours / Math.max(...analytics.weeklyActivity.map((d) => d.hours))) * 100}px`,
                                  }}
                                />
                              </div>
                              <span className="text-xs text-gray-600 mt-1">{day.day}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Badges Tab */}
          {activeTab === 'badges' && (
            <div>
              {badges.length > 0 ? (
                <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
                  {badges.map((badge, index) => (
                    <SkillBadge
                      key={index}
                      name={badge.name}
                      icon={badge.icon || 'star'}
                      color={badge.color || 'blue'}
                      level={badge.level}
                      unlocked={badge.unlocked}
                      description={badge.description}
                    />
                  ))}
                </div>
              ) : (
                <div className="text-center py-12">
                  <FaMedal className="text-5xl text-gray-300 mx-auto mb-4" />
                  <p className="text-gray-600">No badges earned yet. Complete courses and quizzes to unlock badges!</p>
                </div>
              )}
            </div>
          )}

          {/* Certificates Tab */}
          {activeTab === 'certificates' && (
            <div>
              {certificates.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {certificates.map((certificate, index) => (
                    <CertificateCard key={index} certificate={certificate} />
                  ))}
                </div>
              ) : (
                <div className="text-center py-12">
                  <FaCertificate className="text-5xl text-gray-300 mx-auto mb-4" />
                  <p className="text-gray-600">No certificates yet. Pass quizzes with 80% or higher to earn certificates!</p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
