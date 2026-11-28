type GoogleUserInfo = {
  sub: string
  email: string
  email_verified: boolean
  name?: string
  given_name?: string
  picture?: string
}

export async function googleUserFromAccessToken(accessToken: string) {
  const res = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
    headers: { Authorization: `Bearer ${accessToken}` },
  })
  if (!res.ok) return null
  const data = (await res.json()) as GoogleUserInfo
  if (!data.sub || !data.email || !data.email_verified) return null
  return {
    sub: data.sub,
    email: data.email.toLowerCase(),
    name: (data.name || data.given_name || data.email.split('@')[0] || 'Usuário').trim(),
  }
}
