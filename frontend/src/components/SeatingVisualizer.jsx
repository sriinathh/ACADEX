import React, { useState, useEffect } from 'react';
import { seatingAPI } from '../api/client';
import { useAuth } from '../context/AuthContext';

const SeatingVisualizer = () => {
  const { user } = useAuth();
  const [seating, setSeating] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchSeating();
  }, []);

  const fetchSeating = async () => {
    try {
      setLoading(true);
      const { data } = await seatingAPI.getCurrent(user?._id || user?.id);
      setSeating(data);
    } catch (error) {
      console.error('Failed to fetch seating:', error);
      // Mock data fallback
      setSeating({
        room: 'Block A, Room 101',
        bench: 'B-12',
        seat: '24',
        row: 3,
        column: 4,
      });
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-white p-6 rounded-xl shadow-sm border animate-pulse">
        <div className="h-6 bg-gray-200 rounded w-1/2 mb-4"></div>
        <div className="h-40 bg-gray-200 rounded"></div>
      </div>
    );
  }

  if (!seating) return null;

  // Generate grid (5x5)
  const renderSeatGrid = () => {
    const grid = [];
    for (let row = 0; row < 5; row++) {
      for (let col = 0; col < 5; col++) {
        const isYourSeat = row === (seating.row - 1) && col === (seating.column - 1);
        grid.push(
          <div
            key={`${row}-${col}`}
            className={`w-6 h-6 rounded transition ${
              isYourSeat
                ? 'bg-emerald-600 animate-pulse'
                : 'bg-gray-200'
            }`}
          />
        );
      }
    }
    return grid;
  };

  return (
    <div className="bg-white p-6 rounded-xl shadow-sm border">
      <h3 className="text-lg font-bold text-gray-900 mb-4">Seating Arrangement</h3>
      
      <div className="bg-blue-50 p-4 rounded-lg border border-blue-200 mb-4">
        <div className="grid grid-cols-3 gap-4 text-center">
          <div>
            <p className="text-xs text-gray-500 mb-1">Room</p>
            <p className="font-bold text-blue-700">{seating.room}</p>
          </div>
          <div>
            <p className="text-xs text-gray-500 mb-1">Bench</p>
            <p className="font-bold text-blue-700">{seating.bench}</p>
          </div>
          <div>
            <p className="text-xs text-gray-500 mb-1">Seat</p>
            <p className="font-bold text-blue-700">{seating.seat}</p>
          </div>
        </div>
      </div>

      <div className="bg-gray-50 p-4 rounded-lg">
        <p className="text-xs text-gray-500 mb-3 text-center">Seating Map</p>
        <div className="grid grid-cols-5 gap-2 max-w-xs mx-auto">
          {renderSeatGrid()}
        </div>
        <div className="flex items-center justify-center gap-4 mt-4 text-xs">
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 bg-emerald-600 rounded"></div>
            <span className="text-gray-600">Your Seat</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 bg-gray-200 rounded"></div>
            <span className="text-gray-600">Other</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SeatingVisualizer;
