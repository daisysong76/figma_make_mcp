Here’s the pragmatic, “industry-grade” answer:

# What’s considered state-of-the-art

1. **Plugin-centric creation (inside Figma) + human-triggered Make**

   * Use a **small Figma Plugin** to stage frames, variables (tokens), components, and references from an agent-emitted **Design Plan JSON**.
   * A **human clicks “Run in Make”** (since Make has no API/MCP).
   * Post-generation, the plugin (and/or Dev Mode MCP for normal Figma files) reads the result tree for scoring/iteration.
   * ✔️ Stable, ToS-friendly, auditable, works under any customer SSO/2FA because it runs **within an already authenticated editor session**.

2. **Attach to authenticated sessions, not passwords**

   * Rely on **customer SSO (Okta/Azure/Google)** and **session reuse** (e.g., Playwright `storageState`) for demos/internal runs.
   * Do **not** automate Google push-2FA; keep a **human-in-the-loop** for auth, or use organization-approved flows (service identities for APIs, when available).

3. **Dev Mode MCP (where applicable) for read-only intelligence**

   * Use MCP to let agents **understand** existing design structure (variables/components/props) and propose edits, even though Make itself has no MCP.

# What to avoid (and why)

* **Full UI driving of the Make panel** (Playwright clicking around): brittle, breaks with selector drift, risky vs ToS; blocked by SSO/2FA in customer orgs.
* **Storing passwords/OTP seeds to bypass 2FA**: poor security posture; customers won’t allow it.

# Reference architecture (production-ready)

* **Agent layer**: emits **Design Plan JSON** (screens, components, tokens, copy variants, flows).
* **Bridge Plugin** (≤400 LOC):

  * Imports plan → builds frames/components/variables via Plugin API
  * Adds proto links, naming conventions
  * After a human runs **Make**, reads back node tree, returns a compact “diff/metrics” payload to the agent
* **Security**:

  * No credentials in code; **no OTP handling**; respect customer SSO/2FA
  * All actions occur **inside** the editor session under the user’s identity (full audit trail)
* **Ops**:

  * Webhooks/REST for thumbnails + notifications
  * Versioned plans and “apply/rollback” via plugin

# Quick chooser

* **Demos/PoCs**: Plugin staging + human-click Make; or bypass Make and generate directly via Plugin API.
* **Customer deployments**: Same plugin approach with **their** SSO; agent proposes → plugin applies → human triggers Make.
* **Internal experiments**: UI automation is fine as a sandbox tool, not as a deliverable.

**Bottom line:**
The **plugin-staging + human-triggered Make** loop—running inside an authenticated Figma session—is the current industry-level, scalable, and policy-friendly way. It’s reliable, minimizes auth risk, and aligns with how enterprises expect AI to operate in design tools today.
