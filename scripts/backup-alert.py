#!/usr/bin/env python3
"""Письмо о сбое резервного копирования. Настройки SMTP берутся из .env сайта."""
import os
import smtplib
import socket
import sys
from email.message import EmailMessage

env = {}
with open(os.path.join(os.environ.get("DEPLOY_PATH", "/opt/seven-hills-site"), ".env")) as f:
    for line in f:
        key, sep, value = line.rstrip("\n").partition("=")
        if sep and not key.startswith("#"):
            env[key] = value

to = env.get("BACKUP_ALERT_EMAIL_TO")
if not to or not env.get("SMTP_HOST"):
    sys.exit("BACKUP_ALERT_EMAIL_TO или SMTP_HOST не задан")

message = EmailMessage()
message["Subject"] = sys.argv[1] if len(sys.argv) > 1 else "Не снята резервная копия сайта"
message["From"] = env.get("REQUEST_NOTIFY_EMAIL_FROM") or env.get("SMTP_USER", "")
message["To"] = to
message.set_content(
    f"Сервер: {socket.gethostname()}\n\n"
    "Последняя попытка снять копию сайтов 7Hills закончилась ошибкой. Предыдущие копии на месте.\n"
    "Подробности на сервере: sudo journalctl -u seven-hills-backup -n 50\n"
)

port = int(env.get("SMTP_PORT") or 587)
server = (smtplib.SMTP_SSL if port == 465 else smtplib.SMTP)(env["SMTP_HOST"], port, timeout=20)
with server:
    if env.get("SMTP_USER"):
        if port != 465:
            server.starttls()
        server.login(env["SMTP_USER"], env.get("SMTP_PASSWORD", ""))
    server.send_message(message)
