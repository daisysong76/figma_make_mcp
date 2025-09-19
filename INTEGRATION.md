# Integration

## MCP servers

### Figma Make server
Command:
```
node mcp/figma-make-mcp-server.js
```
Env:
- FIGMA_PASSWORD (for figma-make.login)
- STORAGE_KEY (encrypts storageState.json)

Tools:
- figma-make.login(headless?, storagePath?)
- figma-make.navigateToTeam(storagePath?, headless?)
- figma-make.findMakeFeatures(storagePath?, headless?)
- figma-make.createDesign(prompt, storagePath?, headless?)

### Amplitude server
Command:
```
node mcp/amplitude-mcp-server.js
```
Env:
- AMPLITUDE_API_KEY (required)
- AMPLITUDE_SERVER_ZONE (US default or EU)

Tools:
- amplitude.ingestEvent({...})

## CLI install (optional)
```
npm i -g ./
figma-make-mcp
amplitude-mcp
```

## Plugin
Build and load `figma-plugin/` into Figma.
```
npm run plugin:build
```
Open via Plugins -> Development -> Figma Make Bridge.
