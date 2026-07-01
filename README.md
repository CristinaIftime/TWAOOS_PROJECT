# USV Events Management System

## 1. Project Overview

USV Events Management System is a web application designed to support the organization, promotion, registration, and administration of university events. The platform provides a structured environment where students can discover events, organizers can manage participation, and administrators can supervise the overall system.

The main purpose of the platform is to simplify event management within the university by centralizing event information, registrations, participant communication, feedback collection, and reporting.

Target users:

- **Students**: browse events, register for available places, join waitlists, add events to calendars, and submit feedback.
- **Organizers**: create and manage events, monitor registrations, handle participants, and review feedback.
- **Administrators**: manage users, supervise platform activity, and access operational statistics.

## 2. Main Features

- **Google OAuth authentication**: users can authenticate through their Google account, improving usability and reducing manual account setup.
- **Event management**: organizers can create, update, view, and manage university events with relevant details such as title, description, date, location, and capacity.
- **Event registration**: students can register for events while available places remain open.
- **Waitlist management**: when an event reaches capacity, additional students can be placed on a waitlist and later promoted if places become available.
- **Event feedback and ratings**: participants can submit feedback after attending events, helping organizers evaluate event quality.
- **Google Calendar integration**: users can add registered events to their Google Calendar.
- **ICS export**: events can be exported as `.ics` calendar files for use with external calendar applications.
- **Email notifications**: the system can send registration confirmations, updates, and other important event-related messages.
- **Admin panel**: administrators can manage platform data, users, and event-related operations.
- **Statistics dashboard**: administrators and organizers can review relevant metrics, such as registrations, participation, ratings, and event activity.

## 3. Technology Stack

### Frontend

- React
- Vite
- TypeScript
- React Router
- Axios

### Backend

- FastAPI
- SQLAlchemy
- PostgreSQL
- JWT Authentication
- Google OAuth
- Google Calendar API
- SMTP Email Service

## 4. Project Structure

```text
.
+-- frontend/
+-- backend/
    +-- app/
        +-- api/
        +-- core/
        +-- models/
        +-- services/
```

- **frontend/**: contains the client-side application built with React and Vite.
- **backend/**: contains the server-side FastAPI application, configuration files, tests, scripts, and backend dependencies.
- **backend/app/**: main backend application package, including API setup, application entry point, models, schemas, services, and configuration.
- **backend/app/models/**: SQLAlchemy database models that define the main entities, such as users, events, registrations, and feedback.
- **backend/app/api/**: API route modules that expose backend functionality through HTTP endpoints.
- **backend/app/services/**: service layer intended for reusable business logic and integrations.
- **backend/app/core/**: core configuration and security utilities, such as environment settings and authentication helpers.

## 5. Installation

### Backend

From the project root, navigate to the backend directory:

```bash
cd backend
```

Create and activate a virtual environment:

```bash
python -m venv venv
```

On Windows:

```bash
venv\Scripts\activate
```

On Linux or macOS:

```bash
source venv/bin/activate
```

Install backend dependencies:

```bash
pip install -r requirements.txt
```

Configure the environment variables by creating or updating the `.env` file in the `backend/` directory. Use `.env.example` as a reference and provide local values for the database, authentication, Google OAuth, and email configuration.

Run the FastAPI application:

```bash
uvicorn app.main:app --reload
```

### Frontend

From the project root, navigate to the frontend directory:

```bash
cd frontend
```

Install frontend dependencies:

```bash
npm install
```

Run the development server:

```bash
npm run dev
```

## 6. Environment Variables

The backend requires environment variables for database access, security, OAuth authentication, calendar integration, and email delivery. Secrets must be stored locally in `.env` and must not be committed to version control.

Required variables include:

```env
DATABASE_URL=
SECRET_KEY=
JWT_SECRET_KEY=
ACCESS_TOKEN_EXPIRE_MINUTES=
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
GOOGLE_REDIRECT_URI=
FRONTEND_URL=
SMTP_HOST=
SMTP_PORT=
SMTP_USERNAME=
SMTP_PASSWORD=
```

Example values should be adapted to the local development environment. Sensitive values such as secret keys, OAuth credentials, database passwords, and SMTP passwords must remain private.

## 7. Running the Application

Before starting the application, ensure that PostgreSQL is installed, running, and that the database referenced by `DATABASE_URL` exists.

Start PostgreSQL using the local installation method for the operating system. For example, on systems where PostgreSQL is installed as a service, start the PostgreSQL service before launching the backend.

Start the backend:

```bash
cd backend
uvicorn app.main:app --reload
```

Default backend URL:

```text
http://127.0.0.1:8000
```

Interactive API documentation:

```text
http://127.0.0.1:8000/docs
```

Start the frontend:

```bash
cd frontend
npm run dev
```

Default frontend URL:

```text
http://localhost:5173
```

## 8. Application Workflow

1. User logs in using Google OAuth.
2. Student browses the list of available events.
3. Student registers for an event or joins the waitlist if the event is full.
4. A confirmation email is sent after successful registration.
5. The event can be added to Google Calendar or exported as an ICS file.
6. Student submits feedback and ratings after participation.
7. Organizer manages event details, participants, registrations, waitlists, and feedback.
8. Administrator manages users, monitors platform activity, and reviews statistics.

## 9. Future Improvements

- Add role-based permission refinement for complex organizational scenarios.
- Implement advanced search and filtering for events.
- Add QR code check-in for event attendance tracking.
- Provide richer analytics for organizers and administrators.
- Add notification preferences for users.
- Improve accessibility and responsive design across devices.
- Introduce automated deployment and continuous integration workflows.

## 10. License

This project was developed for academic purposes as part of a university Software Engineering course.
