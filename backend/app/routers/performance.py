from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import SessionLocal
from app.models import StudentPerformance

router = APIRouter()


# Database Session
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


# Get All Student Performance
@router.get("/performance")
def get_performance(db: Session = Depends(get_db)):
    return db.query(StudentPerformance).all()


# Create Student Performance
@router.post("/performance")
def create_performance(
    user_id: int,
    course_id: int,
    score: int,
    completed: int = 0,
    db: Session = Depends(get_db)
):
    new_performance = StudentPerformance(
        user_id=user_id,
        course_id=course_id,
        score=score,
        completed=completed
    )

    db.add(new_performance)
    db.commit()
    db.refresh(new_performance)

    return new_performance