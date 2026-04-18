from celery_app import celery_app
from utils.email_sender import send_email_smtp


@celery_app.task(name='tasks.email_tasks.send_reminder_email')
def send_reminder_email(to_email: str, subject: str, html_body: str, text_body: str = '') -> dict:
    send_email_smtp(to_email=to_email, subject=subject, html_body=html_body, text_body=text_body)
    return {'status': 'sent', 'to': to_email}
