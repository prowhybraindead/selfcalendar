import smtplib
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText

from config import get_settings


def send_email_smtp(to_email: str, subject: str, html_body: str, text_body: str = '') -> None:
    settings = get_settings()

    if not settings.resend_smtp_password:
        raise RuntimeError('RESEND_SMTP_PASSWORD is not configured')

    message = MIMEMultipart('alternative')
    message['Subject'] = subject
    message['From'] = f"{settings.resend_from_name} <{settings.resend_from_email}>"
    message['To'] = to_email

    if text_body:
        message.attach(MIMEText(text_body, 'plain', 'utf-8'))
    message.attach(MIMEText(html_body, 'html', 'utf-8'))

    with smtplib.SMTP(settings.resend_smtp_host, settings.resend_smtp_port, timeout=15) as server:
        server.starttls()
        server.login(settings.resend_smtp_user, settings.resend_smtp_password)
        server.sendmail(settings.resend_from_email, [to_email], message.as_string())
