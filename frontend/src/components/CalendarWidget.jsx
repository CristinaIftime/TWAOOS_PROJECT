const weekDays = ["L", "M", "M", "J", "V", "S", "D"];

function sameDay(firstDate, secondDate) {
  return (
    firstDate.getFullYear() === secondDate.getFullYear() &&
    firstDate.getMonth() === secondDate.getMonth() &&
    firstDate.getDate() === secondDate.getDate()
  );
}

function formatTime(value) {
  return new Date(value).toLocaleTimeString("ro-RO", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function CalendarWidget({ events }) {
  const today = new Date();
  const year = today.getFullYear();
  const month = today.getMonth();
  const firstDay = new Date(year, month, 1);
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const leadingEmptyDays = (firstDay.getDay() + 6) % 7;

  const monthLabel = today.toLocaleDateString("ro-RO", {
    month: "long",
    year: "numeric",
  });

  const days = Array.from({ length: daysInMonth }, (_, index) => {
    const date = new Date(year, month, index + 1);
    const dayEvents = events.filter((event) => sameDay(new Date(event.start_time), date));

    return {
      date,
      dayNumber: index + 1,
      events: dayEvents,
    };
  });

  return (
    <div className="panel-card calendar-card">
      <div className="panel-title">
        <h3>Calendar</h3>
        <span>{monthLabel.charAt(0).toUpperCase() + monthLabel.slice(1)}</span>
      </div>

      <div className="calendar-grid">
        {weekDays.map((day, index) => (
          <b key={`${day}-${index}`}>{day}</b>
        ))}

        {Array.from({ length: leadingEmptyDays }, (_, index) => (
          <span aria-hidden="true" className="calendar-empty-day" key={`empty-${index}`} />
        ))}

        {days.map((day) => (
          <div className="calendar-day-wrap" key={day.date.toISOString()}>
            <button className={day.events.length ? "marked" : ""} type="button">
              {day.dayNumber}
            </button>

            {day.events.length > 0 && (
              <div className="calendar-tooltip" role="tooltip">
                {day.events.map((event) => (
                  <div key={event.id}>
                    <strong>{event.title}</strong>
                    <span>
                      {formatTime(event.start_time)}
                      {event.location ? ` - ${event.location}` : ""}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

export default CalendarWidget;
