import Icon from "./Icon";

const sharedNavItems = [
  { id: "home", label: "Acasa", icon: "home" },
  { id: "events", label: "Evenimente", icon: "calendar" },
  { id: "calendar", label: "Calendar", icon: "calendar" },
  { id: "categories", label: "Categorii", icon: "tag" },
  { id: "about", label: "Despre platforma", icon: "info" },
  { id: "contact", label: "Contact", icon: "mail" },
];

function Sidebar({ activeSection, onAddEvent, onNavigate, role }) {
  const navItems =
    role === "admin"
      ? [
          { id: "home", label: "Dashboard", icon: "home" },
          { id: "pending", label: "Validari", icon: "calendar" },
          { id: "organizers", label: "Organizatori", icon: "users" },
          { id: "reports", label: "Rapoarte", icon: "info" },
        ]
      : role === "organizer"
        ? [
            { id: "home", label: "Dashboard", icon: "home" },
            { id: "events", label: "Evenimentele mele", icon: "calendar" },
            { id: "participants", label: "Participanti", icon: "users" },
            { id: "statistics", label: "Statistici", icon: "info" },
            { id: "contact", label: "Contact", icon: "mail" },
          ]
        : sharedNavItems;

  return (
    <aside className="sidebar">
      <div className="brand-lockup sidebar-brand">
        <img className="logo-image compact" src="/usv-logo.png" alt="USV" />
        <div>
          <strong>Universitatea</strong>
          <span>Stefan cel Mare</span>
        </div>
      </div>

      <nav className="sidebar-nav" aria-label="Navigatie principala">
        {navItems.map((item) => (
          <button
            className={activeSection === item.id ? "active" : ""}
            key={item.id}
            onClick={() => onNavigate(item.id)}
            type="button"
          >
            <Icon name={item.icon} />
            {item.label}
          </button>
        ))}
      </nav>

      {role === "organizer" && (
        <button className="add-event-button" onClick={onAddEvent} type="button">
          <Icon name="plus" />
          Adauga eveniment
        </button>
      )}

      <div className="newsletter-box">
        <strong>Nu rata niciun eveniment!</strong>
        <p>Aboneaza-te si primesti cele mai noi evenimente pe email.</p>
        <button type="button">
          <Icon name="mail" />
          Aboneaza-te
        </button>
      </div>
    </aside>
  );
}

export default Sidebar;
