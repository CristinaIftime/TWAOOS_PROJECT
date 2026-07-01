import Icon from "./Icon";
import { getEventImage } from "../lib/eventImages";

function formatDate(value) {
  const date = new Date(value);
  return {
    day: date.toLocaleDateString("ro-RO", { day: "2-digit" }),
    month: date.toLocaleDateString("ro-RO", { month: "short" }).replace(".", ""),
    time: date.toLocaleTimeString("ro-RO", { hour: "2-digit", minute: "2-digit" }),
  };
}

function EventCard({ event, onOpen }) {
  const start = formatDate(event.start_time);
  const end = formatDate(event.end_time);

  return (
    <article className="event-card">
      <div
        className="event-image"
        style={{
          backgroundImage: `url("${event.cover_image_url || event.image_url || getEventImage(event.category)}")`,
        }}
      >
        <span>{event.category || "Eveniment"}</span>
        {event.status && event.status !== "approved" && (
          <span className={`status-chip ${event.status}`}>
            {event.status === "pending" ? "In asteptare" : "Respins"}
          </span>
        )}
      </div>

      <div className="event-body">
        <div className="event-date">
          <strong>{start.day}</strong>
          <span>{start.month}</span>
        </div>

        <div className="event-info">
          <h3>{event.title}</h3>
          <p>
            <Icon name="map" />
            {event.location}
          </p>
          <p>
            <Icon name="clock" />
            {start.time} - {end.time}
          </p>
          <p>
            <Icon name="user" />
            {event.organizer}
          </p>
        </div>
      </div>

      <button className="details-button" onClick={() => onOpen(event)} type="button">
        Vezi detalii
      </button>
    </article>
  );
}

export default EventCard;
