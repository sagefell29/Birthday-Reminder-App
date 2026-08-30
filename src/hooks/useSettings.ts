import { useState, useEffect } from "react";
import type { AppSettings } from "@/types/settings";
import { invoke } from "@tauri-apps/api/core";
import { enable, disable, isEnabled } from "@tauri-apps/plugin-autostart";

const SETTINGS_KEY = "birthday_reminder_settings";

const DEFAULT_SETTINGS: AppSettings = {
    notificationsEnabled: true,
    launchOnStartup: false,
    minimizeToTray: true,
    reminderInterval: 24, // Default to 24 hours (once a day)
};

export function useSettings() {
    const [settings, setSettings] = useState<AppSettings>(() => {
        const stored = localStorage.getItem(SETTINGS_KEY);
        if (stored) {
            try {
                return { ...DEFAULT_SETTINGS, ...JSON.parse(stored) };
            } catch (e) {
                console.error("Failed to parse settings", e);
            }
        }
        return DEFAULT_SETTINGS;
    });

    const updateSetting = async <K extends keyof AppSettings>(key: K, value: AppSettings[K]) => {
        const newSettings = { ...settings, [key]: value };
        setSettings(newSettings);
        localStorage.setItem(SETTINGS_KEY, JSON.stringify(newSettings));

        // Sync with Tauri / Rust
        if (key === "minimizeToTray") {
            try {
                await invoke("update_settings_state", { minimizeToTray: value });
            } catch (e) {
                console.error("Failed to sync minimizeToTray with Rust:", e);
            }
        } else if (key === "launchOnStartup") {
            try {
                if (value) {
                    await enable();
                } else {
                    await disable();
                }
            } catch (e) {
                console.error("Failed to toggle autostart settings:", e);
            }
        }
    };

    // Initial sync on mount
    useEffect(() => {
        async function syncInitialSettings() {
            try {
                await invoke("update_settings_state", { minimizeToTray: settings.minimizeToTray });
            } catch (e) {
                console.error("Failed to sync initial minimizeToTray:", e);
            }

            try {
                const actualAutostart = await isEnabled();
                if (actualAutostart !== settings.launchOnStartup) {
                    if (settings.launchOnStartup) {
                        await enable();
                    } else {
                        await disable();
                    }
                }
            } catch (e) {
                console.error("Failed to sync initial autostart state:", e);
            }
        }
        syncInitialSettings();
    }, []);

    return {
        settings,
        updateSetting,
    };
}
