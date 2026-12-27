export async function readJsonResponse<T = Record<string, unknown>>(
  response: Response,
  fallbackError = 'Le serveur n’a pas renvoyé de réponse exploitable. Réessayez.'
): Promise<{ data: T | null; error: string | null }> {
  let raw = '';
  try {
    raw = await response.text();
  } catch {
    return { data: null, error: fallbackError };
  }

  if (!raw.trim()) {
    return {
      data: null,
      error: response.ok
        ? 'Réponse vide reçue du serveur. Veuillez réessayer.'
        : fallbackError,
    };
  }

  try {
    const parsed = JSON.parse(raw) as T;
    if (!response.ok) {
      const msg =
        parsed && typeof parsed === 'object' && 'error' in parsed && typeof (parsed as { error?: unknown }).error === 'string'
          ? (parsed as { error: string }).error
          : fallbackError;
      return { data: parsed, error: msg };
    }
    return { data: parsed, error: null };
  } catch {
    return { data: null, error: fallbackError };
  }
}
