figma.on('run', () => {
  figma.ui.show();
});

figma.ui.onmessage = async (msg) => {
  if (msg.type === 'stage-plan') {
    try {
      const plan = msg.plan as any;
      const page = figma.currentPage;
      const nodes: SceneNode[] = [];

      for (const screen of plan.screens || []) {
        const frame = figma.createFrame();
        frame.name = screen.name || 'Screen';
        frame.resizeWithoutConstraints(screen.width || 375, screen.height || 812);
        frame.x = screen.x || 0;
        frame.y = screen.y || 0;
        page.appendChild(frame);
        nodes.push(frame);
      }

      figma.viewport.scrollAndZoomIntoView(nodes);
      figma.ui.postMessage({ type: 'stage-result', ok: true, count: nodes.length });
    } catch (e) {
      figma.ui.postMessage({ type: 'stage-result', ok: false, error: String(e) });
    }
  }

  if (msg.type === 'export-summary') {
    try {
      const selection = figma.currentPage.selection;
      const summary = selection.map((n) => ({ id: n.id, name: n.name, type: n.type }));
      figma.ui.postMessage({ type: 'export-result', ok: true, summary });
    } catch (e) {
      figma.ui.postMessage({ type: 'export-result', ok: false, error: String(e) });
    }
  }
};
