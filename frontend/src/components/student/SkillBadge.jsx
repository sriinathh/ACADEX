import React from 'react';
import { FaStar, FaMedal, FaTrophy, FaCrown, FaFire, FaRocket } from 'react-icons/fa';

const BADGE_ICONS = {
  star: FaStar,
  medal: FaMedal,
  trophy: FaTrophy,
  crown: FaCrown,
  fire: FaFire,
  rocket: FaRocket,
};

const BADGE_COLORS = {
  bronze: 'bg-gradient-to-br from-orange-400 to-orange-600',
  silver: 'bg-gradient-to-br from-gray-300 to-gray-500',
  gold: 'bg-gradient-to-br from-yellow-400 to-yellow-600',
  platinum: 'bg-gradient-to-br from-purple-400 to-purple-600',
  blue: 'bg-gradient-to-br from-blue-400 to-blue-600',
  green: 'bg-gradient-to-br from-green-400 to-green-600',
};

export default function SkillBadge({ 
  name, 
  icon = 'star', 
  color = 'blue', 
  level,
  unlocked = true,
  description 
}) {
  const IconComponent = BADGE_ICONS[icon] || FaStar;
  const badgeColor = BADGE_COLORS[color] || BADGE_COLORS.blue;

  return (
    <div className={`flex flex-col items-center space-y-2 p-4 rounded-lg transition-all hover:scale-105 ${
      unlocked ? 'opacity-100' : 'opacity-40 grayscale'
    }`}>
      <div className={`w-16 h-16 ${badgeColor} rounded-full flex items-center justify-center shadow-lg ${
        unlocked ? 'animate-pulse' : ''
      }`}>
        <IconComponent className="text-white text-2xl" />
      </div>
      <div className="text-center">
        <h4 className="text-sm font-semibold text-gray-800">{name}</h4>
        {level && (
          <span className="text-xs text-gray-500">Level {level}</span>
        )}
        {description && (
          <p className="text-xs text-gray-600 mt-1 max-w-[120px]">{description}</p>
        )}
      </div>
      {!unlocked && (
        <span className="text-xs text-gray-400 font-medium">Locked</span>
      )}
    </div>
  );
}
