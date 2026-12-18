'use client';

import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { CheckCircle2, AlertCircle, AlertTriangle, Info, X, Bell } from 'lucide-react';
import { useLanguage } from './LanguageContext';
import { useAuth } from './AuthContext';
import API from '@/services/api';

export type ToastType = 'success' | 'error' | 'warning' | 'info';

export type NotificationCategory =
  | 'restaurant'
  | 'frontdesk'
  | 'housekeeping'
  | 'finance'
  | 'security'
  | 'hr'
  | 'general';

export interface ToastItem {
  id: string;
  type: ToastType;
  title: string;
  message: string;
  duration?: number;
  targetRoles?: string[];
  category?: NotificationCategory;
  createdAt: number;
}

export interface NotificationItem {
  id: string;
  type: ToastType;
  title: string;
  message: string;
  createdAt: number;
  read: boolean;
  targetRoles?: string[];
  category?: NotificationCategory;
}

/**
 * Deduce notification department category from metadata, title, and message
 */
export function getNotificationCategory(n: {
  title?: string;
  message?: string;
  category?: NotificationCategory;
}): NotificationCategory {
  if (n.category) return n.category;
  const text = `${n.title || ''} ${n.message || ''}`.toLowerCase();

  // Restaurant & Kitchen dining orders / menus
  if (
    text.includes('dining order') ||
    text.includes('chef special') ||
    text.includes('kot-') ||
    text.includes('kitchen') ||
    text.includes('restaurant') ||
    text.includes('menu item') ||
    text.includes('ምግብ') ||
    text.includes('መጠጥ') ||
    text.includes('ኩሽና') ||
    text.includes('ሬስቶራንት')
  ) {
    return 'restaurant';
  }

  // Front Desk / Guest Reservations & Inquiries
  if (
    text.includes('reservation') ||
    text.includes('booking') ||
    text.includes('check-in') ||
    text.includes('check-out') ||
    text.includes('front desk') ||
    text.includes('receptionist') ||
    text.includes('complaint') ||
    text.includes('ቅሬታ') ||
    text.includes('የክፍል ምዝገባ') ||
    text.includes('የፊት ጠረጴዛ')
  ) {
    return 'frontdesk';
  }

  // Housekeeping & Cleaning
  if (
    text.includes('cleaning') ||
    text.includes('housekeeping') ||
    text.includes('housekeeper') ||
    text.includes('turnover') ||
    text.includes('sanitization') ||
    text.includes('towel') ||
    text.includes('linen') ||
    text.includes('ጽዳት') ||
    text.includes('ክፍል ጽዳት')
  ) {
    return 'housekeeping';
  }

  // Finance & Accounting
  if (
    text.includes('shortage') ||
    text.includes('reconcile') ||
    text.includes('audit') ||
    text.includes('finance') ||
    text.includes('accountant') ||
    text.includes('payment') ||
    text.includes('folio') ||
    text.includes('billing') ||
    text.includes('invoice') ||
    text.includes('የጥሬ ገንዘብ') ||
    text.includes('የሂሳብ') ||
    text.includes('ኦዲት')
  ) {
    return 'finance';
  }

  // Security
  if (
    text.includes('security') ||
    text.includes('gate') ||
    text.includes('cctv') ||
    text.includes('checkpoint') ||
    text.includes('incident') ||
    text.includes('ደህንነት') ||
    text.includes('ጥበቃ')
  ) {
    return 'security';
  }

  // HR & Recruitment
  if (
    text.includes('applicant') ||
    text.includes('recruitment') ||
    text.includes('hr') ||
    text.includes('attendance') ||
    text.includes('የሰው ኃይል') ||
    text.includes('ቅጥር')
  ) {
    return 'hr';
  }

  return 'general';
}

/**
 * Strict role-based notification filtering ensuring departments do NOT bleed
 * into unrelated roles (e.g. restaurant dining orders will never show to receptionist).
 */
export function isNotificationForUser(
  n: {
    title?: string;
    message?: string;
    targetRoles?: string[];
    category?: NotificationCategory;
  },
  userRole?: string
): boolean {
  if (!userRole) return false;

  // Hotel Executive Managers & Admins have full hotel-wide visibility
  const isExecutive = ['Super Admin', 'Admin', 'Hotel Manager', 'Manager'].includes(userRole);
  if (isExecutive) return true;

  const category = getNotificationCategory(n);

  switch (category) {
    case 'restaurant':
      // Restaurant staff only
      return ['Restaurant', 'Restaurant Manager'].includes(userRole);

    case 'frontdesk':
      // Front desk staff only (receptionist)
      return ['Receptionist'].includes(userRole);

    case 'housekeeping':
      // Housekeeping staff and receptionist (for room readiness coordination)
      return ['Housekeeping', 'Housekeeper', 'Receptionist'].includes(userRole);

    case 'finance':
      // Accountant staff only
      return ['Accountant'].includes(userRole);

    case 'security':
      // Security officers and receptionist (emergency alerts)
      return ['Security', 'Receptionist'].includes(userRole);

    case 'hr':
      // HR team only
      return ['HR', 'HR Manager'].includes(userRole);

    case 'general':
    default:
      if (!n.targetRoles || n.targetRoles.includes('all')) return true;
      return n.targetRoles.includes(userRole);
  }
}

interface ToastContextType {
  showToast: (type: ToastType, title: string, message: string, duration?: number) => void;
  broadcastToast: (
    type: ToastType,
    title: string,
    message: string,
    targetRoles?: string[],
    duration?: number,
    category?: NotificationCategory
  ) => void;
  dismissToast: (id: string) => void;
  notifications: NotificationItem[];
  unreadCount: number;
  markAsRead: (id: string) => void;
  markAllAsRead: () => void;
  clearNotifications: () => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const { lang } = useLanguage();
  const { user } = useAuth();
  const userRef = useRef(user);

  useEffect(() => {
    userRef.current = user;
  }, [user]);

  // Synchronize active Housekeeping tasks and Guest Reservations into notifications
  const syncTasksAndReservations = useCallback((currentNotifs: NotificationItem[]): NotificationItem[] => {
    if (typeof window === 'undefined') return currentNotifs;
    let updated = [...currentNotifs];
    let changed = false;

    // 1. Synchronize Housekeeping turnover tasks
    try {
      const storedTasksStr = localStorage.getItem('golden_hotel_housekeeping_tasks');
      if (storedTasksStr) {
        const tasks: any[] = JSON.parse(storedTasksStr);
        if (Array.isArray(tasks) && tasks.length > 0) {
          const activeTasks = tasks.filter((t) => t.status === 'Cleaning' || t.status === 'In-Progress');
          const completedRooms = new Set(
            tasks.filter((t) => t.status === 'Completed').map((t) => String(t.room_number))
          );

          updated = updated.map((n) => {
            if (n.category === 'housekeeping' && !n.read) {
              const matchRoom = n.title?.match(/Room\s*(\w+)|ክፍል\s*(\w+)/i) || n.message?.match(/Room\s*(\w+)|ክፍል\s*(\w+)/i);
              const foundNum = matchRoom ? matchRoom[1] || matchRoom[2] : null;
              if (foundNum && completedRooms.has(foundNum) && !activeTasks.some((t) => String(t.room_number) === foundNum)) {
                changed = true;
                return { ...n, read: true };
              }
            }
            return n;
          });

          activeTasks.forEach((task) => {
            const roomNum = String(task.room_number);
            const notifId = `hk-task-${task.id || roomNum}`;
            const alreadyExists = updated.some(
              (n) => n.id === notifId || (n.category === 'housekeeping' && (n.title.includes(`ክፍል ${roomNum}`) || n.title.includes(`Room ${roomNum}`)) && !n.read)
            );

            if (!alreadyExists) {
              const guestName = task.guest_name ? ` (${task.guest_name})` : '';
              const newNotif: NotificationItem = {
                id: notifId,
                type: 'warning',
                title: lang === 'am' ? `አስቸኳይ የክፍል ጽዳት (ክፍል ${roomNum})` : `Urgent Turnover Alert (Room ${roomNum})`,
                message: task.notes || (lang === 'am'
                  ? `ክፍል ${roomNum}${guestName} እንግዳ ወጥቷል፤ አስቸኳይ ጽዳትና ፍተሻ ያስፈልገዋል።`
                  : `Guest checked out from Room ${roomNum}${guestName}. Urgent turnover cleaning and inspection required.`),
                createdAt: task.created_at ? new Date(task.created_at).getTime() : Date.now(),
                read: false,
                targetRoles: ['Housekeeping', 'Housekeeper', 'Receptionist', 'Front Desk', 'Hotel Manager', 'Manager', 'Super Admin'],
                category: 'housekeeping',
              };
              updated = [newNotif, ...updated];
              changed = true;
            }
          });
        }
      }
    } catch {}

    // 2. Synchronize Guest Reservations & Arrivals (e.g. Alemitu Kakiso or any new booking)
    try {
      const storedResStr = localStorage.getItem('golden_hotel_reservations');
      const deletedResList: string[] = JSON.parse(localStorage.getItem('golden_hotel_deleted_reservations') || '[]');
      const deletedSet = new Set(deletedResList.map(String));

      // Remove any notifications belonging to permanently deleted reservations
      if (deletedSet.size > 0) {
        const cleaned = updated.filter((n) => {
          for (const dId of deletedSet) {
            if (n.id?.includes(`res-arrival-${dId}`) || n.id?.includes(`res-checkin-${dId}`) || n.id === `res-${dId}`) {
              changed = true;
              return false;
            }
          }
          return true;
        });
        updated = cleaned;
      }

      if (storedResStr) {
        const reservations: any[] = JSON.parse(storedResStr);
        if (Array.isArray(reservations) && reservations.length > 0) {
          reservations.forEach((r) => {
            const resIdStr = String(r.reservation_id || '');
            if (deletedSet.has(resIdStr)) return;

            const roomNum = String(r.room_number || '');
            const guestName = r.guest_name || 'Guest';

            if (r.status === 'Confirmed') {
              const notifId = `res-arrival-${r.reservation_id || roomNum}`;
              const alreadyExists = updated.some(
                (n) => n.id === notifId || (n.category === 'frontdesk' && n.title.includes(roomNum) && n.message.includes(guestName) && !n.read)
              );

              if (!alreadyExists) {
                const newNotif: NotificationItem = {
                  id: notifId,
                  type: 'info',
                  title: lang === 'am' ? `አዲስ የእንግዳ ምዝገባ (ክፍል ${roomNum})` : `New Guest Arrival (Room ${roomNum})`,
                  message: lang === 'am'
                    ? `እንግዳ ${guestName} ለክፍል ${roomNum} ተመዝግቧል፤ መግቢያ ይጠብቃል።`
                    : `Guest ${guestName} registered for Room ${roomNum} awaiting check-in.`,
                  createdAt: r.created_at ? new Date(r.created_at).getTime() : Date.now(),
                  read: false,
                  targetRoles: ['Receptionist', 'Front Desk', 'Hotel Manager', 'Manager', 'Super Admin'],
                  category: 'frontdesk',
                };
                updated = [newNotif, ...updated];
                changed = true;
              }
            } else if (r.status === 'Checked-In') {
              const checkinNotifId = `res-checkin-${r.reservation_id || roomNum}`;
              const arrivalNotifId = `res-arrival-${r.reservation_id || roomNum}`;

              // Mark any earlier arrival notification as read
              updated = updated.map((n) => (n.id === arrivalNotifId ? { ...n, read: true } : n));

              const alreadyExists = updated.some(
                (n) => n.id === checkinNotifId || (n.category === 'frontdesk' && n.type === 'success' && n.title.includes(roomNum) && n.message.includes(guestName))
              );

              if (!alreadyExists) {
                const newNotif: NotificationItem = {
                  id: checkinNotifId,
                  type: 'success',
                  title: lang === 'am' ? `እንግዳ ገብቷል (ክፍል ${roomNum})` : `Guest Checked-In (Room ${roomNum})`,
                  message: lang === 'am'
                    ? `እንግዳ ${guestName} ወደ ክፍል ${roomNum} ገብቷል።`
                    : `Guest ${guestName} checked into Room ${roomNum}.`,
                  createdAt: r.created_at ? new Date(r.created_at).getTime() : Date.now(),
                  read: false,
                  targetRoles: ['Receptionist', 'Front Desk', 'Housekeeping', 'Hotel Manager', 'Manager', 'Super Admin'],
                  category: 'frontdesk',
                };
                updated = [newNotif, ...updated];
                changed = true;
              }
            }
          });
        }
      }
    } catch {}

    if (changed) {
      const sliced = updated.slice(0, 50);
      try {
        localStorage.setItem('golden_hotel_notifications', JSON.stringify(sliced));
      } catch {}
      return sliced;
    }
    return currentNotifs;
  }, [lang]);

  // Load persisted notifications on mount & sanitize legacy items
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      let currentItems: NotificationItem[] = [];
      const stored = localStorage.getItem('golden_hotel_notifications');
      if (stored) {
        const parsed: NotificationItem[] = JSON.parse(stored);
        currentItems = parsed.map((item) => {
          const cat = getNotificationCategory(item);
          return {
            ...item,
            category: cat,
            // If restaurant notification had Receptionist mistakenly added in past, strip it
            targetRoles:
              cat === 'restaurant' && item.targetRoles
                ? item.targetRoles.filter((r) => r !== 'Receptionist' && r !== 'Front Desk')
                : item.targetRoles,
          };
        });
      }

      const synced = syncTasksAndReservations(currentItems);
      setNotifications(synced);
      localStorage.setItem('golden_hotel_notifications', JSON.stringify(synced));
    } catch {}
  }, [syncTasksAndReservations]);

  // Helper to persist notifications to localStorage
  const saveNotificationsToStorage = useCallback((items: NotificationItem[]) => {
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('golden_hotel_notifications', JSON.stringify(items));
        window.dispatchEvent(new Event('storage'));
      } catch {}
    }
  }, []);

  // Fetch from PostgreSQL database and sync with local store for cross-device support
  useEffect(() => {
    let isMounted = true;
    const fetchDbNotifications = async () => {
      try {
        const res = await API.get('/notifications');
        const dbItems: NotificationItem[] = res.data?.data || res.data || [];
        if (Array.isArray(dbItems) && dbItems.length > 0 && isMounted) {
          setNotifications((prev) => {
            const map = new Map<string, NotificationItem>();
            prev.forEach((item) => map.set(item.id, item));
            dbItems.forEach((item) => map.set(item.id, { ...map.get(item.id), ...item }));
            const merged = Array.from(map.values()).sort((a, b) => b.createdAt - a.createdAt).slice(0, 50);
            saveNotificationsToStorage(merged);
            return merged;
          });
        }
      } catch {
        // Fallback silently to offline/localStorage cache
      }
    };

    fetchDbNotifications();
    return () => {
      isMounted = false;
    };
  }, [saveNotificationsToStorage]);

  // Dismiss a toast by id
  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Mark single notification as read in state, localStorage, and PostgreSQL
  const markAsRead = useCallback(
    (id: string) => {
      setNotifications((prev) => {
        const updated = prev.map((item) => (item.id === id ? { ...item, read: true } : item));
        saveNotificationsToStorage(updated);
        return updated;
      });
      API.patch(`/notifications/${id}/read`, {}).catch(() => {});
    },
    [saveNotificationsToStorage]
  );

  // Mark all notifications as read in state, localStorage, and PostgreSQL
  const markAllAsRead = useCallback(() => {
    setNotifications((prev) => {
      const updated = prev.map((item) => ({ ...item, read: true }));
      saveNotificationsToStorage(updated);
      return updated;
    });
    API.post('/notifications/mark-all-read', {}).catch(() => {});
  }, [saveNotificationsToStorage]);

  // Clear all notifications in state, localStorage, and PostgreSQL
  const clearNotifications = useCallback(() => {
    setNotifications([]);
    saveNotificationsToStorage([]);
    API.delete('/notifications', {}).catch(() => {});
  }, [saveNotificationsToStorage]);

  // Show a local toast in current view
  const showToast = useCallback(
    (type: ToastType, title: string, message: string, duration = 4500) => {
      const id = `${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
      const newToast: ToastItem = {
        id,
        type,
        title,
        message,
        duration,
        createdAt: Date.now(),
      };

      setToasts((prev) => [newToast, ...prev].slice(0, 5));

      if (duration > 0) {
        setTimeout(() => {
          dismissToast(id);
        }, duration);
      }
    },
    [dismissToast]
  );

  // Broadcast toast to targeted staff roles and record as persistent notification
  const broadcastToast = useCallback(
    (
      type: ToastType,
      title: string,
      message: string,
      targetRoles?: string[],
      duration = 5000,
      category?: NotificationCategory
    ) => {
      const notifId = `${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
      const derivedCategory = category || getNotificationCategory({ title, message });

      // Determine default target roles based on department if none specified
      let finalTargetRoles = targetRoles;
      if (!finalTargetRoles || finalTargetRoles.length === 0) {
        switch (derivedCategory) {
          case 'restaurant':
            finalTargetRoles = ['Restaurant', 'Restaurant Manager', 'Kitchen', 'Hotel Manager', 'Manager', 'Super Admin'];
            break;
          case 'frontdesk':
            finalTargetRoles = ['Receptionist', 'Front Desk', 'Hotel Manager', 'Manager', 'Super Admin'];
            break;
          case 'housekeeping':
            finalTargetRoles = ['Housekeeping', 'Housekeeper', 'Receptionist', 'Front Desk', 'Hotel Manager', 'Manager', 'Super Admin'];
            break;
          case 'finance':
            finalTargetRoles = ['Accountant', 'Finance', 'Hotel Manager', 'Manager', 'Super Admin'];
            break;
          case 'security':
            finalTargetRoles = ['Security', 'Receptionist', 'Front Desk', 'Hotel Manager', 'Manager', 'Super Admin'];
            break;
          case 'hr':
            finalTargetRoles = ['HR', 'HR Manager', 'Hotel Manager', 'Manager', 'Super Admin'];
            break;
          default:
            finalTargetRoles = ['all'];
        }
      }

      // 1. Show locally only if current user's role is permitted to see it
      const currentUserRole = userRef.current?.role;
      if (
        isNotificationForUser(
          { title, message, targetRoles: finalTargetRoles, category: derivedCategory },
          currentUserRole
        )
      ) {
        showToast(type, title, message, duration);
      }

      // 2. Add to persistent notifications
      const newNotification: NotificationItem = {
        id: notifId,
        type,
        title,
        message,
        createdAt: Date.now(),
        read: false,
        targetRoles: finalTargetRoles,
        category: derivedCategory,
      };

      setNotifications((prev) => {
        const updated = [newNotification, ...prev.filter((p) => p.id !== notifId)].slice(0, 50);
        if (typeof window !== 'undefined') {
          try {
            localStorage.setItem('golden_hotel_notifications', JSON.stringify(updated));
          } catch {}
        }
        return updated;
      });

      // 3. Broadcast via localStorage for other open tabs
      if (typeof window !== 'undefined') {
        try {
          const payload = {
            id: notifId,
            type,
            title,
            message,
            targetRoles: finalTargetRoles,
            category: derivedCategory,
            duration,
            timestamp: Date.now(),
          };
          localStorage.setItem('golden_hotel_toast_broadcast', JSON.stringify(payload));
          window.dispatchEvent(new Event('storage'));
        } catch {}
      }

      // 4. Persist to PostgreSQL database for cross-device synchronization
      API.post('/notifications', {
        id: notifId,
        type,
        category: derivedCategory,
        title,
        message,
        targetRoles: finalTargetRoles,
      }).catch(() => {});
    },
    [showToast]
  );

  // Listen to cross-tab broadcast toasts and notification storage updates
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const handleStorage = (e: StorageEvent) => {
      if (e.key === 'golden_hotel_notifications' && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue);
          setNotifications(syncTasksAndReservations(parsed));
        } catch {}
      }

      if (
        e.key === 'golden_hotel_housekeeping_tasks' ||
        e.key === 'golden_hotel_rooms' ||
        e.key === 'golden_hotel_reservations'
      ) {
        setNotifications((prev) => syncTasksAndReservations(prev));
      }

      if (e.key === 'golden_hotel_toast_broadcast' && e.newValue) {
        try {
          const data = JSON.parse(e.newValue);
          // Check if expired (> 5 seconds ago)
          if (Date.now() - data.timestamp > 5000) return;

          // Check if permitted for this user's role
          const currentUserRole = userRef.current?.role;
          if (!isNotificationForUser(data, currentUserRole)) {
            return;
          }

          // Show floating toast
          showToast(data.type || 'info', data.title, data.message, data.duration || 4500);

          // Add to notifications if not already present
          setNotifications((prev) => {
            if (prev.some((p) => p.id === data.id)) return prev;
            const item: NotificationItem = {
              id: data.id,
              type: data.type || 'info',
              title: data.title,
              message: data.message,
              createdAt: data.timestamp || Date.now(),
              read: false,
              targetRoles: data.targetRoles,
              category: data.category || getNotificationCategory(data),
            };
            return [item, ...prev].slice(0, 50);
          });
        } catch {}
      }
    };

    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, [showToast, syncTasksAndReservations]);

  // Calculate unread count strictly targeted to current user's role
  const currentUserRole = user?.role;
  const unreadCount = notifications.filter((n) => {
    if (n.read) return false;
    return isNotificationForUser(n, currentUserRole);
  }).length;

  return (
    <ToastContext.Provider
      value={{
        showToast,
        broadcastToast,
        dismissToast,
        notifications,
        unreadCount,
        markAsRead,
        markAllAsRead,
        clearNotifications,
      }}
    >
      {children}

      {/* Floating Toast Container */}
      <div
        className="fixed top-5 right-5 z-[99999] flex flex-col gap-2.5 max-w-sm w-full pointer-events-none px-4 sm:px-0"
        aria-live="polite"
        role="region"
      >
        {toasts.map((t) => {
          const config = {
            success: {
              border: 'border-emerald-500/40',
              bg: 'bg-[#183B36] text-white shadow-xl',
              badge: 'bg-emerald-500 text-white',
              icon: <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />,
              accent: 'bg-emerald-400',
            },
            error: {
              border: 'border-rose-500/40',
              bg: 'bg-rose-950 text-white shadow-xl',
              badge: 'bg-rose-600 text-white',
              icon: <AlertCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />,
              accent: 'bg-rose-400',
            },
            warning: {
              border: 'border-amber-500/40',
              bg: 'bg-amber-950 text-white shadow-xl',
              badge: 'bg-amber-500 text-white',
              icon: <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />,
              accent: 'bg-amber-400',
            },
            info: {
              border: 'border-[#D4AF37]/40',
              bg: 'bg-[#183B36] text-white shadow-xl',
              badge: 'bg-[#D4AF37] text-[#183B36]',
              icon: <Bell className="w-5 h-5 text-[#D4AF37] shrink-0 mt-0.5" />,
              accent: 'bg-[#D4AF37]',
            },
          }[t.type];

          return (
            <div
              key={t.id}
              className={`pointer-events-auto rounded-2xl p-4 border backdrop-blur-md transition-all duration-300 transform translate-y-0 opacity-100 shadow-2xl flex flex-col relative overflow-hidden animate-in slide-in-from-top-3 ${config.bg} ${config.border}`}
            >
              <div className="flex items-start gap-3">
                {config.icon}
                <div className="flex-1 min-w-0 pr-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 font-serif text-[#D4AF37]">
                    {t.title}
                  </h4>
                  <p className="text-xs text-white/90 mt-1 leading-relaxed font-sans break-words">
                    {t.message}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => dismissToast(t.id)}
                  className="p-1 rounded-lg text-white/60 hover:text-white hover:bg-white/10 transition cursor-pointer shrink-0"
                  aria-label="Close notification"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Animated Progress Bar */}
              {t.duration && t.duration > 0 && (
                <div className="absolute bottom-0 left-0 right-0 h-1 bg-white/10 overflow-hidden">
                  <div
                    className={`h-full ${config.accent} transition-all`}
                    style={{
                      animation: `shrinkWidth ${t.duration}ms linear forwards`,
                    }}
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>

      <style jsx global>{`
        @keyframes shrinkWidth {
          from {
            width: 100%;
          }
          to {
            width: 0%;
          }
        }
      `}</style>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
}
