
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import SessionLocal
from app.models import StudentPerformance, Course, LessonProgress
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


@router.get("/recommendations/{user_id}")
def get_recommendations(
    user_id: int,
    db: Session = Depends(get_db)
):
    performances = (
        db.query(StudentPerformance)
        .filter(StudentPerformance.user_id == user_id)
        .all()
    )

    if not performances:
        average_score = 0
    else:
        average_score = sum(
            (performance.score or 0)
            for performance in performances
        ) / len(performances)

    # Calculate actual lesson completion
    lesson_records = (
        db.query(LessonProgress)
        .filter(LessonProgress.user_id == user_id)
        .all()
    )

    completed_count = sum(
        1 for lesson in lesson_records
        if lesson.completed == 1
    )

    total_lessons = len(lesson_records)

    completion_rate = (
        (completed_count / total_lessons) * 100
        if total_lessons > 0
        else 0
    )

    # Determine student level and learning score
    recommended_level = calculate_recommendation(
        average_score,
        completion_rate
    )

    learning_score = calculate_learning_score(
        average_score,
        completion_rate
    )

    courses = (
        db.query(Course)
        .filter(Course.level == recommended_level)
        .all()
    )

    return {
        "user_id": user_id,
        "average_score": round(average_score, 2),
        "completed_lessons": completed_count,
        "tracked_lessons": total_lessons,
        "completion_rate": round(completion_rate, 2),
        "learning_score": learning_score,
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
