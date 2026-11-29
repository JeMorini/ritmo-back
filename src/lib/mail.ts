import nodemailer from 'nodemailer'

function mailConfigured() {
  return Boolean(
    process.env.RESEND_API_KEY ||
      (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS),
  )
}

function resetEmailContent(resetUrl: string) {
  const subject = 'Redefinir senha — Ritmo'
  const text = [
    'Você pediu para redefinir a senha do Ritmo.',
    '',
    'Abra este link (vale por 1 hora):',
    resetUrl,
    '',
    'Se não foi você, ignore este e-mail.',
  ].join('\n')

  const html = `
    <div style="font-family:Inter,Arial,sans-serif;line-height:1.5;color:#18181b;max-width:480px">
      <p>Você pediu para redefinir a senha do <strong>Ritmo</strong>.</p>
      <p>
        <a href="${resetUrl}" style="display:inline-block;padding:12px 16px;background:#a3e635;color:#09090b;text-decoration:none;border-radius:8px;font-weight:600">
          Criar nova senha
        </a>
      </p>
      <p style="color:#71717a;font-size:14px">O link vale por 1 hora. Se não foi você, ignore este e-mail.</p>
      <p style="color:#a1a1aa;font-size:12px;word-break:break-all">${resetUrl}</p>
    </div>
  `

  return { subject, text, html }
}

async function sendWithResend(to: string, subject: string, text: string, html: string) {
  const apiKey = process.env.RESEND_API_KEY
  if (!apiKey) throw new Error('RESEND_API_KEY ausente')

  const from = process.env.MAIL_FROM || 'Ritmo <onboarding@resend.dev>'
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ from, to: [to], subject, text, html }),
  })

  if (!res.ok) {
    const body = await res.text()
    throw new Error(`Resend falhou (${res.status}): ${body}`)
  }
}

async function sendWithSmtp(to: string, subject: string, text: string, html: string) {
  const host = process.env.SMTP_HOST
  const user = process.env.SMTP_USER
  const pass = process.env.SMTP_PASS
  if (!host || !user || !pass) throw new Error('SMTP incompleto')

  const port = Number(process.env.SMTP_PORT || 587)
  const secure = process.env.SMTP_SECURE === 'true' || port === 465
  const from = process.env.MAIL_FROM || user

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure,
    auth: { user, pass },
  })

  await transporter.sendMail({ from, to, subject, text, html })
}

/** Envia o link de redefinição. Exige RESEND_API_KEY ou SMTP_*. */
export async function sendPasswordResetEmail(to: string, resetUrl: string) {
  const { subject, text, html } = resetEmailContent(resetUrl)

  if (!mailConfigured()) {
    console.warn(
      '[ritmo] e-mail não configurado (RESEND_API_KEY ou SMTP_*). Link no console:',
      resetUrl,
    )
    throw new Error('mail-nao-configurado')
  }

  if (process.env.RESEND_API_KEY) {
    await sendWithResend(to, subject, text, html)
    return
  }

  await sendWithSmtp(to, subject, text, html)
}
