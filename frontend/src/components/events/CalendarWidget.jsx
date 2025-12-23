import React, { useEffect, useState } from "react";
import { getUpcomingEvents } from "../../api/eventsApi";

export default function CalendarWidget({
  limit = 5,
  showHeader = true,
  showViewAll = true,
  onViewAll,
  onEventClick,
}) {
  const [events, setEvents] = useState([]);
  const [filteredEvents, setFilteredEvents] = useState([]);
  const [filter, setFilter] = useState("all"); // all | exam | event | workshop | other
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Helper: classify event type
  const getEventType = (ev) => {
    const t = (ev.type || ev.category || "").toLowerCase();

    if (t.includes("exam") || t.includes("test")) return "exam";
    if (t.includes("hackathon") || t.includes("fest") || t.includes("event"))
      return "event";
    if (t.includes("workshop") || t.includes("seminar")) return "workshop";
    return "other";
  };

  // Helper: human readable date label
  const getDayLabel = (dateStr) => {
    const d = new Date(dateStr);
    if (Number.isNaN(d.getTime())) return "";

    const today = new Date();
    // reset hours
    const normalize = (dt) =>
      new Date(dt.getFullYear(), dt.getMonth(), dt.getDate());

    const nd = normalize(d);
    const nt = normalize(today);

    const msDiff = nd - nt;
    const dayDiff = Math.round(msDiff / (1000 * 60 * 60 * 24));

    if (dayDiff === 0) return "Today";
    if (dayDiff === 1) return "Tomorrow";
    if (dayDiff === -1) return "Yesterday";
    if (dayDiff > 1 && dayDiff <= 7) return `In ${dayDiff} days`;
    if (dayDiff < -1 && dayDiff >= -7)
      return `${Math.abs(dayDiff)} days ago`;

    return d.toLocaleDateString();
  };

  // Helper: time string
  const getTimeLabel = (dateStr) => {
    const d = new Date(dateStr);
    if (Number.isNaN(d.getTime())) return "";
    return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  };

  // Helper: type badge style
  const getTypeStyle = (type) => {
    switch (type) {
      case "exam":
        return "bg-red-50 text-red-700 border-red-100";
      case "event":
        return "bg-purple-50 text-purple-700 border-purple-100";
      case "workshop":
        return "bg-emerald-50 text-emerald-700 border-emerald-100";
      default:
        return "bg-gray-50 text-gray-600 border-gray-100";
    }
  };

  // Helper: registration status badge
  const getStatusLabelAndStyle = (ev) => {
    const now = new Date();
    const eventDate = new Date(ev.date);

    if (ev.status === "cancelled") {
      return {
        label: "Cancelled",
        style: "bg-gray-100 text-gray-600 border-gray-200",
      };
    }

    if (eventDate < now) {
      return {
        label: "Completed",
        style: "bg-gray-100 text-gray-500 border-gray-200",
      };
    }

    if (ev.registrationClosed) {
      return {
        label: "Registration Closed",
        style: "bg-amber-50 text-amber-700 border-amber-100",
      };
    }

    return {
      label: "Registration Open",
      style: "bg-emerald-50 text-emerald-700 border-emerald-100",
    };
  };

  // Load events
  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        setError("");
        const res = await getUpcomingEvents();
        const data = res?.data || [];

        // Sort by date ascending (nearest first)
        const sorted = [...data].sort(
          (a, b) => new Date(a.date) - new Date(b.date)
        );

        setEvents(sorted);
      } catch (err) {
        console.error("CalendarWidget load error", err);
        setError("Unable to load events. Please try again later.");
      } finally {
        setLoading(false);
      }
    };

    load();
  }, []);

  // Apply filter
  useEffect(() => {
    let next = [...events];
    if (filter !== "all") {
      next = next.filter((ev) => getEventType(ev) === filter);
    }
    setFilteredEvents(next);
  }, [events, filter]);

  const displayedEvents = filteredEvents.slice(0, limit);
  const totalUpcoming = events.length;

  return (
    <div className="bg-white rounded-2xl p-4 shadow-md border border-gray-100 flex flex-col h-full">
      {/* Header */}
      {showHeader && (
        <div className="flex items-center justify-between mb-3">
          <div>
            <h4 className="font-semibold text-sm text-gray-900">
              Upcoming Events
            </h4>
            <p className="text-[11px] text-gray-500">
              {totalUpcoming > 0
                ? `${totalUpcoming} event${totalUpcoming > 1 ? "s" : ""} scheduled`
                : "No events scheduled yet"}
            </p>
          </div>

          {/* Filter pills */}
          <div className="flex items-center gap-1">
            {["all", "exam", "event", "workshop"].map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-2 py-1 rounded-full text-[10px] border transition ${
                  filter === f
                    ? "bg-emerald-50 border-emerald-200 text-emerald-700"
                    : "bg-white border-gray-200 text-gray-500 hover:bg-gray-50"
                }`}
              >
                {f === "all"
                  ? "All"
                  : f.charAt(0).toUpperCase() + f.slice(1)}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Content */}
      <div className="space-y-2 flex-1 overflow-y-auto custom-scrollbar">
        {/* Loading state */}
        {loading && (
          <div className="space-y-2">
            {[...Array(3)].map((_, idx) => (
              <div
                key={idx}
                className="animate-pulse p-2 rounded-lg border border-gray-100 bg-gray-50/60"
              >
                <div className="h-3 w-2/3 bg-gray-200 rounded mb-2" />
                <div className="h-2 w-1/2 bg-gray-200 rounded" />
              </div>
            ))}
          </div>
        )}

        {/* Error */}
        {!loading && error && (
          <div className="text-xs text-red-500 bg-red-50 border border-red-100 rounded-lg p-2">
            {error}
          </div>
        )}

        {/* No events */}
        {!loading && !error && displayedEvents.length === 0 && (
          <div className="text-xs text-gray-400 bg-gray-50 border border-dashed border-gray-200 rounded-lg p-3 text-center">
            No upcoming events. Check back later.
          </div>
        )}

        {/* Events list */}
        {!loading &&
          !error &&
          displayedEvents.map((ev) => {
            const type = getEventType(ev);
            const typeStyle = getTypeStyle(type);
            const dayLabel = getDayLabel(ev.date);
            const timeLabel = getTimeLabel(ev.date);
            const { label: statusLabel, style: statusStyle } =
              getStatusLabelAndStyle(ev);

            return (
              <button
                key={ev._id}
                onClick={() => onEventClick && onEventClick(ev)}
                className="w-full text-left p-2 rounded-lg hover:bg-gray-50 border border-transparent hover:border-gray-100 transition flex flex-col gap-1"
              >
                <div className="flex justify-between items-start gap-2">
                  <div>
                    <div className="text-sm font-semibold text-gray-900 line-clamp-1">
                      {ev.title}
                    </div>
                    <div className="text-[11px] text-gray-500 flex flex-wrap items-center gap-1">
                      {dayLabel && <span>{dayLabel}</span>}
                      {timeLabel && <span>• {timeLabel}</span>}
                      {ev.venue && (
                        <span className="truncate">
                          • <span className="font-medium">{ev.venue}</span>
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Type badge */}
                  <span
                    className={`text-[10px] px-2 py-0.5 rounded-full border whitespace-nowrap ${typeStyle}`}
                  >
                    {type === "exam"
                      ? "Exam"
                      : type === "event"
                      ? "Event"
                      : type === "workshop"
                      ? "Workshop"
                      : "General"}
                  </span>
                </div>

                {/* Status / extra line */}
                <div className="flex justify-between items-center gap-2 mt-1">
                  <span
                    className={`inline-flex items-center text-[10px] px-2 py-0.5 rounded-full border ${statusStyle}`}
                  >
                    {statusLabel}
                  </span>

                  {ev.organizer && (
                    <span className="text-[10px] text-gray-400 line-clamp-1">
                      by {ev.organizer}
                    </span>
                  )}
                </div>
              </button>
            );
          })}
      </div>

      {/* Footer / View all */}
      {showViewAll && totalUpcoming > 0 && (
        <button
          onClick={() => onViewAll && onViewAll()}
          className="mt-3 w-full text-[11px] text-emerald-700 font-medium flex items-center justify-center gap-1 hover:text-emerald-800 hover:bg-emerald-50/60 rounded-lg py-2 transition"
        >
          View all events
          <span className="text-xs">→</span>
        </button>
      )}
    </div>
  );
}
