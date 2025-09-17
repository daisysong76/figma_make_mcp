import { chromium } from 'playwright';
import fs from 'fs/promises';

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
    console.log('🚀 Starting Real Figma Make Agent...');
    console.log('👤 Account:', this.credentials.email);
    console.log('🏢 Team ID:', this.teamId);

    this.browser = await chromium.launch({
      headless: false,
      slowMo: 500,
    });

    this.context = await this.browser.newContext({
      userAgent:
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      viewport: { width: 1366, height: 820 },
    });

    this.page = await this.context.newPage();

    try {
      await this.authenticate(password);
      await this.navigateToTeam();
      await this.findMakeFeatures();
      return true;
    } catch (error) {
      console.error('❌ Setup failed:', error.message);
      return false;
    }
  }

  async authenticate(password) {
    console.log('🔑 Authenticating with Figma...');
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

      console.log('✅ Successfully logged in');
      console.log('📍 Current URL:', this.page.url());
    } catch (error) {
      console.error('❌ Authentication failed:', error.message);
      throw error;
    }
  }

  async navigateToTeam() {
    console.log('🏢 Navigating to your team workspace...');
    const teamUrl = `https://www.figma.com/files/team/${this.teamId}/recents-and-sharing?fuid=${this.userId}`;
    try {
      await this.page.goto(teamUrl);
      await this.page.waitForLoadState('networkidle');
      console.log('✅ In team workspace');
      await this.page.screenshot({ path: 'figma-team-workspace.png' });
    } catch (error) {
      console.log('⚠️ Direct team URL failed, trying navigation...');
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
    console.log('🔍 Looking for Figma Make features...');
    const makeSelectors = ['text="Make"', 'button:has-text("Make")', '[data-testid*="make"]', 'a[href*="make"]'];
    for (const selector of makeSelectors) {
      try {
        const makeElement = this.page.locator(selector).first();
        if (await makeElement.isVisible({ timeout: 3000 })) {
          console.log('🎯 Found Make feature:', selector);
          await makeElement.click();
          await this.page.waitForTimeout(3000);
          await this.documentMakeInterface();
          return;
        }
      } catch (_) {}
    }
    console.log('📄 Creating new file to access Make features...');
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
          console.log('📄 Creating new file...');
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
    console.log('🎨 Looking for Make features in design mode...');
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
          console.log('🎯 Found AI/Make element:', selector);
          await element.click();
          await this.page.waitForTimeout(2000);
          await this.documentMakeInterface();
          return;
        }
      } catch (_) {}
    }
    console.log('🖱️ Trying right-click context menu...');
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
          console.log('🎯 Found Make in context menu');
          await contextMenuAI.click();
          await this.documentMakeInterface();
          return;
        }
      }
    } catch (_) {
      console.log('Context menu search failed');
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
      console.log('Main menu search failed');
    }
  }

  async tryKeyboardShortcuts() {
    console.log('⌨️ Trying keyboard shortcuts for AI features...');
    const shortcuts = ['Control+Shift+A', 'Control+Alt+A', 'Control+M', 'Control+Shift+M', 'Alt+A'];
    for (const shortcut of shortcuts) {
      console.log('Trying shortcut:', shortcut);
      await this.page.keyboard.press(shortcut);
      await this.page.waitForTimeout(2000);
      const modal = this.page.locator('[role="dialog"], .modal, [data-testid*="modal"]').first();
      if (await modal.isVisible({ timeout: 1000 })) {
        console.log('🎯 Shortcut opened interface:', shortcut);
        await this.documentMakeInterface();
        return;
      }
    }
  }

  async documentMakeInterface() {
    console.log('📋 Documenting Make interface...');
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
            console.log('📝 Found prompt input:', { selector, placeholder });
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
          console.log('🔘 Found action button:', { selector, text });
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
    console.log('💾 Saved interface findings to figma-make-real-findings.json');
    return foundElements;
  }

  async createDesign(prompt) {
    console.log('🎨 Creating design with prompt:', prompt);
    try {
      let findings;
      try {
        const findingsData = await fs.readFile('figma-make-real-findings.json', 'utf8');
        findings = JSON.parse(findingsData);
      } catch (_) {
        console.log('No previous findings found, discovering interface...');
        findings = { elements: await this.documentMakeInterface() };
      }
      const promptInput = findings.elements.find(
        (el) => el.element === 'input' && (el.placeholder?.toLowerCase().includes('prompt') || el.placeholder?.toLowerCase().includes('describe')),
      );
      if (!promptInput) {
        throw new Error('Could not find prompt input field');
      }
      console.log('📝 Filling prompt:', promptInput.selector);
      await this.page.locator(promptInput.selector).fill(prompt);
      const generateButton = findings.elements.find(
        (el) => el.element === 'button' && (el.text?.toLowerCase().includes('generate') || el.text?.toLowerCase().includes('create')),
      );
      if (generateButton) {
        console.log('🚀 Clicking generate button:', generateButton.selector);
        await this.page.locator(generateButton.selector).click();
        await this.waitForGeneration();
        return { success: true, prompt };
      }
      console.log('⌨️ Trying Enter key to submit');
      await this.page.keyboard.press('Enter');
      await this.waitForGeneration();
      return { success: true, prompt };
    } catch (error) {
      console.error('❌ Design creation failed:', error.message);
      throw error;
    }
  }

  async waitForGeneration() {
    console.log('⏳ Waiting for AI generation...');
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
        console.log('📊 Generation started...');
        foundLoading = true;
        await this.page.waitForSelector(selector, { state: 'hidden', timeout: 60000 });
        console.log('✅ Generation completed');
        break;
      } catch (_) {}
    }
    if (!foundLoading) {
      console.log('⏰ No loading indicator found, waiting fixed time...');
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


