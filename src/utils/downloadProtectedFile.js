import { BASE_URL } from '../store/api';

const parseFilename = (disposition, fallback) => {
  const match = disposition?.match(/\bfilename\*?=(?:UTF-8'')?"?([^";\n]+)"?/i);
  if (!match?.[1]) return fallback;
  try {
    return decodeURIComponent(match[1].trim());
  } catch {
    return match[1].trim();
  }
};

/**
 * Tải file từ endpoint được bảo vệ bởi auth cookie và clientIntegrityMiddleware
 * (trình duyệt không gửi header Origin khi mở trực tiếp thẻ <a href>).
 */
export async function downloadProtectedFile(path, fallbackFileName = 'report') {
  const url = `${BASE_URL}${path.startsWith('/') ? path : `/${path}`}`;
  const requestInit = { method: 'GET', credentials: 'include' };

  let response = await fetch(url, requestInit);
  if (response.status === 401) {
    const refreshRes = await fetch(`${BASE_URL}/auth/refresh`, {
      method: 'POST',
      credentials: 'include',
    });
    if (refreshRes.ok) {
      response = await fetch(url, requestInit);
    }
  }

  if (!response.ok) {
    const errorBody = await response.json().catch(() => null);
    throw new Error(errorBody?.message || `Không thể tải tệp (${response.status})`);
  }

  const blob = await response.blob();
  const fileName = parseFilename(response.headers.get('content-disposition'), fallbackFileName);
  const blobUrl = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.style.display = 'none';
  link.href = blobUrl;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  setTimeout(() => URL.revokeObjectURL(blobUrl), 2000);
}
