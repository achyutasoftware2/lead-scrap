
from fastapi import FastAPI
from app.api.institutes import router as institutes_router
from fastapi.middleware.cors import CORSMiddleware
from app.api.dashboard import router as dashboard_router
from app.api.auth import router as auth_router
from app.core.config import settings
from app.api.scraper import router as scraper_router
from app.api.users import router as users_router

app = FastAPI(
    title=settings.APP_NAME,
    description="School, College and Coaching ERP Lead Generation Platform",
    version="1.0.0"
)


app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
     
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


app.include_router(auth_router)
app.include_router(institutes_router)
app.include_router(dashboard_router)
app.include_router(scraper_router)
app.include_router(users_router)

@app.get("/")
def home():
    return {
        "message": "ERP Lead Generator Backend Running Successfully"
    }


@app.get("/health")
def health_check():
    return {
        "status": "healthy"
    }
