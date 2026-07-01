from fastapi import FastAPI

from app.db.database import engine, Base

from app.models import feedback

from app.api.event_routes import router as event_router
from app.api.registration_routes import router as registration_router
from app.api.feedback_routes import router as feedback_router
from app.api.auth_routes import router as auth_router

from app.models import user
from app.api.user_routes import router as user_router

from fastapi.middleware.cors import CORSMiddleware

from app.models import event, feedback, registration


Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="USV Events Management API",
    description="Platforma pentru managementul evenimentelor universitare USV",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(event_router)
app.include_router(registration_router)
app.include_router(feedback_router)
app.include_router(auth_router)

app.include_router(user_router)


@app.get("/")
def root():
    return {"message": "USV Events Management API is running"}
