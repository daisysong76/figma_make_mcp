import { RealFigmaMakeAgent } from './figma-make-agent.js';

async function main() {
  console.log('🤖 Figma Make Agent');
  const password = process.env.FIGMA_PASSWORD;
  if (!password) {
    console.error('FIGMA_PASSWORD env var is required to run non-interactively.');
    console.error('Example: FIGMA_PASSWORD=yourpass node run-figma-make.js');
    process.exit(1);
  }

  const agent = new RealFigmaMakeAgent();
  try {
    console.log('🚀 Starting agent...');
    const ok = await agent.start(password);
    if (!ok) {
      console.error('❌ Agent failed to start');
      process.exit(1);
    }
    console.log('✅ Agent finished initial flow.');
  } catch (err) {
    console.error('❌ Run failed:', err?.message || err);
    process.exit(1);
  } finally {
    await agent.close();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});



