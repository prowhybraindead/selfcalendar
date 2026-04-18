from celery import Celery

from config import get_settings

settings = get_settings()

celery_app = Celery(
    'selfcalendar',
    broker=settings.redis_url,
    backend=settings.redis_url,
)

celery_app.conf.task_routes = {
    'tasks.email_tasks.send_reminder_email': {'queue': 'emails'},
}

celery_app.autodiscover_tasks(['tasks'])
