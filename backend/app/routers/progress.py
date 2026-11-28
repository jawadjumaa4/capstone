
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import SessionLocal
from app.models import LessonProgress

router = APIRouter()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


TOTAL_LESSONS = {
    1: 3,  # Advanced Python for AI
    2: 3,  # Deep Learning
}


@router.get("/progress/{user_id}/{course_id}")
def get_course_progress(
    user_id: int,
    course_id: int,
    db: Session = Depends(get_db),
):
    total_lessons = TOTAL_LESSONS.get(course_id, 3)

    records = (
        db.query(LessonProgress)
        .filter(
            LessonProgress.user_id == user_id,
            LessonProgress.course_id == course_id,
            LessonProgress.completed == 1,
        )
        .order_by(LessonProgress.lesson_number)
        .all()
    )

    completed_lesson_ids = [
        record.lesson_number for record in records
    ]

    completed_count = len(completed_lesson_ids)
    progress_percentage = round(
        completed_count / total_lessons * 100
    ) if total_lessons else 0

    return {
        "status": "success",
        "user_id": user_id,
        "course_id": course_id,
        "completed_lesson_ids": completed_lesson_ids,
        "completed_count": completed_count,
        "total_lessons": total_lessons,
        "progress": progress_percentage,
    }


@router.post("/progress/{user_id}/{course_id}/lesson/{lesson_id}")
def complete_lesson(
    user_id: int,
    course_id: int,
    lesson_id: int,
    db: Session = Depends(get_db),
):
    total_lessons = TOTAL_LESSONS.get(course_id, 3)

    if lesson_id < 1 or lesson_id > total_lessons:
        raise HTTPException(
            status_code=400,
            detail="Invalid lesson ID",
        )

    record = (
        db.query(LessonProgress)
        .filter(
            LessonProgress.user_id == user_id,
            LessonProgress.course_id == course_id,
            LessonProgress.lesson_number == lesson_id,
        )
        .first()
    )

    if record is None:
        record = LessonProgress(
            user_id=user_id,
            course_id=course_id,
            lesson_number=lesson_id,
            completed=1,
            completed_at=datetime.now(timezone.utc),
        )
        db.add(record)
    else:
        record.completed = 1
        if record.completed_at is None:
            record.completed_at = datetime.now(timezone.utc)

    db.commit()
    db.refresh(record)

    records = (
        db.query(LessonProgress)
        .filter(
            LessonProgress.user_id == user_id,
            LessonProgress.course_id == course_id,
            LessonProgress.completed == 1,
        )
        .all()
    )

    completed_lesson_ids = sorted(
        {item.lesson_number for item in records}
    )
    completed_count = len(completed_lesson_ids)
    progress_percentage = round(
        completed_count / total_lessons * 100
    ) if total_lessons else 0

    return {
        "status": "success",
        "message": "Lesson completed successfully",
        "user_id": user_id,
        "course_id": course_id,
        "lesson_id": lesson_id,
        "completed_lesson_ids": completed_lesson_ids,
        "completed_count": completed_count,
        "total_lessons": total_lessons,
        "progress": progress_percentage,
    }
