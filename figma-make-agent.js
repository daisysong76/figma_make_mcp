import { chromium } from 'playwright';
import fs from 'fs/promises';
import { encrypt, decrypt } from './lib/crypto.js';
import { logger } from './lib/logging.js';

class RealFigmaMakeAgent {
  constructor() {
    this.browser = null;
    this.context = null;
    this.page = null;
    this.teamId = '1291538781449058956';
    this.userId = '1291538777608437415';
    this.credentials = {
      email: process.env.FIGMA_EMAIL || 'daisysxm76@gmail.com',
      username: process.env.FIGMA_USERNAME || 'daisysxm76',
    };
  }

  async start(password) {
    logger.info('agent.start', { email: this.credentials.email, teamId: this.teamId });

    await this.openBrowser({ headless: false });

    try {
      await this.authenticate(password);
      await this.navigateToTeam();
      await this.findMakeFeatures();
      return true;
    } catch (error) {
      logger.error('agent.start.failed', { error: error?.message });
      return false;
    }
  }

  async fileExists(path) {
    try {
      await fs.access(path);
      return true;
    } catch {
      return false;
    }
  }

  async openBrowser({ headless = false, storageStatePath } = {}) {
    if (this.browser) {
      return; // already open
    }
    this.browser = await chromium.launch({ headless, slowMo: headless ? 0 : 500 });
    const contextOptions = {
      userAgent:
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      viewport: { width: 1366, height: 820 },
    };
    if (storageStatePath && (await this.fileExists(storageStatePath))) {
      contextOptions.storageState = storageStatePath;
    }
    this.context = await this.browser.newContext(contextOptions);
    this.page = await this.context.newPage();
  }

  async saveStorageState(storageStatePath) {
    if (!this.context) throw new Error('Context not initialized');
    await this.context.storageState({ path: storageStatePath });
  }

  async authenticate(password) {
    logger.info('agent.auth');
    try {
      await this.page.goto('https://www.figma.com/login');
      await this.page.waitForLoadState('networkidle');

      await this.page.waitForSelector('input[name="email"]', { timeout: 10000 });
      await this.page.fill('input[name="email"]', this.credentials.email);
      await this.page.fill('input[name="password"]', password);

      await this.page.click('button[type="submit"]');

      await this.page.waitForFunction(
        () => window.location.href.includes('/files') || window.location.href.includes('/dashboard'),
        { timeout: 30000 },
      );

      logger.info('agent.auth.ok', { url: await this.page.url() });
    } catch (error) {
      logger.error('agent.auth.failed', { error: error?.message });
      throw error;
    }
  }

  async navigateToTeam() {
    logger.info('agent.navigate.team');
    const teamUrl = `https://www.figma.com/files/team/${this.teamId}/recents-and-sharing?fuid=${this.userId}`;
    try {
      await this.page.goto(teamUrl);
      await this.page.waitForLoadState('networkidle');
      logger.info('agent.navigate.team.ok');
      await this.page.screenshot({ path: 'figma-team-workspace.png' });
    } catch (error) {
      logger.warn('agent.navigate.team.fallback');
      await this.findTeamInInterface();
    }
  }

  async findTeamInInterface() {
    const teamSwitcher = this.page.locator('[data-testid*="team"], .team-switcher, [aria-label*="team"]').first();
    if (await teamSwitcher.isVisible({ timeout: 5000 })) {
      await teamSwitcher.click();
      await this.page.waitForTimeout(2000);
    }
  }

  async findMakeFeatures() {
    logger.info('agent.findMake.start');
    const makeSelectors = ['text="Make"', 'button:has-text("Make")', '[data-testid*="make"]', 'a[href*="make"]'];
    for (const selector of makeSelectors) {
      try {
        const makeElement = this.page.locator(selector).first();
        if (await makeElement.isVisible({ timeout: 3000 })) {
          logger.info('agent.findMake.found', { selector });
          await makeElement.click();
          await this.page.waitForTimeout(3000);
          await this.documentMakeInterface();
          return;
        }
      } catch (_) {}
    }
    logger.info('agent.findMake.createNewFile');
    await this.createNewFileForMake();
  }

  async createNewFileForMake() {
    try {
      const newFileSelectors = [
        'button:has-text("New file")',
        'button:has-text("Create")',
        '[data-testid*="new-file"]',
        'text="New file"',
      ];
      for (const selector of newFileSelectors) {
        const newFileBtn = this.page.locator(selector).first();
        if (await newFileBtn.isVisible({ timeout: 3000 })) {
          logger.info('agent.createNewFile.click');
          await newFileBtn.click();
          await this.page.waitForTimeout(5000);
          await this.findMakeInDesignMode();
          return;
        }
      }
      await this.page.keyboard.press('Control+Alt+N');
      await this.page.waitForTimeout(3000);
      await this.findMakeInDesignMode();
    } catch (error) {
      console.error('Failed to create new file:', error.message);
    }
  }

  async findMakeInDesignMode() {
    logger.info('agent.findMake.designMode');
    await this.page.screenshot({ path: 'figma-design-mode.png' });
    const aiSelectors = [
      'button[title*="AI"]',
      'button[title*="Make"]',
      'button[title*="Generate"]',
      'text="AI"',
      'text="Make"',
      'text="Generate"',
      '[data-testid*="ai"]',
      '[data-testid*="make"]',
      '[data-testid="plugin-launcher"]',
      'button:has-text("Plugins")',
    ];
    for (const selector of aiSelectors) {
      try {
        const element = this.page.locator(selector).first();
        if (await element.isVisible({ timeout: 2000 })) {
          logger.info('agent.findMake.designMode.found', { selector });
          await element.click();
          await this.page.waitForTimeout(2000);
          await this.documentMakeInterface();
          return;
        }
      } catch (_) {}
    }
    logger.info('agent.findMake.contextMenu');
    await this.tryContextMenu();
    await this.tryMainMenu();
    await this.tryKeyboardShortcuts();
  }

  async tryContextMenu() {
    try {
      const canvas = this.page.locator('canvas, [data-testid*="canvas"], .canvas').first();
      if (await canvas.isVisible({ timeout: 3000 })) {
        await canvas.click({ button: 'right' });
        await this.page.waitForTimeout(1000);
        const contextMenuAI = this.page.locator('text="AI", text="Make", text="Generate"').first();
        if (await contextMenuAI.isVisible({ timeout: 2000 })) {
          logger.info('agent.findMake.contextMenu.found');
          await contextMenuAI.click();
          await this.documentMakeInterface();
          return;
        }
      }
    } catch (_) {
      logger.warn('agent.findMake.contextMenu.failed');
    }
  }

  async tryMainMenu() {
    try {
      const menuSelectors = ['[data-testid*="menu"]', '.main-menu', 'button[aria-label*="menu"]'];
      for (const selector of menuSelectors) {
        const menu = this.page.locator(selector).first();
        if (await menu.isVisible({ timeout: 2000 })) {
          await menu.click();
          await this.page.waitForTimeout(1000);
          const aiInMenu = this.page.locator('text="AI", text="Make", text="Generate"').first();
          if (await aiInMenu.isVisible({ timeout: 2000 })) {
            console.log('🎯 Found Make in main menu');
            await aiInMenu.click();
            await this.documentMakeInterface();
            return;
          }
          await this.page.keyboard.press('Escape');
        }
      }
    } catch (_) {
      logger.warn('agent.findMake.mainMenu.failed');
    }
  }

  async tryKeyboardShortcuts() {
    logger.info('agent.findMake.shortcuts');
    const shortcuts = ['Control+Shift+A', 'Control+Alt+A', 'Control+M', 'Control+Shift+M', 'Alt+A'];
    for (const shortcut of shortcuts) {
      logger.info('agent.findMake.shortcut.try', { shortcut });
      await this.page.keyboard.press(shortcut);
      await this.page.waitForTimeout(2000);
      const modal = this.page.locator('[role="dialog"], .modal, [data-testid*="modal"]').first();
      if (await modal.isVisible({ timeout: 1000 })) {
        logger.info('agent.findMake.shortcut.opened', { shortcut });
        await this.documentMakeInterface();
        return;
      }
    }
  }

  async documentMakeInterface() {
    logger.info('agent.document.start');
    await this.page.screenshot({ path: 'figma-make-interface-found.png', fullPage: true });
    const promptSelectors = [
      'textarea[placeholder*="describe"]',
      'input[placeholder*="prompt"]',
      'textarea[placeholder*="what would you like"]',
      '[data-testid*="prompt"]',
      '[data-testid*="input"]',
      'textarea',
      'input[type="text"]',
    ];
    const foundElements = [];
    for (const selector of promptSelectors) {
      try {
        const elements = await this.page.$$(selector);
        for (const element of elements) {
          const placeholder = await element.getAttribute('placeholder');
          const value = await element.inputValue().catch(() => undefined);
          const isVisible = await element.isVisible();
          if (
            isVisible &&
            (placeholder?.toLowerCase().includes('prompt') ||
              placeholder?.toLowerCase().includes('describe') ||
              placeholder?.toLowerCase().includes('what'))
          ) {
            foundElements.push({ selector, placeholder, element: 'input', value });
            logger.info('agent.document.prompt', { selector, placeholder });
          }
        }
      } catch (_) {}
    }
    const buttonSelectors = [
      'button:has-text("Generate")',
      'button:has-text("Create")',
      'button:has-text("Make")',
      'button:has-text("Submit")',
      '[data-testid*="generate"]',
      '[data-testid*="create"]',
    ];
    for (const selector of buttonSelectors) {
      try {
        const button = this.page.locator(selector).first();
        if (await button.isVisible({ timeout: 1000 })) {
          const text = await button.textContent();
          foundElements.push({ selector, text, element: 'button' });
          logger.info('agent.document.button', { selector, text });
        }
      } catch (_) {}
    }
    const findings = {
      timestamp: new Date().toISOString(),
      url: this.page.url(),
      title: await this.page.title(),
      elements: foundElements,
      screenshot: 'figma-make-interface-found.png',
    };
    await fs.writeFile('figma-make-real-findings.json', JSON.stringify(findings, null, 2));
    logger.info('agent.document.saved');
    return foundElements;
  }

  async createDesign(prompt) {
    logger.info('agent.create.start');
    try {
      let findings;
      try {
        const findingsData = await fs.readFile('figma-make-real-findings.json', 'utf8');
        findings = JSON.parse(findingsData);
      } catch (_) {
        logger.warn('agent.create.noFindings');
        findings = { elements: await this.documentMakeInterface() };
      }
      const promptInput = findings.elements.find(
        (el) => el.element === 'input' && (el.placeholder?.toLowerCase().includes('prompt') || el.placeholder?.toLowerCase().includes('describe')),
      );
      if (!promptInput) {
        throw new Error('Could not find prompt input field');
      }
      logger.info('agent.create.fill', { selector: promptInput.selector });
      await this.page.locator(promptInput.selector).fill(prompt);
      const generateButton = findings.elements.find(
        (el) => el.element === 'button' && (el.text?.toLowerCase().includes('generate') || el.text?.toLowerCase().includes('create')),
      );
      if (generateButton) {
        logger.info('agent.create.click', { selector: generateButton.selector });
        await this.page.locator(generateButton.selector).click();
        await this.waitForGeneration();
        return { success: true, prompt };
      }
      logger.info('agent.create.enter');
      await this.page.keyboard.press('Enter');
      await this.waitForGeneration();
      return { success: true, prompt };
    } catch (error) {
      logger.error('agent.create.failed', { error: error?.message });
      throw error;
    }
  }

  async waitForGeneration() {
    logger.info('agent.wait.start');
    const loadingSelectors = [
      '[data-testid*="loading"]',
      '.loading',
      'text="Generating"',
      'text="Creating"',
      '[aria-label*="loading"]',
      '.spinner',
    ];
    let foundLoading = false;
    for (const selector of loadingSelectors) {
      try {
        await this.page.waitForSelector(selector, { timeout: 5000 });
        logger.info('agent.wait.loading');
        foundLoading = true;
        await this.page.waitForSelector(selector, { state: 'hidden', timeout: 60000 });
        logger.info('agent.wait.done');
        break;
      } catch (_) {}
    }
    if (!foundLoading) {
      logger.warn('agent.wait.fallback');
      await this.page.waitForTimeout(10000);
    }
    await this.page.screenshot({ path: 'figma-make-result.png' });
  }

  async close() {
    try {
      if (this.context) {
        await this.context.close();
      }
    } finally {
      if (this.browser) {
        await this.browser.close();
      }
    }
  }
}

export { RealFigmaMakeAgent };


