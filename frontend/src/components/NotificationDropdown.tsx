'use client';

import React, { useState, useRef, useEffect } from 'react';
// @ts-ignore
import { createPortal } from 'react-dom';
import {
  Bell,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Info,
  CheckCheck,
  Trash2,
  X,
  ExternalLink,
} from 'lucide-react';
import { useToast, isNotificationForUser } from '@/context/ToastContext';
import type { NotificationItem } from '@/context/ToastContext';
import { useLanguage } from '@/context/LanguageContext';
import { useAuth } from '@/context/AuthContext';

function formatRelativeTime(timestamp: number, lang: 'en' | 'am'): string {
  const diffSec = Math.floor((Date.now() - timestamp) / 1000);
  if (diffSec < 45) {
    return lang === 'am' ? 'አሁን' : 'Just now';
  }
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) {
    return lang === 'am' ? `ከ ${diffMin} ደቂቃ በፊት` : `${diffMin}m ago`;
  }
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) {
    return lang === 'am' ? `ከ ${diffHour} ሰዓት በፊት` : `${diffHour}h ago`;
  }
  const diffDay = Math.floor(diffHour / 24);
  return lang === 'am' ? `ከ ${diffDay} ቀን በፊት` : `${diffDay}d ago`;
}

interface NotificationDropdownProps {
  buttonClassName?: string;
  align?: 'left' | 'right';
  openDirection?: 'up' | 'down';
}

export default function NotificationDropdown({
  buttonClassName,
  align = 'right',
  openDirection = 'down',
}: NotificationDropdownProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [coords, setCoords] = useState<{ top?: number; bottom?: number; left?: number; right?: number }>({});
  const dropdownRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const { lang } = useLanguage();
  const { user } = useAuth();
  const {
    notifications,
    unreadCount,
    markAsRead,
    markAllAsRead,
    clearNotifications,
  } = useToast();

  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    setMounted(true);
    const checkMobile = () => setIsMobile(window.innerWidth < 768);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  const updatePosition = () => {
    if (!buttonRef.current) return;
    const rect = buttonRef.current.getBoundingClientRect();
    const mobile = window.innerWidth < 768;
    setIsMobile(mobile);

    if (mobile) {
      setCoords({});
    } else if (openDirection === 'up') {
      // If opened from a left sidebar (near screen left edge)
      if (rect.left < 320) {
        setCoords({
          left: rect.right + 12,
          bottom: Math.max(16, window.innerHeight - rect.bottom),
        });
      } else {
        setCoords({
          bottom: window.innerHeight - rect.top + 8,
          right: Math.max(16, window.innerWidth - rect.right),
        });
      }
    } else {
      // Downward direction (e.g. from top bar)
      if (align === 'left') {
        setCoords({
          top: rect.bottom + 8,
          left: Math.max(16, rect.left),
        });
      } else {
        setCoords({
          top: rect.bottom + 8,
          right: Math.max(16, window.innerWidth - rect.right),
        });
      }
    }
  };

  // Close on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(target) &&
        buttonRef.current &&
        !buttonRef.current.contains(target)
      ) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      updatePosition();
      document.addEventListener('mousedown', handleClickOutside);
      window.addEventListener('resize', updatePosition);
      window.addEventListener('scroll', updatePosition, true);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
    };
  }, [isOpen]);

  // Filter visible notifications strictly for current user's role & department
  const currentUserRole = user?.role;
  const visibleNotifications = notifications.filter((n) =>
    isNotificationForUser(n, currentUserRole)
  );

  const handleNotificationClick = (notif: NotificationItem) => {
    markAsRead(notif.id);
    const match = notif.title?.match(/Room\s*(\w+)|ክፍል\s*(\w+)/i) || notif.message?.match(/Room\s*(\w+)|ክፍል\s*(\w+)/i);
    const roomNum = match ? match[1] || match[2] : null;
    if (roomNum) {
      const el = document.getElementById(`turnover-card-${roomNum}`) || document.getElementById(`room-card-${roomNum}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        el.classList.add('ring-4', 'ring-amber-500', 'scale-[1.02]');
        setTimeout(() => {
          el.classList.remove('ring-4', 'ring-amber-500', 'scale-[1.02]');
        }, 2500);
        setIsOpen(false);
      }
    }
  };

  const getIcon = (type: NotificationItem['type']) => {
    switch (type) {
      case 'error':
        return <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />;
      case 'warning':
        return <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />;
      case 'success':
        return <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />;
      case 'info':
      default:
        return <Bell className="w-4 h-4 text-[#8B6914] shrink-0 mt-0.5" />;
    }
  };

  const getBorderColor = (type: NotificationItem['type']) => {
    switch (type) {
      case 'error':
        return 'border-l-rose-500';
      case 'warning':
        return 'border-l-amber-500';
      case 'success':
        return 'border-l-emerald-500';
      case 'info':
      default:
        return 'border-l-[#D4AF37]';
    }
  };

  return (
    <div className="relative inline-block">
      {/* Bell Button */}
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-haspopup="true"
        aria-expanded={isOpen}
        className={
          buttonClassName ||
          'p-2 rounded-xl bg-white hover:bg-[#FAF8F5] text-[#183B36] hover:text-[#A05C3B] border border-[#E5DDD5] shadow-2xs hover:shadow-xs transition active:scale-95 cursor-pointer relative flex items-center justify-center'
        }
        title={
          unreadCount > 0
            ? lang === 'am'
              ? `${unreadCount} አዲስ ማሳወቂያዎች አሉዎት`
              : `${unreadCount} new notifications`
            : lang === 'am'
            ? 'ማሳወቂያዎች'
            : 'Notifications'
        }
      >
        <Bell className="w-4 h-4 text-[#183B36]" />

        {/* Real Red Number Badge - Only rendered when unreadCount > 0 */}
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 bg-rose-600 text-white text-[10px] font-bold rounded-full flex items-center justify-center shadow-md border-2 border-white animate-pulse">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {/* Dropdown Popover via Portal */}
      {isOpen && mounted && createPortal(
        <>
          {/* Mobile Backdrop Overlay */}
          {isMobile && (
            <div
              className="fixed inset-0 bg-black/60 backdrop-blur-xs z-[99998] animate-in fade-in duration-200"
              onClick={() => setIsOpen(false)}
            />
          )}

          <div
            ref={dropdownRef}
            style={
              isMobile
                ? {
                    position: 'fixed',
                    left: '8px',
                    right: '8px',
                    bottom: '12px',
                    zIndex: 99999,
                  }
                : {
                    position: 'fixed',
                    top: coords.top !== undefined ? `${coords.top}px` : undefined,
                    bottom: coords.bottom !== undefined ? `${coords.bottom}px` : undefined,
                    left: coords.left !== undefined ? `${coords.left}px` : undefined,
                    right: coords.right !== undefined ? `${coords.right}px` : undefined,
                    zIndex: 99999,
                  }
            }
            className={
              isMobile
                ? "max-w-lg mx-auto w-auto animate-in slide-in-from-bottom-5 duration-200"
                : "w-80 sm:w-96 max-w-[calc(100vw-24px)] animate-in fade-in zoom-in-95 duration-150"
            }
          >
            <div className="bg-[#F7F4EE] border border-[#E5DDD5] rounded-3xl sm:rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[82vh] sm:max-h-[520px]">
              {/* Mobile Drag Indicator */}
              {isMobile && (
                <div
                  className="pt-2 pb-1 bg-white flex justify-center cursor-pointer select-none"
                  onClick={() => setIsOpen(false)}
                >
                  <div className="w-12 h-1.5 rounded-full bg-[#D5CDC5]" />
                </div>
              )}
          {/* Header */}
          <div className="p-3.5 bg-white border-b border-[#E5DDD5] flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-[#183B36] text-[#D4AF37] flex items-center justify-center shadow-2xs">
                <Bell className="w-3.5 h-3.5" />
              </div>
              <div>
                <h3 className="font-serif font-bold text-xs sm:text-sm text-[#183B36]">
                  {lang === 'am' ? 'ማሳወቂያዎች' : 'Notifications'}
                </h3>
              </div>
              {unreadCount > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 text-[10px] font-bold border border-rose-200">
                  {unreadCount} {lang === 'am' ? 'አዲስ' : 'New'}
                </span>
              )}
            </div>

            <div className="flex items-center gap-1">
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={markAllAsRead}
                  className="px-2 py-1 text-[11px] font-semibold text-[#183B36] hover:text-[#A05C3B] hover:bg-[#EDE8DF] rounded-lg transition flex items-center gap-1 cursor-pointer"
                  title={lang === 'am' ? 'ሁሉንም አንብብ' : 'Mark all as read'}
                >
                  <CheckCheck className="w-3.5 h-3.5 text-emerald-600" />
                  <span>{lang === 'am' ? 'ሁሉንም አንብብ' : 'Mark all read'}</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="p-1 rounded-lg text-[#8B7355] hover:text-[#183B36] hover:bg-[#EDE8DF] transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Notifications List */}
          <div className="max-h-80 overflow-y-auto divide-y divide-[#EDE8DF]">
            {visibleNotifications.length === 0 ? (
              <div className="p-8 text-center flex flex-col items-center justify-center">
                <div className="w-12 h-12 rounded-full bg-[#EDE8DF]/60 text-[#8B7355] flex items-center justify-center mb-2.5">
                  <Bell className="w-5 h-5 opacity-40" />
                </div>
                <p className="font-serif font-bold text-xs text-[#183B36]">
                  {lang === 'am' ? 'ምንም ማሳወቂያ የለም' : 'No notifications yet'}
                </p>
                <p className="text-[11px] text-[#8B7355] mt-1 max-w-[220px]">
                  {lang === 'am'
                    ? 'አዳዲስ ጥያቄዎች ወይም መልዕክቶች ሲደርሱ በቀይ ቁጥር እዚህ ይታያሉ።'
                    : 'New alerts, cleaning tasks, and guest requests will appear here.'}
                </p>
              </div>
            ) : (
              visibleNotifications.map((notif) => (
                <div
                  key={notif.id}
                  onClick={() => handleNotificationClick(notif)}
                  className={`p-3.5 transition cursor-pointer border-l-4 ${getBorderColor(
                    notif.type
                  )} ${
                    notif.read
                      ? 'bg-white/40 hover:bg-white text-[#6B5E55]'
                      : 'bg-[#FAF8F5] hover:bg-[#F2ECE1] text-[#1A1512] shadow-2xs'
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    {getIcon(notif.type)}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <h4
                          className={`text-xs truncate ${
                            notif.read ? 'font-medium text-[#6B5E55]' : 'font-bold text-[#183B36]'
                          }`}
                        >
                          {notif.title}
                        </h4>
                        {!notif.read && (
                          <span className="w-2 h-2 rounded-full bg-rose-600 shrink-0" />
                        )}
                      </div>
                      <p className="text-xs mt-1 leading-snug line-clamp-2 text-[#4A3E39]">
                        {notif.message}
                      </p>
                      <div className="mt-1.5 flex items-center justify-between text-[10px] text-[#8B7355]">
                        <span>{formatRelativeTime(notif.createdAt, lang)}</span>
                        {notif.read ? (
                          <span className="text-emerald-700 font-medium">
                            {lang === 'am' ? 'ተነቧል' : 'Read'}
                          </span>
                        ) : (
                          <span className="text-rose-600 font-bold">
                            {lang === 'am' ? 'አዲስ' : 'New'}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Footer */}
          {visibleNotifications.length > 0 && (
            <div className="p-2.5 bg-white border-t border-[#E5DDD5] flex items-center justify-between text-xs">
              <span className="text-[10px] text-[#8B7355]">
                {visibleNotifications.length}{' '}
                {lang === 'am' ? 'ጠቅላላ ማሳወቂያዎች' : 'total notifications'}
              </span>
              <button
                type="button"
                onClick={clearNotifications}
                className="px-2.5 py-1 text-[11px] font-semibold text-rose-700 hover:text-white hover:bg-rose-600 rounded-lg transition flex items-center gap-1 cursor-pointer"
              >
                <Trash2 className="w-3 h-3" />
                <span>{lang === 'am' ? 'ሁሉንም አጽዳ' : 'Clear all'}</span>
              </button>
            </div>
          )}
            </div>
          </div>
        </>,
        document.body
      )}
    </div>
  );
}
