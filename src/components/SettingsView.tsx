import React, { useState } from 'react';
import { CloudUpload, CloudDownload, Download, Upload, Key, CheckCircle2, RotateCw } from 'lucide-react';
import { AppData, AppSettings } from '../types';
import { downloadBackupFromDrive, requestGoogleToken, uploadBackupToDrive } from '../services/googleDrive';

interface Props {
  data: AppData;
  onUpdateSettings: (settings: AppSettings) => void;
  onRestoreData: (data: AppData) => void;
}

export const SettingsView: React.FC<Props> = ({ data, onUpdateSettings, onRestoreData }) => {
  const [settings, setSettings] = useState<AppSettings>(data.settings);
  const [savedMsg, setSavedMsg] = useState('');
  const [syncStatus, setSyncStatus] = useState('');
  const [syncing, setSyncing] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateSettings(settings);
    setSavedMsg('Налаштування збережено!');
    setTimeout(() => setSavedMsg(''), 2500);
  };

  const handleDriveUpload = async () => {
    setSyncing(true);
    setSyncStatus('');
    try {
      const token = await requestGoogleToken(settings.googleClientId);
      await uploadBackupToDrive(token, { ...data, settings });
      setSyncStatus('✅ Бекап успішно збережено на Google Drive!');
    } catch (err) {
      setSyncStatus(`❌ ${err instanceof Error ? err.message : 'Помилка синхронізації'}`);
    } finally {
      setSyncing(false);
    }
  };

  const handleDriveDownload = async () => {
    setSyncing(true);
    setSyncStatus('');
    try {
      const token = await requestGoogleToken(settings.googleClientId);
      const remote = await downloadBackupFromDrive(token);
      if (!remote) {
        setSyncStatus('ℹ️ На Google Drive ще немає збереженого бекапу.');
      } else {
        onRestoreData(remote);
        setSettings(remote.settings);
        setSyncStatus('✅ Дані відновлено з Google Drive!');
      }
    } catch (err) {
      setSyncStatus(`❌ ${err instanceof Error ? err.message : 'Помилка завантаження'}`);
    } finally {
      setSyncing(false);
    }
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `fluentflow-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as AppData;
        if (parsed.cards && parsed.phrases) {
          onRestoreData(parsed);
          setSyncStatus('✅ JSON-бекап імпортовано!');
        }
      } catch {
        setSyncStatus('❌ Невірний формат JSON-файлу.');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-white">Налаштування та Синхронізація</h2>
        <p className="text-sm text-slate-400">API-ключі зберігаються локально у твоєму браузері</p>
      </div>

      <form onSubmit={handleSave} className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
        <div className="space-y-1.5">
          <label className="flex items-center gap-2 text-sm font-medium text-slate-200">
            <Key className="w-4 h-4 text-indigo-400" />
            <span>Gemini API Key</span>
          </label>
          <input
            type="password"
            value={settings.geminiApiKey}
            onChange={(e) => setSettings({ ...settings, geminiApiKey: e.target.value })}
            placeholder="AIzaSy..."
            className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-slate-100 focus:outline-none focus:border-indigo-500"
          />
          <p className="text-xs text-slate-500">Потрібен для генерації карток, фраз, AI-діалогів та аналізу вимови.</p>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-slate-200">Акцент озвучки</label>
            <select
              value={settings.targetAccent}
              onChange={(e) => setSettings({ ...settings, targetAccent: e.target.value as 'en-US' | 'en-GB' })}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-slate-100 focus:outline-none focus:border-indigo-500"
            >
              <option value="en-US">🇺🇸 American (en-US)</option>
              <option value="en-GB">🇬🇧 British (en-GB)</option>
            </select>
          </div>
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-slate-200">Денна ціль (карток)</label>
            <input
              type="number"
              min={5}
              max={100}
              value={settings.dailyGoal}
              onChange={(e) => setSettings({ ...settings, dailyGoal: Number(e.target.value) || 15 })}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-slate-100 focus:outline-none focus:border-indigo-500"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-sm font-medium text-slate-200">Google OAuth Client ID (для Google Drive)</label>
          <input
            type="text"
            value={settings.googleClientId}
            onChange={(e) => setSettings({ ...settings, googleClientId: e.target.value })}
            placeholder="123456789-abc....apps.googleusercontent.com"
            className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-slate-100 focus:outline-none focus:border-indigo-500"
          />
          <p className="text-xs text-slate-500">
            У Google Cloud Console додай свій домен у Authorized JavaScript origins і вкажи Client ID тут.
          </p>
        </div>

        <div className="flex items-center gap-3 pt-2">
          <button
            type="submit"
            className="bg-indigo-600 hover:bg-indigo-500 text-white px-5 py-2.5 rounded-xl text-sm font-medium cursor-pointer"
          >
            Зберегти налаштування
          </button>
          {savedMsg && (
            <span className="flex items-center gap-1 text-sm text-emerald-400">
              <CheckCircle2 className="w-4 h-4" />
              {savedMsg}
            </span>
          )}
        </div>
      </form>

      {/* Google Drive & JSON Backup */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
        <h3 className="text-lg font-semibold text-white">Резервне копіювання даних</h3>
        <div className="flex flex-wrap gap-3">
          <button
            onClick={handleDriveUpload}
            disabled={syncing}
            className="flex items-center gap-2 bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-600/40 px-4 py-2.5 rounded-xl text-sm font-medium cursor-pointer disabled:opacity-50"
          >
            {syncing ? <RotateCw className="w-4 h-4 animate-spin" /> : <CloudUpload className="w-4 h-4" />}
            <span>Зберегти на Google Drive</span>
          </button>
          <button
            onClick={handleDriveDownload}
            disabled={syncing}
            className="flex items-center gap-2 bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 border border-indigo-600/40 px-4 py-2.5 rounded-xl text-sm font-medium cursor-pointer disabled:opacity-50"
          >
            <CloudDownload className="w-4 h-4" />
            <span>Завантажити з Google Drive</span>
          </button>
          <button
            onClick={handleExportJson}
            className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 text-slate-200 px-4 py-2.5 rounded-xl text-sm font-medium cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Експорт JSON</span>
          </button>
          <label className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 text-slate-200 px-4 py-2.5 rounded-xl text-sm font-medium cursor-pointer">
            <Upload className="w-4 h-4" />
            <span>Імпорт JSON</span>
            <input type="file" accept="application/json" onChange={handleImportJson} className="hidden" />
          </label>
        </div>
        {syncStatus && <p className="text-sm text-slate-300">{syncStatus}</p>}
      </div>
    </div>
  );
};
