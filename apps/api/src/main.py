from contextlib import asynccontextmanager

from fastapi import FastAPI

from core.database import async_engine
from middlewares import register_middlewares
from routes import academic, admin, auth, password_reset, reference, student_setup
from routes import attendance, audit, lecturer, registration_overview, registrations


@asynccontextmanager
async def lifespan(_: FastAPI):
    yield
    await async_engine.dispose()


app = FastAPI(
    title="AttendFlow API",
    version="0.1.0",
    lifespan=lifespan,
)

register_middlewares(app)

app.include_router(auth.router)
app.include_router(password_reset.router)
app.include_router(student_setup.router)
app.include_router(admin.router)
app.include_router(reference.router)
app.include_router(academic.router)
app.include_router(registrations.admin_router)
app.include_router(registration_overview.router)
app.include_router(registrations.student_router)
app.include_router(audit.router)
app.include_router(lecturer.router)
app.include_router(attendance.lecturer_router)
app.include_router(attendance.student_router)


@app.get("/")
async def root():
    return {"message": "FastAPI backend is running"}
