from app.models import StudentPerformance, Course


def calculate_recommendation(average_score, completion_rate):
    """
    Calculate the recommended learning level
    based on average score and completion rate.
    """

    # Advanced student
    if average_score >= 80 and completion_rate >= 70:
        return "Advanced"

    # Intermediate student
    elif average_score >= 60 and completion_rate >= 50:
        return "Intermediate"

    # Beginner student
    return "Beginner"


def calculate_learning_score(average_score, completion_rate):
    """
    Calculate an overall learning score.
    """

    learning_score = (
        (average_score * 0.7)
        + (completion_rate * 0.3)
    )

    return round(learning_score, 2)