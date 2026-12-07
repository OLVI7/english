import { AppData } from '../types';

const DRIVE_SCOPE = 'https://www.googleapis.com/auth/drive.appdata';
const BACKUP_FILENAME = 'fluentflow-backup.json';

interface TokenResponse {
  access_token?: string;
  error?: string;
}

declare global {
  interface Window {
    google?: {
      accounts: {
        oauth2: {
          initTokenClient: (config: {
            client_id: string;
            scope: string;
            callback: (resp: TokenResponse) => void;
          }) => { requestAccessToken: () => void };
        };
      };
    };
  }
}

export function requestGoogleToken(clientId: string): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!clientId.trim()) {
      reject(new Error('Вкажи Google OAuth Client ID у Налаштуваннях.'));
      return;
    }
    if (!window.google?.accounts?.oauth2) {
      reject(new Error('Google Identity Services ще не завантажився. Перезавантаж сторінку.'));
      return;
    }

    const client = window.google.accounts.oauth2.initTokenClient({
      client_id: clientId.trim(),
      scope: DRIVE_SCOPE,
      callback: (resp) => {
        if (resp.error || !resp.access_token) {
          reject(new Error(resp.error || 'Не вдалося отримати токен доступу Google.'));
        } else {
          resolve(resp.access_token);
        }
      },
    });

    client.requestAccessToken();
  });
}

async function findBackupFileId(token: string): Promise<string | null> {
  const q = encodeURIComponent(`name='${BACKUP_FILENAME}'`);
  const url = `https://www.googleapis.com/drive/v3/files?spaces=appDataFolder&q=${q}&fields=files(id,name,modifiedTime)`;
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Помилка пошуку файлу на Google Drive (${res.status}): ${err.slice(0, 150)}`);
  }
  const data = await res.json();
  return data.files?.[0]?.id ?? null;
}

export async function uploadBackupToDrive(token: string, data: AppData): Promise<void> {
  const existingId = await findBackupFileId(token);
  const metadata = existingId
    ? { name: BACKUP_FILENAME }
    : { name: BACKUP_FILENAME, parents: ['appDataFolder'] };

  const boundary = 'fluentflow_boundary_12345';
  const body =
    `--${boundary}\r\n` +
    `Content-Type: application/json; charset=UTF-8\r\n\r\n` +
    `${JSON.stringify(metadata)}\r\n` +
    `--${boundary}\r\n` +
    `Content-Type: application/json\r\n\r\n` +
    `${JSON.stringify(data)}\r\n` +
    `--${boundary}--`;

  const url = existingId
    ? `https://www.googleapis.com/upload/drive/v3/files/${existingId}?uploadType=multipart`
    : `https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart`;

  const res = await fetch(url, {
    method: existingId ? 'PATCH' : 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': `multipart/related; boundary=${boundary}`,
    },
    body,
  });

  if (!res.ok) {
    throw new Error('Не вдалося зберегти бекап на Google Drive');
  }
}

export async function downloadBackupFromDrive(token: string): Promise<AppData | null> {
  const fileId = await findBackupFileId(token);
  if (!fileId) return null;

  const res = await fetch(`https://www.googleapis.com/drive/v3/files/${fileId}?alt=media`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error('Не вдалося завантажити бекап з Google Drive');
  return (await res.json()) as AppData;
}
