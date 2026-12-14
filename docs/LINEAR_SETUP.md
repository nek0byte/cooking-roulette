# Linear Workspace & MCP Integration Guide

This guide outlines how to set up the Linear workspace for Cooking Roulette and connect it via MCP (Model Context Protocol).

## 1. Linear Workspace Setup

### Team Setup
- **Team Name**: Cooking Roulette
- **Team Identifier (Key)**: `CR`
- **Cycle Duration**: 2 Weeks (Starts Monday)
- **Auto-archive completed issues**: 2 weeks

### Issue Workflow States
1. **Triage**: Inbound feedback and unreviewed tasks.
2. **Backlog**: Backlogged items planned for future cycles.
3. **Todo**: Committed work scheduled in the active sprint cycle.
4. **In Progress**: Actively being worked on (branch created).
5. **In Review**: Pull Request open in GitHub, automated CI running.
6. **Done**: Pull Request merged into `main`.
7. **Canceled**: Invalid or abandoned tasks.

### Taxonomy Labels
- **Layer**: `scope/auth`, `scope/catalog`, `scope/roulette`, `scope/db`, `scope/ui`, `scope/ci`
- **Type**: `type/feature`, `type/bug`, `type/refactor`, `type/chore`
- **Priority**: `P0-Blocker`, `P1-High`, `P2-Medium`, `P3-Low`

### GitHub Integration
In Linear -> Settings -> Integrations -> GitHub:
1. Connect repository `nek0byte/cooking-roulette`.
2. Configure automations:
   - Branch `feat/cr-12-wheel-animation` -> moves issue to **In Progress**.
   - PR opened linking `CR-12` -> moves issue to **In Review**.
   - PR merged into `main` -> moves issue to **Done**.

---

## 2. Linear MCP Server Configuration

To allow Hermes / AI agents to query and update Linear issues directly:

### Step 1: Obtain a Linear Personal API Key
1. Open Linear -> Settings -> My Account -> Security & Access -> Personal API keys.
2. Create key labeled `hermes-agent-integration`.
3. Copy the token (`lin_api_...`).

### Step 2: Configure Hermes MCP
Run in terminal:
```bash
hermes mcp add linear -- npm -y @modelcontextprotocol/server-linear
```
Or add the environment variable `LINEAR_API_KEY` in `~/.hermes/.env`:
```bash
LINEAR_API_KEY=lin_api_...
```
