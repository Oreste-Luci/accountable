/** One record standing in the way of a change. */
export interface Blocker {
  type: string;
  id: number;
  name: string;
}

/** A request the backend refused, or one that never got an answer. */
export class ApiError extends Error {
  status: number;
  /** Messages for single form fields, by field name. */
  fields: Record<string, string>;
  blocking: Blocker[];

  constructor(
    status: number,
    message: string,
    fields: Record<string, string> = {},
    blocking: Blocker[] = [],
  ) {
    super(message);
    this.status = status;
    this.fields = fields;
    this.blocking = blocking;
  }
}

async function readError(response: Response): Promise<ApiError> {
  const body = await response.json().catch(() => null);
  if (response.status === 422 && Array.isArray(body?.detail)) {
    const fields: Record<string, string> = {};
    for (const { loc, msg } of body.detail) fields[String(loc.at(-1))] = msg;
    return new ApiError(422, 'Some of the details need changing.', fields);
  }
  const message = typeof body?.detail === 'string' ? body.detail : 'Something went wrong.';
  return new ApiError(response.status, message, {}, body?.blocking ?? []);
}

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const response = await fetch(`/api${path}`, {
    method,
    headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!response.ok) throw await readError(response);
  return response.status === 204 ? (undefined as T) : response.json();
}

export const api = {
  get: <T>(path: string) => request<T>('GET', path),
  post: <T>(path: string, body: unknown) => request<T>('POST', path, body),
  put: <T>(path: string, body: unknown) => request<T>('PUT', path, body),
  patch: <T>(path: string, body: unknown) => request<T>('PATCH', path, body),
  delete: (path: string) => request<void>('DELETE', path),
};

/** Builds "?q=acme&page=2", leaving out anything empty. */
export function queryString(values: Record<string, string | number | null | undefined>): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(values)) {
    if (value !== undefined && value !== null && value !== '') params.set(key, String(value));
  }
  const text = params.toString();
  return text ? `?${text}` : '';
}

/** What to tell the user when a save fails. */
export function saveErrorMessage(error: Error): string {
  if (error instanceof ApiError && error.status < 500) return error.message;
  return "Couldn't save the change. Try again.";
}
