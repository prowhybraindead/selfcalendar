type BootstrapResponse = {
  personal_access_token: string;
};

const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL ?? 'http://localhost:8000';

export async function bootstrapPersonalToken(accessToken: string): Promise<string> {
  const response = await fetch(`${backendUrl}/auth/bootstrap`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
  });

  if (!response.ok) {
    throw new Error(`Failed to bootstrap personal token: ${response.status}`);
  }

  const data = (await response.json()) as BootstrapResponse;
  return data.personal_access_token;
}
