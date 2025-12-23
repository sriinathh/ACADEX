import React from 'react';

const EmptyState = ({ icon: Icon, title, description }) => {
  return (
    <div className="text-center py-16 text-gray-500">
      {Icon && <Icon className="text-6xl mx-auto mb-4 opacity-30" />}
      <p className="text-lg mb-2">{title}</p>
      {description && <p className="text-sm">{description}</p>}
    </div>
  );
};

export default EmptyState;
