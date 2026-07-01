import { useEffect, useMemo, useState } from "react";
import CalendarWidget from "../components/CalendarWidget";
import EventCard from "../components/EventCard";
import Icon from "../components/Icon";
import Sidebar from "../components/Sidebar";
import {
  addEventToGoogleCalendar,
  approveRegistration,
  approveEvent,
  createEvent,
  createFeedback,
  createRegistration,
  deleteEvent,
  deleteRegistration,
  deleteUser,
  downloadEventCalendar,
  getEventStatistics,
  getEvents,
  getManageEvents,
  getMyRegistrations,
  getRegistrationsForEvent,
  getUsers,
  rejectEvent,
  updateEvent,
} from "../lib/api";
import { getEventImage, heroImage } from "../lib/eventImages";

const categories = [
  "Toate",
  "Conferinte",
  "Workshop-uri",
  "Targuri de cariere",
  "Concursuri",
  "Festivitati",
];

const emptyEventForm = {
  title: "",
  description: "",
  startDate: "",
  startTime: "",
  endDate: "",
  endTime: "",
  location: "",
  category: "Conferinte",
  organizer: "Universitatea Stefan cel Mare din Suceava",
  coverImageUrl: "",
  maxParticipants: "",
};

function toDateTime(date, time) {
  return `${date}T${time || "00:00"}:00`;
}

function dateValue(value) {
  return value ? value.slice(0, 10) : "";
}

function timeValue(value) {
  return value ? value.slice(11, 16) : "";
}

function eventToForm(event) {
  return {
    title: event.title || "",
    description: event.description || "",
    startDate: dateValue(event.start_time),
    startTime: timeValue(event.start_time),
    endDate: dateValue(event.end_time),
    endTime: timeValue(event.end_time),
    location: event.location || "",
    category: event.category || "Conferinte",
    organizer: event.organizer || "",
    coverImageUrl: event.cover_image_url || "",
    maxParticipants: event.max_participants ?? "",
  };
}

function readableDate(value) {
  return new Date(value).toLocaleDateString("ro-RO", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

function readableTime(value) {
  return new Date(value).toLocaleTimeString("ro-RO", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function normalize(text = "") {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function friendlyError(error) {
  const message = error?.message || "";

  if (message.includes("already registered")) {
    return "Esti deja inscris la acest eveniment.";
  }

  if (message.includes("already submitted feedback")) {
    return "Ai oferit deja feedback pentru acest eveniment.";
  }

  if (message.includes("Only registered participants")) {
    return "Feedback-ul este disponibil doar dupa inscrierea la eveniment.";
  }

  if (message.includes("not available for registration")) {
    return "Inscrierea nu este disponibila pentru acest eveniment.";
  }

  return "Actiunea nu a putut fi finalizata. Te rugam sa incerci din nou.";
}

function HomePage({ onLogout, user }) {
  const [events, setEvents] = useState([]);
  const [activeCategory, setActiveCategory] = useState("Toate");
  const [activeSection, setActiveSection] = useState("home");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState({ type: "idle", message: "" });
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [statistics, setStatistics] = useState(null);
  const [feedback, setFeedback] = useState({
    rating: 5,
    comment: "",
  });
  const [isEventFormOpen, setIsEventFormOpen] = useState(false);
  const [eventForm, setEventForm] = useState(emptyEventForm);
  const [eventStats, setEventStats] = useState({});
  const [participantRows, setParticipantRows] = useState([]);
  const [users, setUsers] = useState([]);
  const [myRegistrations, setMyRegistrations] = useState([]);
  const [feedbackSubmittedEvents, setFeedbackSubmittedEvents] = useState([]);
  const [googleCalendarLink, setGoogleCalendarLink] = useState(null);
  const [editEventForm, setEditEventForm] = useState(null);

  const loadEvents = () => {
    setStatus({ type: "loading", message: "Se incarca evenimentele..." });
    const loader =
      user.role === "student"
        ? getEvents({ limit: 100, sort_by: "start_time", order: "asc" })
        : getManageEvents();

    loader
      .then((data) => {
        setEvents(data);
        setStatus({ type: "idle", message: "" });
      })
      .catch((error) => {
        setStatus({ type: "error", message: error.message });
      });
  };

  useEffect(() => {
    let isMounted = true;
    const loader =
      user.role === "student"
        ? getEvents({ limit: 100, sort_by: "start_time", order: "asc" })
        : getManageEvents();

    loader
      .then((data) => {
        if (isMounted) {
          setEvents(data);
        }
      })
      .catch((error) => {
        if (isMounted) {
          setStatus({ type: "error", message: error.message });
        }
      });

    return () => {
      isMounted = false;
    };
  }, [user.role]);

  useEffect(() => {
    if (!selectedEvent) return;
    if (user.role === "student") return;

    getEventStatistics(selectedEvent.id)
      .then(setStatistics)
      .catch(() => setStatistics(null));
  }, [selectedEvent, user.role]);

  const myEvents = useMemo(() => {
    if (user.role !== "organizer") return events;
    return events.filter((event) => event.organizer_id === user.id);
  }, [events, user]);

  const filteredEvents = useMemo(() => {
    const query = normalize(search);
    const category = normalize(activeCategory);

    const sourceEvents = user.role === "organizer" ? myEvents : events;

    return sourceEvents.filter((event) => {
      const matchesSearch = [event.title, event.description, event.location, event.organizer]
        .filter(Boolean)
        .some((value) => normalize(value).includes(query));
      const matchesCategory =
        activeCategory === "Toate" || normalize(event.category).includes(category.slice(0, 8));

      return matchesSearch && matchesCategory;
    });
  }, [activeCategory, events, myEvents, search, user.role]);

  const upcomingEvents = useMemo(() => {
    const now = new Date();
    return events
      .filter((event) => new Date(event.start_time) >= now)
      .slice(0, 3);
  }, [events]);

  const categoryCounts = useMemo(() => {
    return categories.slice(1).map((category) => ({
      label: category,
      count: events.filter((event) =>
        normalize(event.category).includes(normalize(category).slice(0, 8)),
      ).length,
    }));
  }, [events]);

  const dashboardEvents = filteredEvents;

  const totalRegistrations = Object.values(eventStats).reduce(
    (sum, stat) => sum + (stat?.registered_count || 0),
    0,
  );
  const totalFeedback = Object.values(eventStats).reduce(
    (sum, stat) => sum + (stat?.feedback_count || 0),
    0,
  );
  const averageRating = useMemo(() => {
    const ratings = Object.values(eventStats)
      .map((stat) => stat?.average_rating)
      .filter(Boolean);
    if (!ratings.length) return "-";
    return (ratings.reduce((sum, value) => sum + value, 0) / ratings.length).toFixed(2);
  }, [eventStats]);

  useEffect(() => {
    if (!events.length) return;
    if (user.role === "student") return;

    const targetEvents = user.role === "organizer" ? myEvents : events;

    Promise.all(
      targetEvents.map((event) =>
        getEventStatistics(event.id)
          .then((stat) => [event.id, stat])
          .catch(() => [event.id, null]),
      ),
    ).then((entries) => {
      setEventStats(Object.fromEntries(entries));
    });
  }, [events, myEvents, user.role]);

  useEffect(() => {
    if (!["participants", "statistics", "reports"].includes(activeSection)) return;
    const targetEvents = user.role === "organizer" ? myEvents : events;

    Promise.all(
      targetEvents.map((event) =>
        getRegistrationsForEvent(event.id)
          .then((registrations) =>
            registrations.map((registration) => ({
              ...registration,
              event_title: event.title,
              event_date: event.start_time,
            })),
          )
          .catch(() => []),
      ),
    ).then((groups) => setParticipantRows(groups.flat()));
  }, [activeSection, events, myEvents, user.role]);

  useEffect(() => {
    if (user.role !== "admin" || activeSection !== "organizers") return;
    getUsers()
      .then(setUsers)
      .catch((error) => setStatus({ type: "error", message: error.message }));
  }, [activeSection, user.role]);

  useEffect(() => {
    if (user.role !== "student") return;
    getMyRegistrations()
      .then(setMyRegistrations)
      .catch(() => setMyRegistrations([]));
  }, [user.role]);

  const selectedRegistration = selectedEvent
    ? myRegistrations.find((item) => item.event_id === selectedEvent.id)
    : null;
  const hasSubmittedFeedback = selectedEvent
    ? feedbackSubmittedEvents.includes(selectedEvent.id)
    : false;
  const canLeaveFeedback = Boolean(
    selectedRegistration?.status === "registered" && !hasSubmittedFeedback,
  );

  const handleRegistrationAction = (event) => {
    event.preventDefault();

    if (selectedRegistration) {
      handleWithdrawRegistration();
      return;
    }

    handleRegister();
  };

  const handleRegister = () => {
    if (!selectedEvent) return;

    createRegistration({
      event_id: selectedEvent.id,
      participant_name: user.full_name,
      participant_email: user.email,
    })
      .then((data) => {
        setMyRegistrations((current) => [...current, data]);
        setStatus({
          type: "success",
          message:
            data.status === "waitlist"
              ? "Locurile sunt ocupate. Ai fost adaugat pe lista de asteptare."
              : "Te-ai inscris cu succes la acest eveniment.",
        });
      })
      .catch((error) => setStatus({ type: "error", message: friendlyError(error) }));
  };

  const handleWithdrawRegistration = () => {
    if (!selectedRegistration) return;

    deleteRegistration(selectedRegistration.id)
      .then(() => {
        setMyRegistrations((current) =>
          current.filter((item) => item.id !== selectedRegistration.id),
        );
        setStatus({ type: "success", message: "Inscrierea ta a fost anulata." });
      })
      .catch((error) => setStatus({ type: "error", message: friendlyError(error) }));
  };

  const handleFeedback = (event) => {
    event.preventDefault();
    if (!selectedEvent) return;

    createFeedback({
      event_id: selectedEvent.id,
      participant_email: user.email,
      rating: Number(feedback.rating),
      comment: feedback.comment,
    })
      .then(() => {
        setStatus({
          type: "success",
          message: "Feedback-ul tau a fost trimis cu succes. Multumim pentru contributie.",
        });
        setFeedbackSubmittedEvents((current) =>
          current.includes(selectedEvent.id) ? current : [...current, selectedEvent.id],
        );
        setFeedback((current) => ({ ...current, comment: "" }));
      })
      .catch((error) => {
        if (error.message.includes("already submitted feedback")) {
          setFeedbackSubmittedEvents((current) =>
            current.includes(selectedEvent.id) ? current : [...current, selectedEvent.id],
          );
        }
        setStatus({ type: "error", message: friendlyError(error) });
      });
  };

  const handleDownloadCalendar = () => {
    if (!selectedEvent) return;

    downloadEventCalendar(selectedEvent.id)
      .then(({ blob, filename }) => {
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");

        link.href = url;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        link.remove();
        URL.revokeObjectURL(url);

        setStatus({
          type: "success",
          message: "Fisierul calendar a fost generat cu succes.",
        });
      })
      .catch(() =>
        setStatus({
          type: "error",
          message: "Calendarul nu a putut fi generat. Incearca din nou.",
        }),
      );
  };

  const handleAddToGoogleCalendar = () => {
    if (!selectedEvent) return;

    addEventToGoogleCalendar(selectedEvent.id)
      .then((data) => {
        setGoogleCalendarLink({
          eventId: selectedEvent.id,
          url: data.google_event_link || null,
        });
        setStatus({
          type: "success",
          message: "Evenimentul a fost adaugat in Google Calendar.",
        });
      })
      .catch((error) =>
        setStatus({
          type: "error",
          message:
            error.message ||
            "Pentru adaugarea directa in Google Calendar este necesara autentificarea cu contul Google USV.",
        }),
      );
  };

  const handleUpdateEvent = (event) => {
    event.preventDefault();
    if (!selectedEvent || !editEventForm) return;

    updateEvent(selectedEvent.id, {
      title: editEventForm.title,
      description: editEventForm.description,
      start_time: toDateTime(editEventForm.startDate, editEventForm.startTime),
      end_time: toDateTime(editEventForm.endDate || editEventForm.startDate, editEventForm.endTime),
      location: editEventForm.location,
      category: editEventForm.category,
      organizer: editEventForm.organizer,
      cover_image_url: editEventForm.coverImageUrl || null,
      max_participants: editEventForm.maxParticipants
        ? Number(editEventForm.maxParticipants)
        : null,
    })
      .then((updatedEvent) => {
        setEvents((current) =>
          current.map((item) => (item.id === updatedEvent.id ? updatedEvent : item)),
        );
        setSelectedEvent(updatedEvent);
        setEditEventForm(null);
        setStatus({ type: "success", message: "Modificarile au fost salvate cu succes." });
      })
      .catch(() =>
        setStatus({
          type: "error",
          message: "Nu am putut salva modificarile. Te rugam sa incerci din nou.",
        }),
      );
  };

  const handleDeleteEvent = (eventId) => {
    deleteEvent(eventId)
      .then(() => {
        setEvents((current) => current.filter((event) => event.id !== eventId));
        setSelectedEvent(null);
        setStatus({ type: "success", message: "Evenimentul a fost anulat." });
      })
      .catch((error) => setStatus({ type: "error", message: error.message }));
  };

  const handleDeleteOrganizer = (organizerId) => {
    deleteUser(organizerId)
      .then(() => {
        setUsers((current) => current.filter((item) => item.id !== organizerId));
        setEvents((current) =>
          current.map((event) =>
            event.organizer_id === organizerId ? { ...event, organizer_id: null } : event,
          ),
        );
        setStatus({ type: "success", message: "Organizatorul a fost sters." });
      })
      .catch((error) => setStatus({ type: "error", message: error.message }));
  };

  const handleCreateEvent = (event) => {
    event.preventDefault();

    createEvent({
      title: eventForm.title,
      description: eventForm.description,
      start_time: toDateTime(eventForm.startDate, eventForm.startTime),
      end_time: toDateTime(eventForm.endDate || eventForm.startDate, eventForm.endTime),
      location: eventForm.location,
      category: eventForm.category,
      organizer: eventForm.organizer,
      organizer_id: user.role === "organizer" ? user.id : null,
      cover_image_url: eventForm.coverImageUrl || null,
      max_participants: eventForm.maxParticipants
        ? Number(eventForm.maxParticipants)
        : null,
    })
      .then((createdEvent) => {
        setEvents((current) => [createdEvent, ...current]);
        setStatus({ type: "success", message: "Evenimentul a fost creat cu succes." });
        setIsEventFormOpen(false);
        setEventForm(emptyEventForm);
      })
      .catch(() =>
        setStatus({
          type: "error",
          message: "Nu am putut crea evenimentul. Te rugam sa incerci din nou.",
        }),
      );
  };

  const handleApproveParticipant = (registrationId) => {
    approveRegistration(registrationId)
      .then((updatedRegistration) => {
        setParticipantRows((current) =>
          current.map((row) =>
            row.id === updatedRegistration.id
              ? { ...row, status: updatedRegistration.status }
              : row,
          ),
        );
        setStatus({ type: "success", message: "Participantul a fost aprobat cu succes." });
      })
      .catch(() =>
        setStatus({
          type: "error",
          message: "Nu am putut aproba participantul. Te rugam sa incerci din nou.",
        }),
      );
  };

  const handleApproveEvent = (eventId) => {
    approveEvent(eventId)
      .then(() => {
        setStatus({ type: "success", message: "Evenimentul a fost aprobat si publicat." });
        loadEvents();
      })
      .catch((error) => setStatus({ type: "error", message: error.message }));
  };

  const handleRejectEvent = (eventId) => {
    rejectEvent(eventId)
      .then(() => {
        setStatus({ type: "success", message: "Evenimentul a fost respins." });
        loadEvents();
      })
      .catch((error) => setStatus({ type: "error", message: error.message }));
  };

  return (
    <div className="dashboard">
      <Sidebar
        activeSection={activeSection}
        onAddEvent={() => setIsEventFormOpen(true)}
        onNavigate={setActiveSection}
        role={user.role}
      />

      <main className="main-content">
        <header className="topbar">
          <label className="search-box">
            <Icon name="search" />
            <input
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Cauta evenimente..."
              value={search}
            />
          </label>
          <div className="user-box">
            <button aria-label="Notificari" className="icon-button" type="button">
              <Icon name="bell" />
            </button>
            <div className="avatar">{user.full_name.charAt(0)}</div>
            <div>
              <strong>Salut, {user.full_name.split(" ")[0]}!</strong>
              <p>
                {user.role === "admin"
                  ? "Administrator"
                  : user.role === "organizer"
                    ? "Organizator"
                    : "Student"}
              </p>
            </div>
            <button className="ghost-button" onClick={onLogout} type="button">
              Iesi
            </button>
          </div>
        </header>

        {status.message && (
          <div className={`status-banner ${status.type}`}>{status.message}</div>
        )}

        {activeSection === "home" && (
          <>
            <section
              className="hero-card"
              style={{ "--hero-image": `url("${heroImage}")` }}
            >
              <div>
                <h1>
                  {user.role === "organizer"
                    ? "Gestioneaza evenimentele tale USV"
                    : user.role === "admin"
                      ? "Panou administrativ pentru evenimente"
                      : "Descopera evenimentele din universitatea ta!"}
                </h1>
                <p>
                  {user.role === "organizer"
                    ? "Evenimentele noi sunt trimise spre aprobare inainte de publicare."
                    : user.role === "admin"
                      ? "Monitorizeaza activitatea platformei, organizatorii si rapoartele principale."
                      : "Conferinte, workshop-uri, concursuri, targuri de cariere si multe altele, toate intr-un singur loc."}
                </p>
                <label className="hero-search">
                  <input
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Cauta dupa titlu, descriere, organizator..."
                    value={search}
                  />
                  <Icon name="search" />
                </label>
              </div>
            </section>

            <section className="summary-grid">
              <div>
                <span>Evenimente</span>
                <strong>{dashboardEvents.length}</strong>
              </div>
              <div>
                <span>Participanti</span>
                <strong>{totalRegistrations}</strong>
              </div>
              <div>
                <span>Feedback-uri</span>
                <strong>{totalFeedback}</strong>
              </div>
              <div>
                <span>Rating mediu</span>
                <strong>{averageRating}</strong>
              </div>
            </section>
          </>
        )}

        {["home", "events", "calendar", "categories"].includes(activeSection) && (
          <>
            <section className="category-tabs" aria-label="Filtru categorii">
              {categories.map((category) => (
                <button
                  className={activeCategory === category ? "active" : ""}
                  key={category}
                  onClick={() => setActiveCategory(category)}
                  type="button"
                >
                  {category}
                </button>
              ))}
            </section>

            <section className="section-header">
              <div>
                <h2>
                  {user.role === "organizer" && activeSection === "events"
                    ? "Evenimentele mele"
                    : activeSection === "calendar"
                      ? "Calendar evenimente"
                      : activeSection === "categories"
                        ? "Evenimente pe categorii"
                        : "Evenimente recomandate"}
                </h2>
                <p>{dashboardEvents.length} evenimente gasite</p>
              </div>
              <button onClick={() => setActiveCategory("Toate")} type="button">
                Vezi toate
              </button>
            </section>

            {activeSection === "calendar" && (
              <section className="calendar-list">
                {dashboardEvents.map((event) => (
                  <button key={event.id} onClick={() => setSelectedEvent(event)} type="button">
                    <span>{readableDate(event.start_time)}</span>
                    <strong>{event.title}</strong>
                    <small>{readableTime(event.start_time)} - {event.location}</small>
                  </button>
                ))}
              </section>
            )}

            {activeSection !== "calendar" && (
              <section className="events-grid">
                {dashboardEvents.length === 0 ? (
                  <div className="empty-state">
                    <Icon name="calendar" size={34} />
                    <h3>Nu exista evenimente pentru filtrul curent.</h3>
                    <p>Schimba categoria sau cautarea pentru a vedea alte rezultate.</p>
                  </div>
                ) : (
                  dashboardEvents.map((event) => (
                    <EventCard event={event} key={event.id} onOpen={setSelectedEvent} />
                  ))
                )}
              </section>
            )}
          </>
        )}

        {activeSection === "participants" && (
          <section className="data-section">
            <div className="section-header">
              <div>
                <h2>Participanti</h2>
                <p>{participantRows.length} inscrieri pentru evenimentele tale</p>
              </div>
            </div>
            <div className="data-table">
              {participantRows.map((row) => (
                <div key={row.id}>
                  <strong>{row.participant_name}</strong>
                  <span>{row.participant_email}</span>
                  <span>{row.event_title}</span>
                  <b>{row.status}</b>
                  {row.status === "waitlist" ? (
                    <button
                      className="secondary-button"
                      onClick={() => handleApproveParticipant(row.id)}
                      type="button"
                    >
                      Aproba participant
                    </button>
                  ) : (
                    <span className="muted">-</span>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        {["statistics", "reports"].includes(activeSection) && (
          <section className="data-section">
            <div className="section-header">
              <div>
                <h2>{activeSection === "reports" ? "Rapoarte" : "Statistici"}</h2>
                <p>Activitate calculata din inscrieri si feedback</p>
              </div>
            </div>
            <div className="stats-table">
              {(user.role === "organizer" ? myEvents : events).map((event) => {
                const stat = eventStats[event.id];
                return (
                  <button key={event.id} onClick={() => setSelectedEvent(event)} type="button">
                    <strong>{event.title}</strong>
                    <span>{stat?.registered_count ?? 0} inscrisi</span>
                    <span>{stat?.waitlist_count ?? 0} asteptare</span>
                    <span>{stat?.feedback_count ?? 0} feedback</span>
                    <b>{stat?.average_rating ?? "-"} rating</b>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {activeSection === "organizers" && (
          <section className="data-section">
            <div className="section-header">
              <div>
                <h2>Organizatori</h2>
                <p>Conturi cu drept de creare si gestionare evenimente</p>
              </div>
            </div>
            <div className="organizer-grid">
              {users
                .filter((item) => item.role === "organizer")
                .map((organizer) => (
                  <article key={organizer.id}>
                    <div className="avatar">{organizer.full_name.charAt(0)}</div>
                    <strong>{organizer.full_name}</strong>
                    <span>{organizer.email}</span>
                    <p>
                      {
                        events.filter((event) => event.organizer_id === organizer.id)
                          .length
                      }{" "}
                      evenimente
                    </p>
                    <button
                      className="secondary-button"
                      onClick={() => handleDeleteOrganizer(organizer.id)}
                      type="button"
                    >
                      Sterge organizator
                    </button>
                  </article>
                ))}
            </div>
          </section>
        )}

        {activeSection === "pending" && (
          <section className="data-section">
            <div className="section-header">
              <div>
                <h2>Validari evenimente</h2>
                <p>
                  {
                    events.filter((event) => event.status === "pending")
                      .length
                  }{" "}
                  evenimente asteapta aprobarea
                </p>
              </div>
            </div>
            <div className="approval-list">
              {events.filter((event) => event.status === "pending").length === 0 ? (
                <div className="empty-state">
                  <Icon name="info" size={34} />
                  <h3>Nu exista evenimente in asteptare.</h3>
                  <p>Evenimentele noi create de organizatori vor aparea aici.</p>
                </div>
              ) : (
                events
                  .filter((event) => event.status === "pending")
                  .map((event) => (
                    <article key={event.id}>
                      <div>
                        <span className="pill muted-pill">In asteptare</span>
                        <h3>{event.title}</h3>
                        <p>{event.description}</p>
                        <small>
                          {event.organizer} • {readableDate(event.start_time)} •{" "}
                          {event.location}
                        </small>
                      </div>
                      <div className="approval-actions">
                        <button
                          className="secondary-button"
                          onClick={() => handleRejectEvent(event.id)}
                          type="button"
                        >
                          Respinge
                        </button>
                        <button
                          className="secondary-button"
                          onClick={() => handleDeleteEvent(event.id)}
                          type="button"
                        >
                          Anuleaza
                        </button>
                        <button
                          className="primary-button"
                          onClick={() => handleApproveEvent(event.id)}
                          type="button"
                        >
                          Aproba
                        </button>
                      </div>
                    </article>
                  ))
              )}
            </div>
          </section>
        )}

        {["about", "contact"].includes(activeSection) && (
          <section className="info-section">
            <h2>{activeSection === "about" ? "Despre platforma" : "Contact"}</h2>
            <p>
              {activeSection === "about"
                ? "Platforma centralizeaza evenimentele USV si separa clar experienta studentilor, organizatorilor si administratorilor."
                : "Pentru conturi de organizator sau suport, contacteaza administratorul platformei USV."}
            </p>
          </section>
        )}
      </main>

      <aside className="right-panel">
        <CalendarWidget events={events} />

        <div className="panel-card">
          <div className="panel-title">
            <h3>Categorii</h3>
            <button onClick={() => setActiveCategory("Toate")} type="button">
              Vezi toate
            </button>
          </div>
          <ul className="category-list">
            {categoryCounts.map((category) => (
              <li key={category.label}>
                <span>{category.label}</span>
                <strong>{category.count}</strong>
              </li>
            ))}
          </ul>
        </div>

        <div className="panel-card">
          <h3>Urmatoarele evenimente</h3>
          {upcomingEvents.length === 0 ? (
            <p className="muted">Nu sunt evenimente programate.</p>
          ) : (
            upcomingEvents.map((event) => (
              <button
                className="mini-event"
                key={event.id}
                onClick={() => setSelectedEvent(event)}
                type="button"
              >
                <span>{readableDate(event.start_time).slice(0, 6)}</span>
                <div>
                  <strong>{event.title}</strong>
                  <p>{readableTime(event.start_time)} - {event.location}</p>
                </div>
              </button>
            ))
          )}
        </div>
      </aside>

      {selectedEvent && (
        <div className="modal-backdrop" role="presentation">
          <section className="event-modal" role="dialog" aria-modal="true">
            <button
              aria-label="Inchide"
              className="modal-close"
              onClick={() => setSelectedEvent(null)}
              type="button"
            >
              <Icon name="close" />
            </button>
            <img
              alt=""
              className="modal-image"
              src={
                selectedEvent.cover_image_url ||
                selectedEvent.image_url ||
                getEventImage(selectedEvent.category)
              }
            />
            <div className="modal-content">
              <span className="pill">{selectedEvent.category || "Eveniment"}</span>
              <h2>{selectedEvent.title}</h2>
              <p>{selectedEvent.description || "Eveniment organizat in cadrul USV."}</p>

              <div className="event-meta-grid">
                <span>
                  <Icon name="calendar" />
                  {readableDate(selectedEvent.start_time)}
                </span>
                <span>
                  <Icon name="clock" />
                  {readableTime(selectedEvent.start_time)} -{" "}
                  {readableTime(selectedEvent.end_time)}
                </span>
                <span>
                  <Icon name="map" />
                  {selectedEvent.location}
                </span>
                <span>
                  <Icon name="user" />
                  {selectedEvent.organizer}
                </span>
                {user.role !== "student" && (
                  <span>
                    <Icon name="users" />
                    Numar maxim de participanti:{" "}
                    {selectedEvent.max_participants ?? "nelimitat"}
                  </span>
                )}
              </div>

              {user.role !== "student" && (
                <div className="stats-row">
                  <div>
                    <strong>{statistics?.registered_count ?? "-"}</strong>
                    <span>inscrisi</span>
                  </div>
                  <div>
                    <strong>{statistics?.waitlist_count ?? "-"}</strong>
                    <span>asteptare</span>
                  </div>
                  <div>
                    <strong>{statistics?.average_rating ?? "-"}</strong>
                    <span>rating</span>
                  </div>
                </div>
              )}

              {user.role === "student" ? (
                <div className="modal-forms">
                  <button
                    className="secondary-button"
                    onClick={handleDownloadCalendar}
                    type="button"
                  >
                    Export .ics
                  </button>

                  <button
                    className="secondary-button"
                    onClick={handleAddToGoogleCalendar}
                    type="button"
                  >
                    Adauga in Google Calendar
                  </button>

                  {googleCalendarLink?.eventId === selectedEvent.id &&
                    googleCalendarLink.url && (
                    <a
                      className="secondary-button"
                      href={googleCalendarLink.url}
                      rel="noreferrer"
                      target="_blank"
                    >
                      Deschide in Google Calendar
                    </a>
                  )}

                  <form onSubmit={handleRegistrationAction}>
                    <h3>Inscriere</h3>
                    {selectedRegistration && (
                      <p>
                        {selectedRegistration.status === "waitlist"
                          ? "Esti pe lista de asteptare pentru acest eveniment."
                          : "Te-ai inscris cu succes la acest eveniment."}
                      </p>
                    )}
                    <button className="primary-button" type="submit">
                      {selectedRegistration
                        ? "Retrage inscrierea"
                        : "Inscrie-te la eveniment"}
                    </button>
                  </form>

                  {canLeaveFeedback && (
                    <form onSubmit={handleFeedback}>
                      <h3>Feedback</h3>
                      <select
                        onChange={(event) =>
                          setFeedback((current) => ({
                            ...current,
                            rating: event.target.value,
                          }))
                        }
                        value={feedback.rating}
                      >
                        {[5, 4, 3, 2, 1].map((rating) => (
                          <option key={rating} value={rating}>
                            {rating} stele
                          </option>
                        ))}
                      </select>
                      <textarea
                        onChange={(event) =>
                          setFeedback((current) => ({
                            ...current,
                            comment: event.target.value,
                          }))
                        }
                        placeholder="Cum a fost evenimentul?"
                        value={feedback.comment}
                      />
                      <button className="secondary-button" type="submit">
                        Trimite feedback
                      </button>
                    </form>
                  )}

                  {hasSubmittedFeedback && (
                    <div className="role-note">
                      <Icon name="info" />
                      <div>
                        <strong>Ai oferit deja feedback pentru acest eveniment.</strong>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="role-note">
                  <Icon name={user.role === "admin" ? "info" : "briefcase"} />
                  <div>
                    <strong>
                      {user.role === "admin"
                        ? "Vizualizare administrativa"
                        : "Vizualizare organizator"}
                    </strong>
                    <p>
                      {user.role === "admin"
                        ? "Administratorul valideaza evenimente si urmareste rapoarte, fara flux de inscriere."
                        : "Organizatorii gestioneaza evenimentele si participantii, fara inscriere ca student."}
                    </p>
                    {user.role === "organizer" &&
                      selectedEvent.organizer_id === user.id && (
                        <button
                          className="primary-button"
                          onClick={() => setEditEventForm(eventToForm(selectedEvent))}
                          type="button"
                        >
                          Editeaza eveniment
                        </button>
                      )}
                    {user.role === "admin" && (
                      <button
                        className="secondary-button"
                        onClick={() => handleDeleteEvent(selectedEvent.id)}
                        type="button"
                      >
                        Anuleaza eveniment
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          </section>
        </div>
      )}

      {editEventForm && selectedEvent && (
        <div className="modal-backdrop" role="presentation">
          <section className="event-modal compact-modal" role="dialog" aria-modal="true">
            <button
              aria-label="Inchide"
              className="modal-close"
              onClick={() => setEditEventForm(null)}
              type="button"
            >
              <Icon name="close" />
            </button>
            <form className="create-event-form" onSubmit={handleUpdateEvent}>
              <h2>Editeaza eveniment</h2>
              <input
                onChange={(event) =>
                  setEditEventForm((current) => ({ ...current, title: event.target.value }))
                }
                placeholder="Titlu"
                required
                value={editEventForm.title}
              />
              <textarea
                onChange={(event) =>
                  setEditEventForm((current) => ({
                    ...current,
                    description: event.target.value,
                  }))
                }
                placeholder="Descriere"
                value={editEventForm.description}
              />
              <div className="form-grid">
                <input
                  onChange={(event) =>
                    setEditEventForm((current) => ({
                      ...current,
                      startDate: event.target.value,
                    }))
                  }
                  required
                  type="date"
                  value={editEventForm.startDate}
                />
                <input
                  onChange={(event) =>
                    setEditEventForm((current) => ({
                      ...current,
                      startTime: event.target.value,
                    }))
                  }
                  required
                  type="time"
                  value={editEventForm.startTime}
                />
                <input
                  onChange={(event) =>
                    setEditEventForm((current) => ({
                      ...current,
                      endDate: event.target.value,
                    }))
                  }
                  type="date"
                  value={editEventForm.endDate}
                />
                <input
                  onChange={(event) =>
                    setEditEventForm((current) => ({
                      ...current,
                      endTime: event.target.value,
                    }))
                  }
                  required
                  type="time"
                  value={editEventForm.endTime}
                />
              </div>
              <input
                onChange={(event) =>
                  setEditEventForm((current) => ({ ...current, location: event.target.value }))
                }
                placeholder="Locatie"
                required
                value={editEventForm.location}
              />
              <div className="form-grid">
                <select
                  onChange={(event) =>
                    setEditEventForm((current) => ({
                      ...current,
                      category: event.target.value,
                    }))
                  }
                  value={editEventForm.category}
                >
                  {categories.slice(1).map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
                <input
                  min="1"
                  onChange={(event) =>
                    setEditEventForm((current) => ({
                      ...current,
                      maxParticipants: event.target.value,
                    }))
                  }
                  placeholder="Nr. locuri"
                  type="number"
                  value={editEventForm.maxParticipants}
                />
              </div>
              <input
                onChange={(event) =>
                  setEditEventForm((current) => ({
                    ...current,
                    organizer: event.target.value,
                  }))
                }
                placeholder="Organizator"
                required
                value={editEventForm.organizer}
              />
              <input
                onChange={(event) =>
                  setEditEventForm((current) => ({
                    ...current,
                    coverImageUrl: event.target.value,
                  }))
                }
                placeholder="URL poza de coperta (optional)"
                type="url"
                value={editEventForm.coverImageUrl}
              />
              <button className="primary-button" type="submit">
                Salveaza modificarile
              </button>
            </form>
          </section>
        </div>
      )}

      {isEventFormOpen && (
        <div className="modal-backdrop" role="presentation">
          <section className="event-modal compact-modal" role="dialog" aria-modal="true">
            <button
              aria-label="Inchide"
              className="modal-close"
              onClick={() => setIsEventFormOpen(false)}
              type="button"
            >
              <Icon name="close" />
            </button>
            <form className="create-event-form" onSubmit={handleCreateEvent}>
              <h2>Adauga eveniment</h2>
              <input
                onChange={(event) =>
                  setEventForm((current) => ({ ...current, title: event.target.value }))
                }
                placeholder="Titlu"
                required
                value={eventForm.title}
              />
              <textarea
                onChange={(event) =>
                  setEventForm((current) => ({
                    ...current,
                    description: event.target.value,
                  }))
                }
                placeholder="Descriere"
                value={eventForm.description}
              />
              <div className="form-grid">
                <input
                  onChange={(event) =>
                    setEventForm((current) => ({
                      ...current,
                      startDate: event.target.value,
                    }))
                  }
                  required
                  type="date"
                  value={eventForm.startDate}
                />
                <input
                  onChange={(event) =>
                    setEventForm((current) => ({
                      ...current,
                      startTime: event.target.value,
                    }))
                  }
                  required
                  type="time"
                  value={eventForm.startTime}
                />
                <input
                  onChange={(event) =>
                    setEventForm((current) => ({
                      ...current,
                      endDate: event.target.value,
                    }))
                  }
                  type="date"
                  value={eventForm.endDate}
                />
                <input
                  onChange={(event) =>
                    setEventForm((current) => ({
                      ...current,
                      endTime: event.target.value,
                    }))
                  }
                  required
                  type="time"
                  value={eventForm.endTime}
                />
              </div>
              <input
                onChange={(event) =>
                  setEventForm((current) => ({ ...current, location: event.target.value }))
                }
                placeholder="Locatie"
                required
                value={eventForm.location}
              />
              <div className="form-grid">
                <select
                  onChange={(event) =>
                    setEventForm((current) => ({
                      ...current,
                      category: event.target.value,
                    }))
                  }
                  value={eventForm.category}
                >
                  {categories.slice(1).map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
                <input
                  min="1"
                  onChange={(event) =>
                    setEventForm((current) => ({
                      ...current,
                      maxParticipants: event.target.value,
                    }))
                  }
                  placeholder="Nr. locuri"
                  type="number"
                  value={eventForm.maxParticipants}
                />
              </div>
              <input
                onChange={(event) =>
                  setEventForm((current) => ({
                    ...current,
                    organizer: event.target.value,
                  }))
                }
                placeholder="Organizator"
                required
                value={eventForm.organizer}
              />
              <input
                onChange={(event) =>
                  setEventForm((current) => ({
                    ...current,
                    coverImageUrl: event.target.value,
                  }))
                }
                placeholder="URL poza de coperta (optional)"
                type="url"
                value={eventForm.coverImageUrl}
              />
              <button className="primary-button" type="submit">
                Salveaza eveniment
              </button>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}

export default HomePage;
