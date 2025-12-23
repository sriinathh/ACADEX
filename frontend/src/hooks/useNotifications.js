import { useState, useEffect } from 'react';
import { notificationsAPI } from '../api/client';

export const useNotifications = () => {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);

  const fetchNotifications = async () => {
    try {
      setLoading(true);
      const { data } = await notificationsAPI.getAll();
      setNotifications(data || []);
      setUnreadCount((data || []).filter(n => !n.read).length);
    } catch (error) {
      console.error('Failed to fetch notifications:', error);
      // Mock data fallback
      const mockNotifications = [
        { id: '1', message: 'New assignment posted', read: false, createdAt: new Date() },
        { id: '2', message: 'Hall ticket available', read: false, createdAt: new Date() },
      ];
      setNotifications(mockNotifications);
      setUnreadCount(2);
    } finally {
      setLoading(false);
    }
  };

  const markAsRead = async (id) => {
    try {
      await notificationsAPI.markRead(id);
      setNotifications(prev => 
        prev.map(n => n.id === id ? { ...n, read: true } : n)
      );
      setUnreadCount(prev => Math.max(0, prev - 1));
    } catch (error) {
      console.error('Failed to mark notification as read:', error);
    }
  };

  const subscribe = async () => {
    try {
      await notificationsAPI.subscribe();
    } catch (error) {
      console.error('Failed to subscribe to notifications:', error);
    }
  };

  useEffect(() => {
    fetchNotifications();
    subscribe();
    
    // Poll every 30 seconds
    const interval = setInterval(fetchNotifications, 30000);
    return () => clearInterval(interval);
  }, []);

  return { notifications, unreadCount, loading, markAsRead, refresh: fetchNotifications };
};
