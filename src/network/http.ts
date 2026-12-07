const base = (process.env.NEXT_PUBLIC_API_URL ?? 'http://127.0.0.1:4000/api/v1').replace(/\/$/, '');

export async function request<T>(path:string, options:RequestInit = {}):Promise<T>{
  const response = await fetch(base + path, {
    ...options,
    cache:'no-store',
    headers:{Accept:'application/json', ...options.headers}
  });
  if(!response.ok) {
    const body = await response.json().catch(()=>null);
    throw new Error(body?.error ?? 'Error HTTP '+response.status);
  }
  return await response.json() as T;
}
