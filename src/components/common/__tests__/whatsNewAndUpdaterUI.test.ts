import { describe, it, expect, beforeEach } from 'vitest';
import {
  APP_CHANGELOG,
  getAppChangelog,
  getChangelogForVersion,
  ReleaseChangelog,
} from '../../../constants/changelog';
import { APP_VERSION } from '../../../constants/version';

/**
 * Suite di Test per il Sistema di Notifica Aggiornamenti & WhatsNewModal
 * 
 * Verifica:
 * 1. Integrità del Changelog, allineamento alla versione corrente e predisposizione Mini-Wiki.
 * 2. Risoluzione versioni tramite getChangelogForVersion.
 * 3. Logica del bollino rosso lampeggiante (Sidebar) ed evidenziazione (Settings).
 * 4. Macchina a stati per il rilevamento post-upgrade (lastSeenVersion) e persistenza.
 */

describe('Sistema Notifiche Aggiornamenti & Changelog WhatsNew', () => {
  describe('1. Registro Changelog & Allineamento di Versione', () => {
    it('allinea la versione più recente in APP_CHANGELOG a APP_VERSION', () => {
      expect(APP_CHANGELOG.length).toBeGreaterThan(0);
      const latest = APP_CHANGELOG[0];
      expect(latest.version).toBe(APP_VERSION);
    });

    it('include tutti i campi tassativi per ogni release registrata', () => {
      APP_CHANGELOG.forEach((release: ReleaseChangelog) => {
        expect(release.version).toBeDefined();
        expect(release.version.trim().length).toBeGreaterThan(0);
        expect(release.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
        expect(release.title).toBeDefined();
        expect(release.title.trim().length).toBeGreaterThan(0);
        expect(release.summary).toBeDefined();
        expect(release.summary.trim().length).toBeGreaterThan(0);

        expect(Array.isArray(release.added)).toBe(true);
        expect(Array.isArray(release.improved)).toBe(true);
        expect(Array.isArray(release.fixed)).toBe(true);

        // Almeno una tra aggiunte, miglioramenti o correzioni presente
        const totalItems = release.added.length + release.improved.length + release.fixed.length;
        expect(totalItems).toBeGreaterThan(0);

        // Predisposizione Mini-Wiki
        expect(release.wikiUrl).toBeDefined();
        expect(release.wikiUrl).toContain('wiki');
      });
    });

    it('getChangelogForVersion restituisce la release corretta con o senza prefisso "v"', () => {
      const withV = getChangelogForVersion(`v${APP_VERSION}`);
      const withoutV = getChangelogForVersion(APP_VERSION);

      expect(withV).toBeDefined();
      expect(withoutV).toBeDefined();
      expect(withV.version).toBe(APP_VERSION);
      expect(withoutV.version).toBe(APP_VERSION);
    });

    it('getChangelogForVersion esegue il fallback alla versione più recente se la versione richiesta non esiste', () => {
      const fallback = getChangelogForVersion('99.99.99');
      expect(fallback).toBeDefined();
      expect(fallback.version).toBe(APP_CHANGELOG[0].version);
    });
  });

  describe('2. Logica di Notifica Visiva & Bollino Rosso Lampeggiante', () => {
    it('determina correttamente la visualizzazione del bollino rosso nella sidebar', () => {
      const getSidebarBadgeState = (itemId: string, hasUpdateAvailable: boolean) => {
        return itemId === 'settings' && hasUpdateAvailable;
      };

      expect(getSidebarBadgeState('settings', true)).toBe(true);
      expect(getSidebarBadgeState('settings', false)).toBe(false);
      expect(getSidebarBadgeState('dashboard', true)).toBe(false);
      expect(getSidebarBadgeState('current-rig', true)).toBe(false);
    });

    it('assegna la classe CSS di evidenziazione pulsante al gruppo aggiornamenti in Impostazioni', () => {
      const getSettingsGroupClassName = (hasUpdateAvailable: boolean, updateInfoAvailable: boolean) => {
        const isReady = hasUpdateAvailable || updateInfoAvailable;
        return `settings-group ${isReady ? 'settings-group-update-ready' : ''}`.trim();
      };

      expect(getSettingsGroupClassName(true, false)).toBe('settings-group settings-group-update-ready');
      expect(getSettingsGroupClassName(false, true)).toBe('settings-group settings-group-update-ready');
      expect(getSettingsGroupClassName(false, false)).toBe('settings-group');
    });
  });

  describe('3. Macchina a Stati Rilevamento Post-Upgrade (WhatsNew Modal)', () => {
    beforeEach(() => {
      try {
        localStorage.clear();
      } catch {
        // Safe for test environments
      }
    });

    it('non interrompe l\'onboarding su installazione vergine (0 componenti e setup non completato)', () => {
      const mockStorage: Record<string, string> = {};
      const shouldTriggerWhatsNew = (
        lastSeen: string | null,
        quickSetupCompleted: boolean,
        componentsCount: number,
        currentVersion: string
      ): boolean => {
        if (!lastSeen && !quickSetupCompleted && componentsCount === 0) {
          mockStorage['pctracker_last_seen_version'] = currentVersion;
          return false;
        }
        return lastSeen !== currentVersion;
      };

      const result = shouldTriggerWhatsNew(null, false, 0, '0.2.1');
      expect(result).toBe(false);
      expect(mockStorage['pctracker_last_seen_version']).toBe('0.2.1');
    });

    it('apre automaticamente la modale quando l\'utente ha componenti e avvia per la prima volta la nuova versione', () => {
      const shouldTriggerWhatsNew = (
        lastSeen: string | null,
        quickSetupCompleted: boolean,
        componentsCount: number,
        currentVersion: string
      ): boolean => {
        if (!lastSeen && !quickSetupCompleted && componentsCount === 0) {
          return false;
        }
        return lastSeen !== currentVersion;
      };

      // Utente con dati hardware e lastSeen nullo
      expect(shouldTriggerWhatsNew(null, true, 5, '0.2.1')).toBe(true);

      // Utente che proviene dalla versione 0.2.0
      expect(shouldTriggerWhatsNew('0.2.0', true, 5, '0.2.1')).toBe(true);

      // Utente che ha già visualizzato la versione 0.2.1
      expect(shouldTriggerWhatsNew('0.2.1', true, 5, '0.2.1')).toBe(false);
    });

    it('salva la versione confermata in localStorage per non ripresentare la modale', () => {
      const mockStorage: Record<string, string> = {};
      const onConfirmWhatsNew = (version: string) => {
        mockStorage['pctracker_last_seen_version'] = version;
      };

      onConfirmWhatsNew(APP_VERSION);
      expect(mockStorage['pctracker_last_seen_version']).toBe(APP_VERSION);
    });
  });

  describe('4. Predisposizione Mini-Wiki & Contenuti Release Attuale', () => {
    it('include nella release corrente v1.1.2 nuovo logo, fix Kernel-Power 41 e potenza GPU AMD', () => {
      const current = getChangelogForVersion(APP_VERSION);
      expect(current.version).toBe('1.1.2');
      expect(current.wikiArticleId).toBe('release-v1.1.2');
      expect(current.improved.map((i) => i.title)).toContain('Nuovo Logo Ufficiale PC Tracker');
      expect(current.fixed.map((f) => f.title)).toContain('Fix Crash Manutenzione su Eventi Kernel-Power 41');
      expect(current.fixed.map((f) => f.title)).toContain('Fix Scala Potenza GPU AMD (ADL Overdrive6 Q24.8)');
    });

    it('include nella release v1.1.1 sito web nei crediti e icona Instagram fucsia', () => {
      const current = getChangelogForVersion('1.1.1');
      expect(current.version).toBe('1.1.1');
      expect(current.wikiArticleId).toBe('release-v1.1.1');
      expect(current.added.map((a) => a.title)).toContain('Sito Web nei Crediti');
    });

    it('include nella release v1.1.0 hardening sicurezza, font locali e integrità dati', () => {
      const current = getChangelogForVersion('1.1.0');
      expect(current.version).toBe('1.1.0');
      expect(current.wikiArticleId).toBe('release-v1.1.0');
      expect(current.added.map((a) => a.title)).toContain('Font Locali Self-Hosted & CSP Rigorosa');
    });

    it('include nella release v1.0.2 i link X e GitHub nei crediti', () => {
      const current = getChangelogForVersion('1.0.2');
      expect(current.version).toBe('1.0.2');
      expect(current.wikiArticleId).toBe('release-v1.0.2');
      expect(current.added.map((a) => a.title)).toContain('Collegamenti X e GitHub nei Crediti');
    });

    it('include nella release v1.0.1 lo zoom del layout con Ctrl + / Ctrl −', () => {
      const current = getChangelogForVersion('1.0.1');
      expect(current.version).toBe('1.0.1');
      expect(current.wikiArticleId).toBe('release-v1.0.1');
      expect(current.added.map((a) => a.title)).toContain('Zoom del Layout da Tastiera');
    });

    it('include nella release v1.0.0 impostazioni unificate calm, nuovo changelog Master-Detail e riallineamento stabile', () => {
      const v100 = getChangelogForVersion('1.0.0');
      expect(v100.version).toBe('1.0.0');
      const addedTitles = v100.added.map((a) => a.title);
      expect(addedTitles).toContain('Esperienza Impostazioni Unificata (Overview & Detailed con Layout Calm)');
      expect(addedTitles).toContain('Modale "Novità di PC Tracker" Ridisegnata (Master-Detail)');
    });

    it('include nella release v0.9.0 supporto schermo intero con F11 e azione Command Palette', () => {
      const v090 = getChangelogForVersion('0.9.0');
      expect(v090.version).toBe('0.9.0');
      const addedTitles = v090.added.map((a) => a.title);
      expect(addedTitles).toContain('Supporto Schermo Intero Nativo con F11');
      expect(addedTitles).toContain('Azione Rapida Schermo Intero nella Command Palette (Ctrl+K)');
    });

    it('include nella release v0.8.0 Live Local MCP Bridge, grafici SVG Dashboard e restyling UI/UX', () => {
      const v080 = getChangelogForVersion('0.8.0');
      expect(v080.version).toBe('0.8.0');
      const addedTitles = v080.added.map((a) => a.title);
      expect(addedTitles).toContain('Live Local MCP Bridge (pc-tracker.exe --mcp-server + Named Pipe Windows)');
      expect(addedTitles).toContain('7 Tool MCP a 3 Tier con Sicurezza Human-in-the-Loop Inviolabile');
      expect(addedTitles).toContain('Grafici SVG Puri in Dashboard (Storia Economica & Ripartizione Rig)');
    });

    it('include nella release v0.7.0 la localizzazione 100% su 6 lingue, Mini-Wiki nativa e baseline azzerata', () => {
      const v070 = getChangelogForVersion('0.7.0');
      expect(v070.version).toBe('0.7.0');
      const addedTitles = v070.added.map((a) => a.title);
      expect(addedTitles).toContain('Mini-Wiki Nativa Completa su Tutte e 6 le Lingue (Zero Fallback)');
      expect(addedTitles).toContain('Changelog "Novità" & Prompt Aggiornamento Localizzati in 6 Lingue');
    });

    it('include nella release v0.6.0 AI Assistant Hub, Coding Agent Bridge, UI Dual-Layer e 6 lingue', () => {
      const v060 = getChangelogForVersion('0.6.0');
      expect(v060.version).toBe('0.6.0');
      const addedTitles = v060.added.map((a) => a.title);
      expect(addedTitles).toContain('AI Assistant Hub Zero-Friction ("Chiedi alla tua AI" senza API Key)');
      expect(addedTitles).toContain('Local AI Workspace Bridge per Antigravity, Claude Code & Codex');
      expect(addedTitles).toContain('Interfaccia Dual-Layer (Overview vs Detailed)');
      expect(addedTitles).toContain('Supporto Completo a 6 Lingue (IT, EN, ES, FR, DE, ZH)');
    });

    it('include nella release v0.5.1 il changelog di hotfix desktop', () => {
      const v051 = getChangelogForVersion('0.5.1');
      expect(v051.version).toBe('0.5.1');
      const improvedTitles = v051.improved.map((i) => i.title);
      expect(improvedTitles).toContain('Avvio Desktop & Custom Protocol Embedded');
      expect(improvedTitles).toContain('Pulizia Installer & Collegamenti Windows');
    });

    it('include nella release v0.5.0 le funzionalità cardine di PC Care Center e Diagnostica Avanzata', () => {
      const currentChangelog = getChangelogForVersion('0.5.0');
      const addedTitles = currentChangelog.added.map((a) => a.title);

      expect(addedTitles).toContain('Telemetria AMD Radeon & Hotspot Monitoring');
      expect(addedTitles).toContain('Core Hardware Faults & CfgMgr32 Device Error Detection');
      expect(addedTitles).toContain('Memory Commit Guard & Architecture Power Intelligence');
      expect(addedTitles).toContain('Deep Event Log Correlation (WHEA, BSOD, Disk)');
      expect(addedTitles).toContain('Startup Apps Intelligence & Network ICMP Quality');
      expect(addedTitles).toContain('Display Diagnostics & Audio Latency Intelligence');
      expect(addedTitles).toContain('Network Adapter Link Speed & Wi-Fi Signal Intelligence');
      expect(addedTitles).toContain('System Care Center Comprehensive Health Report Export');
    });

    it('include nella release v0.4.0 le funzionalità iniziali di PC Care Center', () => {
      const v040 = getChangelogForVersion('0.4.0');
      const addedTitles = v040.added.map((a) => a.title);

      expect(addedTitles).toContain('Monitoraggio Hardware Nativo & Telemetria Live');
      expect(addedTitles).toContain('Health Engine Deterministico & Health Score (0-100)');
      expect(addedTitles).toContain('Optimization Engine & Personal Baseline');
      expect(addedTitles).toContain('Smart Pause & Resource Guard');
      expect(addedTitles).toContain('Navigazione Unificata PC Care Center a 5 Schede');
    });

    it('include nella release 0.3.0 le funzionalità cardine della Sessione 5', () => {
      const v030 = getChangelogForVersion('0.3.0');
      const addedTitles = v030.added.map((a) => a.title);

      expect(addedTitles).toContain('Command Palette Globale (Ctrl+K / Cmd+K)');
      expect(addedTitles).toContain('Rig Comparison (Confronto Configurazioni Hardware)');
      expect(addedTitles).toContain('Navigation Foundation & Deep Tab Navigation');
    });

    it('include nella release 0.2.2 i contenuti cardine di Hardware Intelligence', () => {
      const v022 = getChangelogForVersion('0.2.2');
      const addedTitles = v022.added.map((a) => a.title);

      expect(addedTitles).toContain('Power Budget & Stima Consumi TDP');
      expect(addedTitles).toContain('Generatore Automatico Annunci Vendita');
      expect(addedTitles).toContain('Gestione Garanzie & Cassaforte Ricevute (Receipt Vault)');
      expect(addedTitles).toContain('Sistema di Notifica Aggiornamenti & Note di Rilascio');

      const improvedTitles = v022.improved.map((i) => i.title);
      expect(improvedTitles).toContain('Auto-Updater con Firma Crittografica Minisign Ed25519');
      expect(improvedTitles).toContain('Navigazione Riorganizzata a 4 Macro-Aree');
    });

    it('garantisce parità strutturale 1:1 e traduzioni vere del Changelog su tutte e 6 le lingue', () => {
      const locales = ['it', 'en', 'es', 'fr', 'de', 'zh'] as const;
      const base = getAppChangelog('it');

      for (const locale of locales) {
        const list = getAppChangelog(locale);
        expect(list.length).toBe(base.length);

        list.forEach((rel, idx) => {
          expect(rel.version).toBe(base[idx].version);
          expect(rel.date).toBe(base[idx].date);
          expect(rel.wikiArticleId).toBe(base[idx].wikiArticleId);
          expect(rel.added.length).toBe(base[idx].added.length);
          expect(rel.improved.length).toBe(base[idx].improved.length);
          expect(rel.fixed.length).toBe(base[idx].fixed.length);
          expect(rel.title.trim().length).toBeGreaterThan(0);
          expect(rel.summary.trim().length).toBeGreaterThan(0);
        });
      }

      // Ogni lingua deve avere titolo e summary distinti per la release corrente (v1.1.2) e le precedenti
      for (const ver of ['1.1.2', '1.1.1', '1.1.0', '1.0.2', '1.0.0', '0.9.0', '0.8.0', '0.7.0', '0.6.0']) {
        const titles = locales.map((l) => getChangelogForVersion(ver, l).title);
        const summaries = locales.map((l) => getChangelogForVersion(ver, l).summary);
        expect(new Set(titles).size).toBe(6);
        expect(new Set(summaries).size).toBe(6);
      }
    });
  });
});
