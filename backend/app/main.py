from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.database import engine
from app.models import Base

from app.routers import users
from app.routers import courses
from app.routers import detect
from app.routers import performance
from app.routers import recommendations
from app.routers import personalized
from app.routers.progress import router as progress_router


app = FastAPI(
    title="AI-Driven Personalized Education Platform",
    description="AI-powered personalized learning platform",
    version="1.0.0"
)


# =========================
# CORS
# =========================

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://localhost:5174",
        "http://127.0.0.1:5173",
        "http://127.0.0.1:5174",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# =========================
# Database
# =========================

Base.metadata.create_all(bind=engine)


# =========================
# Routers
# =========================

app.include_router(users.router)
app.include_router(courses.router)
app.include_router(detect.router)
app.include_router(performance.router)
app.include_router(recommendations.router)
app.include_router(personalized.router)
app.include_router(progress_router)


# =========================
# Home
# =========================

@app.get("/")
def home():
    return {
        "message": "AI-Driven Personalized Education Platform Backend",
        "status": "running"
    }