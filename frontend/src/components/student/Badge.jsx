import React from 'react';
import {
  FaCheckCircle,
  FaExclamationTriangle,
  FaTimesCircle,
  FaClock,
} from 'react-icons/fa';

const Badge = ({ type, children, icon: CustomIcon }) => {
  const variants = {
    success: {
      bg: 'bg-green-100',
      text: 'text-green-700',
      icon: FaCheckCircle,
    },
    warning: {
      bg: 'bg-yellow-100',
      text: 'text-yellow-700',
      icon: FaExclamationTriangle,
    },
    error: {
      bg: 'bg-red-100',
      text: 'text-red-700',
      icon: FaTimesCircle,
    },
    pending: {
      bg: 'bg-gray-100',
      text: 'text-gray-700',
      icon: FaClock,
    },
    info: {
      bg: 'bg-blue-100',
      text: 'text-blue-700',
      icon: null,
    },
  };

  const variant = variants[type] || variants.info;
  const Icon = CustomIcon || variant.icon;

  return (
    <span
      className={`px-3 py-1 rounded-full text-xs font-semibold flex items-center gap-1 ${variant.bg} ${variant.text}`}
    >
      {Icon && <Icon className="text-sm" />}
      {children}
    </span>
  );
};

export default Badge;
