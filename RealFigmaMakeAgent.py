// Real Figma Make Agent for daisysxm76@gmail.com
// Designed to work with your specific Figma team workspace

import { chromium } from 'playwright';
import fs from 'fs/promises';

class RealFigmaMakeAgent {
  constructor() {
    this.browser = null;
    this.page = null;
    this.teamId = '1291538781449058956'; // From your URL
    this.userId = '1291538777608437415'; // From your URL
    this.credentials = {
      email: 'daisysxm76@gmail.com',
      username: 'daisysxm76'
    };
  }

  async start(password) {
    console.log('🚀 Starting Real Figma Make Agent...');
    console.log('👤 Account:', this.credentials.email);
    console.log('🏢 Team ID:', this.teamId);
    
    this.browser = await chromium.launch({ 
      headless: false, // Keep visible so you can see what's happening
      slowMo: 500,     // Slow down for stability
    });
    
    this.page = await this.browser.newPage();
    
    // Set a realistic user agent
    await this.page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36');
    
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
      // Go directly to login
      await this.page.goto('https://www.figma.com/login');
      await this.page.waitForLoadState('networkidle');
      
      // Fill login form
      await this.page.waitForSelector('input[name="email"]', { timeout: 10000 });
      await this.page.fill('input[name="email"]', this.credentials.email);
      await this.page.fill('input[name="password"]', password);
      
      // Submit login
      await this.page.click('button[type="submit"]');
      
      // Wait for successful login - could redirect to files or dashboard
      await this.page.waitForFunction(
        () => window.location.href.includes('/files') || window.location.href.includes('/dashboard'),
        { timeout: 30000 }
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
      
      // Take screenshot to see current state
      await this.page.screenshot({ path: 'figma-team-workspace.png' });
      
    } catch (error) {
      console.log('⚠️ Direct team URL failed, trying navigation...');
      await this.findTeamInInterface();
    }
  }

  async findTeamInInterface() {
    // Look for team navigation or switcher
    const teamSwitcher = this.page.locator('[data-testid*="team"], .team-switcher, [aria-label*="team"]').first();
    
    if (await teamSwitcher.isVisible({ timeout: 5000 })) {
      await teamSwitcher.click();
      await this.page.waitForTimeout(2000);
    }
  }

  async findMakeFeatures() {
    console.log('🔍 Looking for Figma Make features...');
    
    // Method 1: Look for "Make" in the interface
    const makeSelectors = [
      'text="Make"',
      'button:has-text("Make")',
      '[data-testid*="make"]',
      'a[href*="make"]'
    ];
    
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
      } catch (e) {
        // Continue searching
      }
    }
    
    // Method 2: Try creating a new file and look for AI features
    console.log('📄 Creating new file to access Make features...');
    await this.createNewFileForMake();
  }

  async createNewFileForMake() {
    try {
      // Look for "New file" or "Create" button
      const newFileSelectors = [
        'button:has-text("New file")',
        'button:has-text("Create")',
        '[data-testid*="new-file"]',
        'text="New file"'
      ];
      
      for (const selector of newFileSelectors) {
        const newFileBtn = this.page.locator(selector).first();
        if (await newFileBtn.isVisible({ timeout: 3000 })) {
          console.log('📄 Creating new file...');
          await newFileBtn.click();
          await this.page.waitForTimeout(5000); // Wait for file to load
          
          // Now look for Make/AI features in the design interface
          await this.findMakeInDesignMode();
          return;
        }
      }
      
      // Alternative: Try keyboard shortcut
      await this.page.keyboard.press('Control+Alt+N');
      await this.page.waitForTimeout(3000);
      await this.findMakeInDesignMode();
      
    } catch (error) {
      console.error('Failed to create new file:', error.message);
    }
  }

  async findMakeInDesignMode() {
    console.log('🎨 Looking for Make features in design mode...');
    
    // Take screenshot of current state
    await this.page.screenshot({ path: 'figma-design-mode.png' });
    
    // Look for AI/Make related elements in design interface
    const aiSelectors = [
      // Toolbar buttons
      'button[title*="AI"]',
      'button[title*="Make"]', 
      'button[title*="Generate"]',
      
      // Menu items
      'text="AI"',
      'text="Make"',
      'text="Generate"',
      
      // Right-click context menu (we'll trigger this)
      '[data-testid*="ai"]',
      '[data-testid*="make"]',
      
      // Plugin-like interface
      '[data-testid="plugin-launcher"]',
      'button:has-text("Plugins")'
    ];
    
    // First, try to find Make in the main interface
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
      } catch (e) {
        // Continue
      }
    }
    
    // Try right-click on canvas to see context menu
    console.log('🖱️ Trying right-click context menu...');
    await this.tryContextMenu();
    
    // Try main menu
    await this.tryMainMenu();
    
    // Try keyboard shortcuts
    await this.tryKeyboardShortcuts();
  }

  async tryContextMenu() {
    try {
      // Right-click on canvas
      const canvas = this.page.locator('canvas, [data-testid*="canvas"], .canvas').first();
      if (await canvas.isVisible({ timeout: 3000 })) {
        await canvas.click({ button: 'right' });
        await this.page.waitForTimeout(1000);
        
        // Look for AI/Make options in context menu
        const contextMenuAI = this.page.locator('text="AI", text="Make", text="Generate"').first();
        if (await contextMenuAI.isVisible({ timeout: 2000 })) {
          console.log('🎯 Found Make in context menu');
          await contextMenuAI.click();
          await this.documentMakeInterface();
          return;
        }
      }
    } catch (error) {
      console.log('Context menu search failed');
    }
  }

  async tryMainMenu() {
    try {
      // Look for main menu (hamburger menu, profile menu, etc.)
      const menuSelectors = [
        '[data-testid*="menu"]',
        '.main-menu',
        'button[aria-label*="menu"]'
      ];
      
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
          
          // Close menu and try next
          await this.page.keyboard.press('Escape');
        }
      }
    } catch (error) {
      console.log('Main menu search failed');
    }
  }

  async tryKeyboardShortcuts() {
    console.log('⌨️ Trying keyboard shortcuts for AI features...');
    
    const shortcuts = [
      'Control+Shift+A', // Common AI shortcut
      'Control+Alt+A',   // Alternative AI shortcut  
      'Control+M',       // Make shortcut
      'Control+Shift+M', // Alternative Make shortcut
      'Alt+A'            // Simple AI shortcut
    ];
    
    for (const shortcut of shortcuts) {
      console.log('Trying shortcut:', shortcut);
      await this.page.keyboard.press(shortcut);
      await this.page.waitForTimeout(2000);
      
      // Check if any modal or interface appeared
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
    
    // Take screenshot of current state
    await this.page.screenshot({ 
      path: 'figma-make-interface-found.png',
      fullPage: true 
    });
    
    // Look for prompt input fields
    const promptSelectors = [
      'textarea[placeholder*="describe"]',
      'input[placeholder*="prompt"]',
      'textarea[placeholder*="what would you like"]',
      '[data-testid*="prompt"]',
      '[data-testid*="input"]',
      'textarea',
      'input[type="text"]'
    ];
    
    const foundElements = [];
    
    for (const selector of promptSelectors) {
      try {
        const elements = await this.page.$$(selector);
        for (const element of elements) {
          const placeholder = await element.getAttribute('placeholder');
          const value = await element.inputValue();
          const visible = await element.isVisible();
          
          if (visible && (placeholder?.toLowerCase().includes('prompt') || 
                         placeholder?.toLowerCase().includes('describe') ||
                         placeholder?.toLowerCase().includes('what'))) {
            foundElements.push({
              selector,
              placeholder,
              element: 'input'
            });
            console.log('📝 Found prompt input:', { selector, placeholder });
          }
        }
      } catch (e) {
        // Continue
      }
    }
    
    // Look for generate/create buttons
    const buttonSelectors = [
      'button:has-text("Generate")',
      'button:has-text("Create")',
      'button:has-text("Make")',
      'button:has-text("Submit")',
      '[data-testid*="generate"]',
      '[data-testid*="create"]'
    ];
    
    for (const selector of buttonSelectors) {
      try {
        const button = this.page.locator(selector).first();
        if (await button.isVisible({ timeout: 1000 })) {
          const text = await button.textContent();
          foundElements.push({
            selector,
            text,
            element: 'button'
          });
          console.log('🔘 Found action button:', { selector, text });
        }
      } catch (e) {
        // Continue
      }
    }
    
    // Save findings
    const findings = {
      timestamp: new Date().toISOString(),
      url: this.page.url(),
      title: await this.page.title(),
      elements: foundElements,
      screenshot: 'figma-make-interface-found.png'
    };
    
    await fs.writeFile('figma-make-real-findings.json', JSON.stringify(findings, null, 2));
    console.log('💾 Saved interface findings to figma-make-real-findings.json');
    
    return foundElements;
  }

  // Main method to create designs using discovered interface
  async createDesign(prompt) {
    console.log('🎨 Creating design with prompt:', prompt);
    
    try {
      // Load previous findings if they exist
      let findings;
      try {
        const findingsData = await fs.readFile('figma-make-real-findings.json', 'utf8');
        findings = JSON.parse(findingsData);
      } catch (e) {
        console.log('No previous findings found, discovering interface...');
        findings = { elements: await this.documentMakeInterface() };
      }
      
      // Find prompt input
      const promptInput = findings.elements.find(el => 
        el.element === 'input' && 
        (el.placeholder?.toLowerCase().includes('prompt') || 
         el.placeholder?.toLowerCase().includes('describe'))
      );
      
      if (!promptInput) {
        throw new Error('Could not find prompt input field');
      }
      
      // Fill prompt
      console.log('📝 Filling prompt:', promptInput.selector);
      await this.page.locator(promptInput.selector).fill(prompt);
      
      // Find and click generate button
      const generateButton = findings.elements.find(el => 
        el.element === 'button' && 
        (el.text?.toLowerCase().includes('generate') || 
         el.text?.toLowerCase().includes('create'))
      );
      
      if (generateButton) {
        console.log('🚀 Clicking generate button:', generateButton.selector);
        await this.page.locator(generateButton.selector).click();
        
        // Wait for generation
        await this.waitForGeneration();
        
        return { success: true, prompt };
      } else {
        // Try Enter key
        console.log('⌨️ Trying Enter key to submit');
        await this.page.keyboard.press('Enter');
        await this.waitForGeneration();
        return { success: true, prompt };
      }
      
    } catch (error) {
      console.error('❌ Design creation failed:', error.message);
      throw error;
    }
  }

  async waitForGeneration() {
    console.log('⏳ Waiting for AI generation...');
    
    // Look for loading indicators
    const loadingSelectors = [
      '[data-testid*="loading"]',
      '.loading',
      'text="Generating"',
      'text="Creating"',
      '[aria-label*="loading"]',
      '.spinner'
    ];
    
    // Wait for loading to appear
    let foundLoading = false;
    for (const selector of loadingSelectors) {
      try {
        await this.page.waitForSelector(selector, { timeout: 5000 });
        console.log('📊 Generation started...');
        foundLoading = true;
        
        // Wait for loading to disappear
        await this.page.waitForSelector(selector, { state: 'hidden', timeout: 60000 });
        console.log('✅ Generation completed');
        break;
      } catch (e) {
        // Continue to next selector
      }
    }
    
    if (!foundLoading) {
      // Fallback: wait fixed time
      console.log('⏰ No loading indicator found, waiting fixed time...');
      await this.page.waitForTimeout(10000);
    }
    
    // Take screenshot of result
    await this.page.screenshot({ path: 'figma-make-result.png' });
  }

  async close() {
    if (this.browser) {
      await this.browser.close();
    }
  }
}

// Usage function for your specific account
async function useFigmaMakeAgent() {
  const agent = new RealFigmaMakeAgent();
  
  try {
    // You need to provide your password
    const password = 'YOUR_PASSWORD_HERE'; // Replace with your actual password
    
    // Step 1: Initialize and authenticate
    console.log('🎬 Starting Figma Make automation...');
    const success = await agent.start(password);
    
    if (!success) {
      throw new Error('Failed to initialize agent');
    }
    
    // Step 2: Create designs with prompts
    await agent.createDesign('Create a modern login screen for a mobile app with email and password fields, clean design with a blue color scheme');
    
    await agent.createDesign('Design a dashboard for a project management tool with task cards, progress bars, and team member avatars');
    
    console.log('🎉 Figma Make automation completed!');
    console.log('📁 Check the generated screenshots and findings files');
    
  } catch (error) {
    console.error('❌ Automation failed:', error.message);
  } finally {
    await agent.close();
  }
}

// Interactive mode - run this to discover your specific interface
async function discoverMakeInterface() {
  const agent = new RealFigmaMakeAgent();
  
  const password = 'YOUR_PASSWORD_HERE'; // Replace with your password
  
  console.log('🔍 Discovery mode - will find and document Make interface');
  console.log('⚠️  Make sure to replace YOUR_PASSWORD_HERE with your actual password');
  
  await agent.start(password);
  
  console.log('🎯 Discovery complete! Check these files:');
  console.log('   - figma-team-workspace.png');
  console.log('   - figma-design-mode.png'); 
  console.log('   - figma-make-interface-found.png');
  console.log('   - figma-make-real-findings.json');
  
  // Keep browser open for manual inspection
  console.log('💡 Browser kept open for manual inspection. Press Ctrl+C to close.');
}

export { RealFigmaMakeAgent, useFigmaMakeAgent, discoverMakeInterface };

// Uncomment to run discovery mode:
// discoverMakeInterface();