const API_BASE_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";
let authToken = localStorage.getItem("authToken");

export function setAuthToken(token) {
  authToken = token;

  if (token) {
    localStorage.setItem("authToken", token);
  } else {
    localStorage.removeItem("authToken");
  }
}

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
      ...options.headers,
    },
    ...options,
  });

  const contentType = response.headers.get("content-type") || "";
  const data = contentType.includes("application/json")
    ? await response.json()
    : null;

  if (!response.ok) {
    throw new Error(data?.detail || "A aparut o eroare la comunicarea cu serverul.");
  }

  return data;
}

export function login(payload) {
  return request("/auth/login", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function registerStudent(payload) {
  return request("/auth/register-student", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function loginWithGoogle() {
  window.location.href = `${API_BASE_URL}/auth/google/login`;
}

export function getCurrentUser() {
  return request("/auth/me");
}

export function getEvents(params = {}) {
  const query = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      query.set(key, value);
    }
  });

  const suffix = query.toString() ? `?${query.toString()}` : "";
  return request(`/events/${suffix}`);
}

export function getManageEvents(params = {}) {
  const query = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      query.set(key, value);
    }
  });

  const suffix = query.toString() ? `?${query.toString()}` : "";
  return request(`/events/manage/list${suffix}`);
}

export function approveEvent(eventId) {
  return request(`/events/${eventId}/approve`, {
    method: "PATCH",
  });
}

export function rejectEvent(eventId) {
  return request(`/events/${eventId}/reject`, {
    method: "PATCH",
  });
}

export function updateEvent(eventId, payload) {
  return request(`/events/${eventId}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export function deleteEvent(eventId) {
  return request(`/events/${eventId}`, {
    method: "DELETE",
  });
}

export function getUsers() {
  return request("/users/");
}

export function deleteUser(userId) {
  return request(`/users/${userId}`, {
    method: "DELETE",
  });
}

export function getRegistrationsForEvent(eventId) {
  return request(`/registrations/event/${eventId}`);
}

export function getMyRegistrations() {
  return request("/registrations/me");
}

export function createEvent(payload) {
  return request("/events/", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function createRegistration(payload) {
  return request("/registrations/", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function deleteRegistration(registrationId) {
  return request(`/registrations/${registrationId}`, {
    method: "DELETE",
  });
}

export function approveRegistration(registrationId) {
  return request(`/registrations/${registrationId}/approve`, {
    method: "PATCH",
  });
}

export function createFeedback(payload) {
  return request("/feedback/", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function getEventStatistics(eventId) {
  return request(`/events/${eventId}/statistics`);
}

export async function downloadEventCalendar(eventId) {
  const response = await fetch(`${API_BASE_URL}/events/${eventId}/calendar`, {
    headers: {
      ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
    },
  });

  if (!response.ok) {
    throw new Error("Calendar download failed.");
  }

  const blob = await response.blob();
  const disposition = response.headers.get("content-disposition") || "";
  const match = disposition.match(/filename="([^"]+)"/);

  return {
    blob,
    filename: match?.[1] || "eveniment.ics",
  };
}

export function addEventToGoogleCalendar(eventId) {
  return request(`/events/${eventId}/google-calendar`, {
    method: "POST",
  });
}
