from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import SessionLocal
from app.models import Course

router = APIRouter()


# Database Session
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


# Get All Courses
@router.get("/courses")
def get_courses(db: Session = Depends(get_db)):
    return db.query(Course).all()


# Create Course
@router.post("/courses")
def create_course(
    title: str,
    level: str,
    db: Session = Depends(get_db)
):
    new_course = Course(
        title=title,
        level=level
    )

    db.add(new_course)
    db.commit()
    db.refresh(new_course)

    return new_course