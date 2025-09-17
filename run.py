// run-figma-make.js
// Easy script to run the Figma Make agent

import { RealFigmaMakeAgent } from './figma-make-agent.js';
import readline from 'readline';

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

function askQuestion(question) {
  return new Promise((resolve) => {
    rl.question(question, resolve);
  });
}

async function main() {
  console.log('🤖 Figma Make Agent for daisysxm76@gmail.com');
  console.log('===============================================\n');
  
  // Get password securely
  const password = await askQuestion('Enter your Figma password: ');
  
  const agent = new RealFigmaMakeAgent();
  
  try {
    console.log('\n🚀 Starting agent...');
    const success = await agent.start(password);
    
    if (!success) {
      console.log('❌ Failed to start agent');
      return;
    }
    
    console.log('\n✅ Agent ready! Now you can:');
    console.log('1. Let it discover the Make interface');
    console.log('2. Create designs with AI prompts\n');
    
    while (true) {
      const action = await askQuestion('What would you like to do? (discover/create/quit): ');
      
      if (action.toLowerCase() === 'quit' || action.toLowerCase() === 'q') {
        break;
      }
      
      if (action.toLowerCase() === 'discover' || action.toLowerCase() === 'd') {
        console.log('\n🔍 Discovering Make interface...');
        await agent.findMakeFeatures();
        console.log('✅ Discovery complete! Check the generated files.');
        continue;
      }
      
      if (action.toLowerCase() === 'create' || action.toLowerCase() === 'c') {
        const prompt = await askQuestion('\nEnter your design prompt: ');
        
        console.log('\n🎨 Creating design...');
        try {
          await agent.createDesign(prompt);
          console.log('✅ Design creation completed!');
        } catch (error) {
          console.log('❌ Design creation failed:', error.message);
        }
        continue;
      }
      
      console.log('Please enter "discover", "create", or "quit"');
    }
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await agent.close();
    rl.close();
  }
}

// Predefined prompts you can try
const samplePrompts = [
  'Create a modern login screen for a mobile app with email and password fields',
  'Design a dashboard for a project management app with task cards and progress tracking',
  'Create a landing page for a SaaS product with hero section, features, and pricing',
  'Design a food delivery app home screen with restaurant categories and search',
  'Create a social media profile page with posts, followers, and activity feed'
];

console.log('\n💡 Sample prompts you can try:');
samplePrompts.forEach((prompt, i) => {
  console.log(`${i + 1}. ${prompt}`);
});
console.log('');

main().catch(console.error);