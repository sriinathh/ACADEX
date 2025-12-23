import React, { useState, useEffect } from 'react';
import { leaderboardAPI } from '../api/client';

const LeaderboardCard = () => {
  const [leaders, setLeaders] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchLeaderboard();
  }, []);

  const fetchLeaderboard = async () => {
    try {
      setLoading(true);
      const { data } = await leaderboardAPI.get();
      setLeaders(data);
    } catch (error) {
      console.error('Failed to fetch leaderboard:', error);
      // Mock data fallback
      setLeaders([
        { rank: 1, name: 'Alice Johnson', xp: 2450, avatar: 'https://ui-avatars.com/api/?name=Alice+Johnson' },
        { rank: 2, name: 'Bob Smith', xp: 2310, avatar: 'https://ui-avatars.com/api/?name=Bob+Smith' },
        { rank: 3, name: 'Charlie Brown', xp: 2180, avatar: 'https://ui-avatars.com/api/?name=Charlie+Brown' },
        { rank: 4, name: 'Diana Prince', xp: 2050, avatar: 'https://ui-avatars.com/api/?name=Diana+Prince' },
        { rank: 5, name: 'Eve Adams', xp: 1920, avatar: 'https://ui-avatars.com/api/?name=Eve+Adams' },
      ]);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-white p-6 rounded-xl shadow-sm border animate-pulse">
        <div className="h-6 bg-gray-200 rounded w-1/2 mb-4"></div>
        <div className="space-y-3">
          {[1, 2, 3].map(i => (
            <div key={i} className="h-12 bg-gray-200 rounded"></div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white p-6 rounded-xl shadow-sm border">
      <h3 className="text-lg font-bold text-gray-900 mb-4">Leaderboard</h3>
      
      <div className="space-y-3">
        {leaders.map((leader) => (
          <div
            key={leader.rank}
            className={`flex items-center gap-3 p-3 rounded-lg ${
              leader.rank <= 3 ? 'bg-gradient-to-r from-yellow-50 to-white border border-yellow-200' : 'bg-gray-50'
            }`}
          >
            <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center font-bold ${
              leader.rank === 1 ? 'bg-yellow-400 text-white' :
              leader.rank === 2 ? 'bg-gray-300 text-gray-700' :
              leader.rank === 3 ? 'bg-orange-300 text-white' :
              'bg-gray-200 text-gray-600'
            }`}>
              {leader.rank}
            </div>
            <img
              src={leader.avatar}
              alt={leader.name}
              className="w-10 h-10 rounded-full"
            />
            <div className="flex-1">
              <p className="font-semibold text-gray-900 text-sm">{leader.name}</p>
              <p className="text-xs text-gray-500">{leader.xp} XP</p>
            </div>
            {leader.rank <= 3 && (
              <span className="text-2xl">
                {leader.rank === 1 ? '🥇' : leader.rank === 2 ? '🥈' : '🥉'}
              </span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export default LeaderboardCard;
