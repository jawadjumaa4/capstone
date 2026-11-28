from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import SessionLocal
from app.models import StudentPerformance

router = APIRouter()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


@router.get("/detect/{user_id}")
def detect_student(
    user_id: int,
    db: Session = Depends(get_db)
):
    performances = (
        db.query(StudentPerformance)
        .filter(StudentPerformance.user_id == user_id)
        .all()
    )

    # No data
    if not performances:
        return {
            "user_id": user_id,
            "status": "no_data",
            "message": "No student performance data available."
        }

    # Calculate average score
    average_score = (
        sum(performance.score for performance in performances)
        / len(performances)
    )

    # Detect student performance level
    if average_score >= 80:
        performance_level = "Advanced"
        recommendation = "Student is performing very well."
    elif average_score >= 60:
        performance_level = "Intermediate"
        recommendation = "Student has a moderate performance level."
    else:
        performance_level = "Beginner"
        recommendation = "Student needs additional learning support."

    return {
        "user_id": user_id,
        "average_score": round(average_score, 2),
        "performance_level": performance_level,
        "recommendation": recommendation,
        "status": "success"
    }