import aiosmtplib
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText

from app.config import settings


async def send_forgot_password_email(
    requester_name: str,
    requester_username: str,
    requester_email: str,
    admin_email: str | None = None,
) -> None:
    """ส่ง email แจ้ง admin ว่ามี user ขอ reset password"""

    if not settings.smtp_enabled:
        raise RuntimeError("SMTP ยังไม่ได้ตั้งค่า — กรุณาเพิ่ม SMTP_HOST, SMTP_USERNAME, ADMIN_EMAIL ใน .env")

    target_email = admin_email or settings.ADMIN_EMAIL

    subject = f"[VocalSync] คำขอรีเซ็ตรหัสผ่าน — {requester_name}"

    html_body = f"""
<!DOCTYPE html>
<html lang="th">
<head>
  <meta charset="UTF-8">
  <style>
    body {{ font-family: 'Helvetica Neue', Arial, sans-serif; background: #FAF8F5; margin: 0; padding: 24px; color: #2a1f14; }}
    .card {{ background: #fff; border-radius: 16px; padding: 32px; max-width: 520px; margin: 0 auto;
             border: 1px solid #e8e0d4; box-shadow: 0 4px 16px rgba(80,60,40,.08); }}
    .logo {{ display: inline-flex; align-items: center; gap: 10px; margin-bottom: 24px; }}
    .logo-icon {{ background: linear-gradient(140deg,#d97757,#b85a38); border-radius: 10px;
                  width: 36px; height: 36px; display: grid; place-items: center; color: #fff; }}
    .logo-text {{ font-size: 18px; font-weight: 700; letter-spacing: -.01em; }}
    h2 {{ font-size: 20px; font-weight: 700; margin: 0 0 8px; }}
    .sub {{ color: #6b5c4e; font-size: 14px; margin-bottom: 24px; }}
    .info-box {{ background: #FDF5F0; border: 1px solid #f0ddd0; border-radius: 10px;
                 padding: 16px 20px; margin-bottom: 24px; }}
    .info-row {{ display: flex; gap: 8px; margin-bottom: 8px; font-size: 14px; }}
    .info-row:last-child {{ margin-bottom: 0; }}
    .info-label {{ color: #8a7260; width: 120px; flex-shrink: 0; }}
    .info-value {{ font-weight: 600; color: #2a1f14; }}
    .action-box {{ background: #FFF8F5; border: 1px dashed #d97757; border-radius: 10px;
                   padding: 16px 20px; margin-bottom: 24px; font-size: 13.5px; }}
    .action-box ol {{ margin: 8px 0 0; padding-left: 20px; line-height: 1.9; }}
    .footer {{ font-size: 12px; color: #a09080; text-align: center; margin-top: 24px; }}
  </style>
</head>
<body>
  <div class="card">
    <div class="logo">
      <div class="logo-icon">
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8">
          <path d="M5 9v6"/><path d="M9 6v12"/><path d="M13 4v16"/>
          <path d="M17 8v8"/><path d="M21 11v2"/>
        </svg>
      </div>
      <span class="logo-text">VocalSync</span>
    </div>

    <h2>มีคำขอรีเซ็ตรหัสผ่าน</h2>
    <p class="sub">สมาชิกด้านล่างได้กดปุ่ม "ลืมรหัสผ่าน?" — กรุณาตั้งรหัสผ่านใหม่ให้และแจ้งกลับ</p>

    <div class="info-box">
      <div class="info-row">
        <span class="info-label">ชื่อ</span>
        <span class="info-value">{requester_name}</span>
      </div>
      <div class="info-row">
        <span class="info-label">Username</span>
        <span class="info-value">{requester_username}</span>
      </div>
      <div class="info-row">
        <span class="info-label">Email</span>
        <span class="info-value">{requester_email}</span>
      </div>
    </div>

    <div class="action-box">
      <strong>ขั้นตอนสำหรับ Admin:</strong>
      <ol>
        <li>เข้าสู่ระบบ VocalSync ด้วยบัญชี Admin</li>
        <li>ไปที่เมนู <strong>Team → ค้นหาชื่อ "{requester_name}"</strong></li>
        <li>กด <strong>Edit</strong> แล้วตั้งรหัสผ่านใหม่ในช่อง "Change password"</li>
        <li>แจ้งรหัสผ่านใหม่ให้สมาชิกโดยตรง</li>
      </ol>
    </div>

    <div class="footer">
      อีเมลนี้ส่งอัตโนมัติจากระบบ VocalSync · Internal Tool<br>
      หากไม่ได้ร้องขอ กรุณาเพิกเฉย
    </div>
  </div>
</body>
</html>
"""

    msg = MIMEMultipart("alternative")
    msg["Subject"] = subject
    msg["From"] = settings.SMTP_FROM or f"VocalSync <{settings.SMTP_USERNAME}>"
    msg["To"] = target_email
    msg.attach(MIMEText(html_body, "html", "utf-8"))

    await aiosmtplib.send(
        msg,
        hostname=settings.SMTP_HOST,
        port=settings.SMTP_PORT,
        username=settings.SMTP_USERNAME,
        password=settings.SMTP_PASSWORD,
        start_tls=True,
    )
