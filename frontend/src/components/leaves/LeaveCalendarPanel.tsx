import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, Download, Loader2 } from 'lucide-react';
import { cn, formatDate, formatDateRange, getTodayIso } from '../../lib/utils';
import { leaveApi } from '../../services/leave.service';
import { toast } from '../../store/toastStore';
import { LeaveRequest } from '../../types';
import { Avatar } from '../ui/Avatar';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';

interface LeaveCalendarPanelProps {
  /** Increment to force calendar refresh whenever leaves are created or status-updated */
  refreshKey: number;
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export const LeaveCalendarPanel: React.FC<LeaveCalendarPanelProps> = ({ refreshKey }) => {
  const todayIso = useMemo(() => getTodayIso(), []);
  const todayParts = useMemo(() => {
    const [y, m] = todayIso.split('-').map(Number);
    return { year: y, month: m };
  }, [todayIso]);

  const [viewYear, setViewYear] = useState(todayParts.year);
  const [viewMonth, setViewMonth] = useState(todayParts.month); // 1-12
  const [selectedDate, setSelectedDate] = useState(todayIso);

  const [datesMap, setDatesMap] = useState<Record<string, number>>({});
  const [selectedDateLeaves, setSelectedDateLeaves] = useState<LeaveRequest[]>([]);
  const [loadingMonth, setLoadingMonth] = useState(false);
  const [loadingDay, setLoadingDay] = useState(false);

  const loadMonthApprovedLeaves = useCallback(async (year: number, month: number) => {
    setLoadingMonth(true);
    try {
      const data = await leaveApi.getApprovedCalendarMonth(year, month);
      setDatesMap(data.datesMap || {});
    } catch {
      setDatesMap({});
    } finally {
      setLoadingMonth(false);
    }
  }, []);

  const loadApprovedLeavesForDate = useCallback(async (isoDate: string) => {
    setLoadingDay(true);
    try {
      const data = await leaveApi.getApprovedCalendarByDate(isoDate);
      setSelectedDateLeaves(data.leaves || []);
    } catch {
      setSelectedDateLeaves([]);
    } finally {
      setLoadingDay(false);
    }
  }, []);

  useEffect(() => {
    loadMonthApprovedLeaves(viewYear, viewMonth);
  }, [viewYear, viewMonth, refreshKey, loadMonthApprovedLeaves]);

  useEffect(() => {
    loadApprovedLeavesForDate(selectedDate);
  }, [selectedDate, refreshKey, loadApprovedLeavesForDate]);

  const handlePrevMonth = () => {
    if (viewMonth === 1) {
      setViewYear((y) => y - 1);
      setViewMonth(12);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 12) {
      setViewYear((y) => y + 1);
      setViewMonth(1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  // Requirement: Clicking the Today button shows today's approved leaves
  const handleTodayClick = () => {
    const freshToday = getTodayIso();
    const [y, m] = freshToday.split('-').map(Number);
    setViewYear(y);
    setViewMonth(m);
    setSelectedDate(freshToday);
    loadApprovedLeavesForDate(freshToday);
  };

  const calendarCells = useMemo(() => {
    const firstWeekday = new Date(viewYear, viewMonth - 1, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth, 0).getDate();
    const cells: Array<{ day: number | null; iso: string | null }> = [];

    for (let i = 0; i < firstWeekday; i++) {
      cells.push({ day: null, iso: null });
    }
    for (let day = 1; day <= daysInMonth; day++) {
      const iso = `${viewYear}-${String(viewMonth).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      cells.push({ day, iso });
    }
    return cells;
  }, [viewYear, viewMonth]);

  const handleDownloadDoc = async (leave: LeaveRequest) => {
    try {
      await leaveApi.downloadDocument(
        leave.id,
        leave.documentOriginalName || `${leave.employee.fullName}_leave_doc.pdf`
      );
    } catch {
      toast.error('Download Failed', 'Unable to download supporting document.');
    }
  };

  const isViewingToday = selectedDate === todayIso;

  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white shadow-2xs overflow-hidden flex flex-col">
      {/* Header */}
      <div className="px-5 py-4 bg-[#4D007D] text-white flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <CalendarIcon className="h-4 w-4 text-violet-200" />
          <div>
            <h2 className="text-sm font-bold leading-tight">Leave Calendar</h2>
            <p className="text-[11px] text-violet-200">Approved leaves only</p>
          </div>
        </div>
        <Button
          type="button"
          size="sm"
          onClick={handleTodayClick}
          className="bg-white/15 hover:bg-white/25 text-white border border-white/20 h-8 px-3 text-xs font-semibold"
        >
          Today
        </Button>
      </div>

      {/* Month Navigator */}
      <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
        <button
          type="button"
          onClick={handlePrevMonth}
          className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
          aria-label="Previous month"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <div className="flex items-center gap-2">
          <span className="text-sm font-bold text-slate-900">
            {MONTH_NAMES[viewMonth - 1]} {viewYear}
          </span>
          {loadingMonth && <Loader2 className="h-3.5 w-3.5 animate-spin text-[#4D007D]" />}
        </div>
        <button
          type="button"
          onClick={handleNextMonth}
          className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
          aria-label="Next month"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      {/* Calendar Grid */}
      <div className="p-4">
        <div className="grid grid-cols-7 gap-1 mb-2">
          {WEEKDAYS.map((day) => (
            <div
              key={day}
              className="text-center text-[11px] font-bold uppercase tracking-wide text-slate-400 py-1"
            >
              {day}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1">
          {calendarCells.map((cell, idx) => {
            if (!cell.day || !cell.iso) {
              return <div key={`empty-${idx}`} className="h-10" />;
            }

            const approvedCount = datesMap[cell.iso] || 0;
            const isSelected = cell.iso === selectedDate;
            const isToday = cell.iso === todayIso;

            return (
              <button
                key={cell.iso}
                type="button"
                onClick={() => setSelectedDate(cell.iso!)}
                className={cn(
                  'relative h-10 rounded-xl flex flex-col items-center justify-center text-xs font-semibold transition-all cursor-pointer',
                  isSelected
                    ? 'bg-[#4D007D] text-white shadow-sm'
                    : approvedCount > 0
                      ? 'bg-violet-50 text-[#4D007D] hover:bg-violet-100 border border-violet-200/80'
                      : isToday
                        ? 'bg-slate-100 text-slate-900 ring-1 ring-[#4D007D]'
                        : 'text-slate-700 hover:bg-slate-100'
                )}
              >
                <span>{cell.day}</span>
                {approvedCount > 0 && (
                  <span
                    className={cn(
                      'text-[9px] font-bold leading-none mt-0.5 px-1 rounded-full',
                      isSelected ? 'bg-white/25 text-white' : 'bg-[#4D007D] text-white'
                    )}
                  >
                    {approvedCount}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Date Approved Leaves List */}
      <div className="border-t border-slate-100 p-4 bg-slate-50/50 flex-1">
        <div className="flex items-center justify-between gap-2 mb-3">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#4D007D]">
              {isViewingToday ? "Today's Approved Leaves" : 'Approved Leaves'}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">{formatDate(selectedDate)}</p>
          </div>
          <span className="inline-flex items-center justify-center h-6 min-w-6 px-2 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold">
            {selectedDateLeaves.length}
          </span>
        </div>

        {loadingDay ? (
          <div className="py-8 flex items-center justify-center text-slate-400 gap-2 text-xs">
            <Loader2 className="h-4 w-4 animate-spin text-[#4D007D]" />
            <span>Loading approved leaves...</span>
          </div>
        ) : selectedDateLeaves.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 bg-white p-5 text-center">
            <p className="text-xs font-semibold text-slate-700">No approved leaves</p>
            <p className="text-[11px] text-slate-500 mt-1">
              {isViewingToday
                ? 'All employees are scheduled to work today.'
                : `No approved leave requests fall on ${formatDate(selectedDate)}.`}
            </p>
          </div>
        ) : (
          <div className="space-y-2.5 max-h-72 overflow-y-auto pr-0.5">
            {selectedDateLeaves.map((leave) => (
              <div
                key={leave.id}
                className="rounded-xl border border-slate-200/80 bg-white p-3 shadow-2xs space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Avatar name={leave.employee.fullName} size="sm" />
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900 truncate">
                        {leave.employee.fullName}
                      </p>
                      <p className="text-[11px] text-slate-500 truncate">
                        {leave.employee.position} • {leave.employee.department}
                      </p>
                    </div>
                  </div>
                  <Badge value={leave.leaveType} />
                </div>

                <p className="text-xs text-slate-600 line-clamp-2">{leave.reason}</p>

                <div className="flex items-center justify-between pt-1 border-t border-slate-100 text-[11px] text-slate-500">
                  <span>{formatDateRange(leave.startDate, leave.endDate)}</span>
                  {leave.documentPath && (
                    <button
                      type="button"
                      onClick={() => handleDownloadDoc(leave)}
                      className="inline-flex items-center gap-1 font-semibold text-[#4D007D] hover:underline cursor-pointer"
                    >
                      <Download className="h-3 w-3" />
                      Doc
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
