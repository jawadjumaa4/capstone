from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import SessionLocal
from app.models import User, StudentPerformance, Course
from app.services.recommender import (
    calculate_recommendation,
    calculate_learning_score
)

router = APIRouter()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


@router.get("/personalized/{user_id}")
def get_personalized_dashboard(
    user_id: int,
    db: Session = Depends(get_db)
):
    # Get student
    user = (
        db.query(User)
        .filter(User.id == user_id)
        .first()
    )

    if not user:
        return {
            "status": "error",
            "message": "User not found"
        }

    # Get performance data
    performances = (
        db.query(StudentPerformance)
        .filter(StudentPerformance.user_id == user_id)
        .all()
    )

    # No performance data
    if not performances:
        return {
            "status": "success",
            "user": {
                "id": user.id,
                "name": user.name,
                "email": user.email,
                "role": user.role
            },
            "performance": {
                "average_score": 0,
                "completion_rate": 0,
                "learning_score": 0
            },
            "recommended_level": "Beginner",
            "recommended_courses": []
        }

    # Average score
    average_score = (
        sum(performance.score for performance in performances)
        / len(performances)
    )

    # Completion rate
    completed_count = sum(
        1
        for performance in performances
        if performance.completed == 1
    )

    completion_rate = (
        completed_count / len(performances)
    ) * 100

    # AI learning score
    learning_score = calculate_learning_score(
        average_score,
        completion_rate
    )

    # Recommended level
    recommended_level = calculate_recommendation(
        average_score,
        completion_rate
    )

    # Recommended courses
    courses = (
        db.query(Course)
        .filter(Course.level == recommended_level)
        .all()
    )

    return {
        "status": "success",
        "user": {
            "id": user.id,
            "name": user.name,
            "email": user.email,
            "role": user.role
        },
        "performance": {
            "average_score": round(average_score, 2),
            "completion_rate": round(completion_rate, 2),
            "learning_score": learning_score
        },
        "recommended_level": recommended_level,
        "recommended_courses": [
            {
                "id": course.id,
                "title": course.title,
                "level": course.level
            }
            for course in courses
        ]
    }