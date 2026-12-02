## User-authorized agent transcript horizontal insets (2026-12-02)

- Keep the agent graph aligned with the tab track's 4px pane inset. The lower agent transcript restores the standard 16px workbench content boundary: add horizontal padding of `calc(var(--workbench-inset) - var(--space-1))` inside the existing pane. Preserve vertical spacing, message widths, 4px capsule-to-bubble gap and shared bubble padding. This supersedes the 4px content boundary for the transcript only.

## User-authorized full-height workbench sidebar (2026-12-01)

- The workbench is a regular right sidebar flush to the top, bottom and right edge of the conversation layout. Remove the outer card border, radius, shadow and 4px exterior gutters. Preserve content cards and tab-specific interior spacing.
- Use one full-height 1px divider on its left as the existing draggable separator, with the shared invisible hit-area expansion and full-line hover/focus/drag feedback. Grid geometry and resize calculations both use `--workbench-divider-width`. Preserve width limits, persistence, keyboard/Escape/double-click behavior, tabs and independent collapse; align the collapsed reopen control to the new inset-free header.

## User-authorized matching workbench tab sizes (2026-12-01)

- Agent and result tab buttons share the existing 28px compact-control height (`--control-compact`), border-box and vertical centering. Header avatar circles use a 20px box matching the label line height, with existing 16px glyphs and running rims retained. Keep 14px/20px typography and content-sized label widths; do not shrink graph or message avatars. This supersedes the 32px button height.
- Align the pinned entry and result track from the same top edge with one shared 4px vertical inset. Do not independently center these containers in the header; scrollbar space must not shift one row relative to the other. Keep button content vertically centered.
- The header is exactly 37px (28px button + 4px above/below + 1px divider), superseding 41px. Header, track and collapsed/reopen control positioning consume the same component height tokens. Hide only the result navigation's scrollbar, retaining wheel/trackpad/keyboard and automatic tab reveal, so overflow never adds a blank bottom strip.

## User-authorized agent tab spacing (2026-12-01)

- Only the active agent tab uses the tab track's 4px outer inset; other workbench pages retain the standard 16px inset. Agent sender capsules sit 4px above their bubbles. Both request and reply bubbles reuse the main chat user bubble's 8px vertical / 12px horizontal padding. Preserve main chat spacing, agent surfaces and widths. Request-to-reply spacing remains 16px within one call; reply-to-next-request spacing remains 32px between calls. This supersedes earlier shared 16px pane padding and 8px capsule-gap rules for the agent tab only.

## User-authorized removal of the composer agent card (2026-12-01)

- Do not mount the duplicate agent diagram or its toggle above the conversation composer. Keep the diagram and scoped transcript in the workbench agent tab, with live avatar status in the tab header. Collapsing the workbench leaves a compact composer; reopening uses the existing workbench control. Return keyboard focus to the selected workbench tab, never a removed composer control. This supersedes prior composer-diagram and composer-entry requirements.

## User-authorized default agent workspace (2026-12-01)

- Every new conversation opens its workbench with the permanent agent tab selected. Empty workbenches show only this tab; result/preview tabs appear only when their content exists. Preserve subsequent user selection, collapse and width across reloads. This supersedes empty result-tab placeholders and the closed-by-default empty workbench.
- Header avatar rims follow the currently executing child-agent delegations, including ordinary and autonomous turns. Only invoked agents rotate; their glyphs stay stationary. Preserve completion, independent colors, reduced motion, visibility pausing and per-turn transcript scope.

## User-authorized compact workbench tab typography (2026-12-01)

- Workbench result tabs and the pinned agent tab reuse the existing caption role: 14px/20px, weight 400 at supported desktop widths. Map them explicitly in `assets/codex-typography.css`; exclude them from the general control role. This supersedes the earlier platform-wide 16px/20px control mapping for workbench tabs only. Preserve all other controls and geometry.

## User-authorized integrated agent tab (2026-12-01)

- “智能体” is a permanent first tab in the workbench's shared tablist. Its graph and per-turn dialogue occupy the ordinary content pane below the persistent tab bar, with the same padding and one outer workbench card. Remove the covering overlay and its graph-close control. Switching to result/preview tabs preserves agent scope, scroll and execution; switching back restores them. Keep the pinned divider, live avatars, native keyboard tab navigation, independent workbench collapse/width, and 150ms stationary entry fade for pointer selection only. Composer/process entries select this same tab and reopen the workbench as needed. Migrate old expanded sessions to the agent tab once. This supersedes all earlier overlay/disclosure rules.

## User-authorized live agent avatars (2026-12-01)

- Name the pinned workbench entry “智能体”. Each of its three existing overlapping identity avatars follows the live call state independently. Running avatars show an identity-colored rotating border using the existing 700ms linear spinner; glyphs remain stationary and dimensions unchanged. Idle/queued/done remain static. Pause outside the viewport, while covered/collapsed, and when the document is hidden; reduced motion shows a static rim. Announce the running agent names in the entry's accessible label. Preserve per-turn dialogue scope and disclosure behavior. This supersedes the longer pinned-entry label below.

## User-authorized pinned agent entry (2026-12-01)

- Put a permanent “智能体交互” entry first in the workbench header, using the existing three overlapping child-agent avatars and shared tab typography/states. Keep it outside the horizontal result-tab scroller, separated by a neutral vertical divider, with no close action. It opens the existing agent dialogue and preserves the currently selected turn, result tabs, widths and disclosure animation. Return focus to this entry when closing a dialogue opened from it; keep existing composer and process entry behavior.

## User-authorized six material categories and palette (2026-12-01)

- Keep the six hue identities light and fresh: near-white pastel fronts (10–22% category color), lighter tops (6–14%) and gently tinted sides (30–48%). The homepage uses the same 22% face / 48% side endpoints. Preserve full default opacity and existing geometry, outlines, shadows and hover interaction; do not restore the previous dense fills.
- Material layers have exactly six product categories: 金属电极, 电子传输层, 钙钛矿吸光层, 空穴传输层, 透明电极, 其他. `assets/layer-types.js` owns canonical names, legacy aliases and missing-role inference. Explicit unrecognized roles, including interface treatments, map to 其他; retain their original role as source metadata. SAM is not a seventh category. Keep thickness and physical layer identity independent of category.
- `assets/layer-colors.css` owns the six-color domain palette: muted gold, blue, warm red, green, pale cyan and gray-violet respectively. These are a product convention inspired by scientific schematics, not a universal academic standard or literal film appearance. Workbench and homepage consume the same category tokens; never assign colors by layer index, material name or application success/error colors. Preserve cuboid geometry, native typography, default 8px / hover 16px gaps, spotlight and stationary inspector behavior. Labels must maintain at least 4.5:1 contrast on the darkest front-face gradient stop. Historical layers without a stored color remain valid; stale stored colors must not control rendering.
- Validate with `scripts/check-layer-colors.cjs`, `scripts/check-interface-workbench.cjs`, `scripts/check-recipe-confirmation.cjs` and `scripts/check-design.cjs`. This supersedes previous shared transport colors, amber absorber coloring and separate interface-layer category names.

## User-authorized per-turn agent dialogue (2026-12-01)

- Treat each main question and answer as the dialogue scope. Clicking any child-agent capsule in its process card opens the complete ordered dialogue for all participating agents from that turn. Never filter by the clicked agent or append other turns. The secondary request/reply entries use the same turn scope.
- Use the process message's explicit call sequences or request associations; keep separate material-analysis turns isolated. Pending capsules are disabled, started calls can show incoming replies, and later progress must not replace a historical selection. Persist the chosen turn per session, preserving independent chat state and keyboard/close/reopen behavior. Keep overview graph nodes display-only and retain existing graph, typography, layout and disclosure motion. This supersedes the earlier all-history transcript and display-only process-capsule rules.
- Verify with `scripts/check-subagent-turns.cjs` at desktop widths >=1920px, including multiple agents/calls per turn, historical/live updates, material-analysis isolation, reload, chat switching and keyboard activation.

## User-authorized V2 node grouping (2026-11-30)

- Keep the agent capsule-to-description gap at 2px and the gap from each description to the next capsule at 8px, including short desktop windows. Preserve the centered two-column graph, card dimensions and 8px inter-card/entry gaps.

## User-authorized shared recipe button variant (2026-11-30)

- Whole-recipe adoption buttons reuse the existing `.btn.btn-ghost.btn-sm` platform variant: neutral surface, primary text, and the shared tinted hover surface with primary border. Preserve centered placement, compact dimensions, the corresponding card border feedback, shared keyboard/disabled states and the confirmed checkmark. This supersedes the earlier solid-primary adoption-button requirement; material-analysis actions retain their current variant. Do not add local button skin overrides.

## User-authorized V2 diagram refinements (2026-11-30)

- Agent descriptions must use affirmative statements, never questions. Express their individual roles naturally; do not force parallel noun phrases or a repeated “X与Y” formula for compactness.
- Match the gap between introduction cards to the 8px case-to-input gap. Put every agent description below its own node; keep text concise and secondary. Enlarge the device illustration, increase its layer-plane tilt and weaken the gray leader. Explicitly accommodate smaller desktop windows (including 990px), superseding the 1920px-only test scope for V2. Keep centered passive card contents, single corner titles, pure page background and bottom composer.

## User-authorized centered recipe actions (2026-11-30)

- Center each adoption button and the confirmed checkmark horizontally below its own recipe card. Keep the existing 8px card-to-action gap, card and control dimensions, border feedback and confirmation behavior. This supersedes earlier right-aligned recipe actions.

## User-authorized centered V2 card contents (2026-11-30)

- Each introduction card has one upper-left title only, without a second explanatory line. Center the tight illustration-and-description group against the entire card independently of the title. Keep titles clear of the content, card heights compact, the plain V1 canvas and the bottom input. Use 12px/20px muted supporting descriptions while retaining 14px identity/layer labels and readable contrast. This supersedes title-occupied content centering and 14px supporting descriptions.

## User-authorized stationary material information (2026-11-30)

- Selecting a material layer updates its existing information card in place. Remove the 4px entrance translation; only the existing subtle opacity feedback may remain. Do not animate the card's position, size or scale. Preserve content-aware fitting, silhouette alignment, layer hover/selection, keyboard and reduced-motion behavior. This supersedes earlier information-card translation requirements.

## User-authorized demo recipe-selection output (2026-11-30)

- The simulated device-design reply that presents whole-recipe choices ends with the selector; do not append generated document cards to that reply, including after confirmation, reload or in saved demo histories. Keep input attachments, underlying research data and later report delivery unchanged. Apply the rule only to demo recipe-selection messages.

## User-authorized recipe-card border feedback (2026-11-30)

- In the whole-recipe selector, hovering the corresponding adoption button or focusing it by keyboard gives only that candidate's information card a primary-color border. Confirmed candidates retain the primary border through rerenders, reloads and session switches, using the existing adopted state. Other cards keep their neutral borders. Preserve border width, dimensions, backgrounds, typography, action placement and confirmation behavior. This supersedes the neutral selected-card appearance below.

## User-authorized V2 card surfaces (2026-11-30)

- Keep both introduction modules as visibly bounded cards. Keep the page canvas exactly as plain as V1; design variation belongs inside the cards and layout. Use subtle tinted card fills, compact height and the wider shared introduction canvas. This supersedes the open-section/no-card-surface rule below.

## User-authorized open V2 introduction (2026-11-30)

- Make the product introduction shallower and give it more surrounding whitespace. The introduction may be wider than the input: use a centered 1040px canvas and retain the bottom-pinned 720px composer. Remove white panel backgrounds and use open sections with subtle separation. Keep the introduction passive; remove visible illustration/thickness-disclaimer copy. This supersedes earlier equal-width and card-surface rules.

## User-authorized conversation file-card spacing (2026-11-30)

- Pending attachments, sent files, historical references and generated outputs keep the single `PVKFiles.card` body, 192px standard width, existing icon size, text roles, previews and corner removal action. Resource-library rows are excluded.
- The user's latest correction keeps cards compact with a 192px standard width and the original 4px vertical / 8px horizontal padding. Height must come from padding + two text rows + borders, without a fixed/minimum height: 4 + 20 + 20 + 4 + 2 = 50px at the current text scale. The text rows have no additional gap; their line height already supplies leading. Do not enlarge cards to align spacing. Keep 8px between cards and between the file group and its related text, counted once, and an 8px icon-to-text gap. Reuse shared spacing tokens and the table/caption font roles; no legacy 26/28px shell line boxes or strip bottom padding. This supersedes the proposed 4px text-row gap, 64px and 56px minimum heights and 8px / 12px padding, as well as earlier frozen shell typography requirements.
- Verify at widths >=1920px with variable heights, including short windows, long filenames, horizontal overflow, pending/sent/generated parity, preview and removal/persistence.

## User-authorized V2 product introduction (2026-11-30)

- Retain the bottom-pinned input and the case row immediately above it. Reserve the upper canvas for product introduction. The introduction is passive: no buttons, pause controls, hover actions or execution states.
- Refine hierarchy, copy, colors, spacing and motion; replace former compact 12px/210px card restrictions. Use 14px/20px supporting copy, 16px/24px module headings, and platform body text for cases. Keep 720px alignment, 8px case-to-input gap and shared composer/case state. Test widths at least 1920px with unrestricted heights.
- Present one brief, non-looping introductory sequence, settle within five seconds, honor reduced motion and stop on input/offscreen/background. Keep labels visible and use readable neutral text with color as secondary emphasis.

## User-authorized stationary agent disclosure (2026-11-30)

- Replace the diagonal shared-element transfer with a stationary 150ms opacity transition using the existing state duration token and standard ease-out curve. Composer graph and right overlay stay in their own layout slots; do not create a flying clone, translate or scale either card. Retain the composer slot until its fade finishes. Establish the overlay backdrop before fading in its graph/transcript; reverse on close. Sample current opacities when interrupted. Preserve card geometry, live execution motion, workbench widths, scroll, focus, keyboard/reduced-motion immediate behavior and lifecycle cleanup. This supersedes all earlier graph-transfer requirements below.

## User-authorized upper-half V1 branding (2026-11-30)

- Position the V1 input's top edge at 50% of the viewport height. Center the combined institutional logos and platform title as one brand group within the upper half (its center at 25% of viewport height). Cases follow below with the existing 8px gap. This supersedes sidebar-top alignment and centering the input's own midpoint. Preserve 720px widths, equal-height logos, typography, drafts and V2 paging.

## User-authorized homepage consistency (2026-11-30)

- Use 8px for V1 input-to-case spacing and case text-to-arrow spacing. Case text in both homepages consumes the platform prose/input color token, while input placeholders retain their muted role. V1 institutional logos preserve natural aspect ratios at equal height and align their outer edges to the 720px input; spacing around the divider may adapt.

## User-authorized V1 homepage positioning (2026-11-30)

- V1 brand group shares the input's 720px width and starts at the sidebar new-conversation button's top edge. Treat the input and case row as one entry group, while centering the input surface itself in the main viewport. Cases follow below without shifting that center. At short heights or with tall attachments, avoid brand overlap and allow inner scrolling. Preserve V2, shared input/case DOM, drafts, attachments and paging.

## User-authorized homepage spacing alignment (2026-11-30)

- Both homepages' case buttons use the composer's 8px vertical and 12px horizontal padding, preserving typography and pill shape. This supersedes V2's fixed 28px case height. V1's composer is centered and capped at 720px to match V2; preserve the existing branding width.

## User-authorized default V1 homepage (2026-11-30)

- Bare URLs open the original V1 homepage (`#home`). Keep explicit `#home-v2` and legacy `#intro` routes opening V2, and preserve two-way page switching. This supersedes the earlier bare-URL V2 default.

## User-authorized centered expanded route group (2026-11-30)

- Keep the expanded graph card's adaptive height, but cap its centered node group at three 28px capsules plus two 24px gaps (132px total). Short cards compact gaps toward 8px; extra card height becomes balanced top/bottom whitespace, never larger inter-node gaps. Apply the same geometry to the transient transfer copy and preserve connector endpoints. This supersedes filling the expanded card height with its child nodes.

## User-authorized prose, conversation menu and empty tabs (2026-11-30)

- Main answer prose renders agent names as ordinary text, without identity capsules. Keep capsules in execution diagrams, process UI and sender headers. Conversation action menu uses regular caption typography and secondary neutral text, retaining the semantic delete color.
- When an empty workbench is visible, show the existing device/composition tabs with centered “暂无器件结构” / “暂无组分分析” text. These empty tabs have no close actions and create no result records; remember their selection separately. Actual results and previews replace them and retain their own controls. Preserve independent workbench collapse preferences. This supersedes the previous blank empty-pane/no-tab state.

## User-authorized search, resource metadata and route spacing (2026-11-30)

- Sidebar search reads “搜索”; search result titles share the input's complete font role. Resource section headings show available session update/creation time at the right edge; legacy chat IDs can supply creation timestamps, while unknown historical timestamps remain explicitly unrecorded.
- Keep composer graph cards 118px tall and capsules 28px tall. Expand the horizontal connector gap from 24px to at most 160px as card width allows. The expanded overlay graph may use 20% of its enclosing card height, bounded by 118px and 226px including borders, with vertically distributed children and a flexible transcript below. This supersedes the earlier identical fixed graph-height rule. Transfer surfaces resize in both axes; capsules only translate and connectors remain attached throughout reversal.

## User-authorized V2 homepage refinement (2026-11-30)

- V2's shared card/input width is capped at 720px. Expand the horizontal agent graph across its available card width while preserving 12px identity/description text and 28px capsules. Case buttons use the same 12px/20px text role, 28px height and compact icon geometry; V1 remains unchanged.
- Keep the five photovoltaic slabs in a compact stack rather than spaced to match label rows. Show exactly one neutral gray SVG leader from the currently emphasized slab to its matching layer name, advancing with the existing five-second sequence. Recompute endpoints on resize; pause autoplay offscreen, in the background and under reduced motion. Keep names visible, preserve original slab geometry and do not imply physical thickness scale. This supersedes the earlier 800px cap and one-row-per-layer diagram placement for V2.

## User-authorized empty workbench and bounded composer mask (2026-11-27)

- Empty workbenches default to closed, including legacy sessions that were opened by the old default. Allow explicit reopening of an empty workbench and persist that choice separately from the automatic default. Actual results can open a default-closed workbench; respect explicit manual collapse. Keep agent disclosure independent. Bound the composer graph-to-input mask to its own input column (`width: 100%`); do not use viewport-wide masks or ancestor clipping to hide mask overflow. Verify at small desktop widths as explicitly requested, plus >=1920px.

## User-authorized workbench disclosure (2026-11-27)

- Restore explicit workbench collapse/reopen. Use the shared compact icon button in the workbench header and a matching right-side-panel reopen icon at the conversation top-right. Keep both buttons at identical viewport coordinates: the collapsed entry matches the open header control’s outer inset, border and vertical centering, with no movement on either toggle. Default new sessions to open; persist the user's per-session open preference without progress updates reopening it. Hide the right host and splitter and let conversation occupy the freed space when collapsed. Preserve results, tabs, scroll and saved width. Explicit result/preview actions may reopen the workbench. Agent expansion may temporarily reveal the right host; closing it restores the workbench preference. Keep the enclosing agent card, 4px insets and transfer behavior. This supersedes older always-visible/no-collapse requirements.

# Shared REE design system

## User-authorized compact-window V2 redesign (2026-11-27)

- Keep V2 introduction cards compact (about 210px or less at the supported desktop test sizes). Center each diagram group horizontally and vertically in the area below its top-left label. Those two labels use the same 12px/20px regular auxiliary text styling and muted foreground as descriptions. Remove photovoltaic explanatory sentences, retaining only the five ordered layer names beside the diagram; preserve all agent descriptions. This supersedes the earlier module-heading and photovoltaic-description rules below.

- The combined introduction-card row must match the actual input surface width and align with both of its edges, capped at 800px. This supersedes the earlier wider 1120px presentation row; keep the contents compact within the shared width at small and large viewports.

- V2 uses a fixed compact introduction scale: 12px/20px regular names/descriptions, 14px/20px medium module headings, 28px capsules with 14px icons, and matching compact insets. These roles live in codex-typography.css and do not grow at the large-screen breakpoint. Remove the two institution logo groups from V2 only; retain its centered platform name and V1 branding. This supersedes the earlier 32px capsule and responsive-caption sizing here.

- Prioritize small desktop windows (around 990×600 and 1280×720) for V2, then validate larger displays; this explicitly supersedes the 1920px-only preference for this homepage redesign. Keep V1, sidebar interactions, shared cases/composer and page-turn behavior intact. Reuse 32px identity-only capsules with 16px icons and the small caption font role; use a compact horizontal one-to-three graph, permanently visible left-aligned descriptions, and five permanent layer explanations beside an exploded diagram, with each layer aligned to its description. Keep type values in codex-typography.css and adapt spacing rather than scaling whole components. Use equal-width cards at viewport widths up to 1100px and 3:2 above that, with a centered bottom input and overflow reading available at very short heights.

## User-authorized horizontal V2 agent introduction (2026-11-27)

- V2's introduction graph places the central agent on the left and three child agents in a right-hand vertical column, with the coordinator aligned to the middle child. Connect each capsule's right/left center using the existing neutral curves and transmission animation. All four agents have one concise, natural sentence below their capsule, aligned to its left edge and permanently visible. Do not impose equal phrase lengths or hide the central description. Preserve identity-only capsules without execution status, autoplay cleanup, card widths, shared composer/cases and whole-screen scrolling.
- The adjacent photovoltaic structure follows the same permanent-description pattern: each of the five layer names has a concise explanatory sentence directly below it, aligned left. Remove the cycling bottom caption; automatic layer emphasis continues without hiding any explanation. Keep the five ordered rows beside the original diagram and preserve the card width and compact height.

## User-authorized single-row material labels (2026-11-27)

- All structure layers use one baseline-aligned label row: material left, function right, with an 8px minimum gap and function column capped at 45%. Center the layer number alongside the row. Apply the same label layout to normal and thin layers at every fitting scale; keep native product typography, ellipsis, accessible full names, cuboid geometry and existing 8px/16px default/hover front-face gaps. This supersedes the earlier two-line normal labels and compact-only inline labels.

## User-authorized material heading alignment (2026-11-27)

- Keep material name and function in two columns on the same first baseline. The heading uses `minmax(0, 1fr) fit-content(45%)`, never a wrapping flex row or an 8em title basis. Long names and functions wrap within their own columns without moving the entire function below the title. Render the function as an ordinary text block with the existing inline green marker so multi-line flex baselines do not shift. Preserve title/function typography, card dimensions, shared actions and content-aware fitting.

## User-authorized native selection colors (2026-11-27)

- Text selection and native form-control accents use operating-system colors, independent of the application primary color. Override shared `::selection` with `Highlight` / `HighlightText` and restore native `accent-color: auto` in the business stylesheet. Do not recolor browser text selection, checkboxes, radio buttons or range sliders with the brand. Application buttons, links and accessible focus indicators retain their existing theme roles. This supersedes the older instruction extending primary color to native selection feedback; shared REE assets remain read-only.

## User-authorized enclosing agent conversation card (2026-11-27)

- When expanded, hide the composer graph and show the same compact graph above the full transcript, inside one full-height enclosing card whose border, background, radius and shadow extend to the top behind the graph. Keep a 4px inner inset on every edge of the enclosing card, with the compact graph as the top inset surface and a 4px internal section gap; the transcript has no independent border, radius or shadow. Remove the standalone header. The graph's collapse control closes the overlay; restore the composer graph and focus on close. The graph stays 118px high with 28px capsules, unchanged typography/icons and horizontal 1-to-3 layout. Both instances share the factory, renderer and call state. The lower card fills the remaining height and scrolls independently. Keep the enclosing card at the workbench bounds with its own opaque background through the gap, and preserve reduced motion, focus, state and workbench content. Pointer disclosure uses a 200ms shared-element transfer: the graph moves right/up from the composer into the full-width top card on expand and returns left/down on collapse. Only the transient surface scales horizontally; nodes, icons and text translate without scaling. Wires follow the endpoints, while the transcript fades in place. Sample the current visual position on reversal; clean up on finish, resize, session change, backgrounding and reduced-motion changes. Keyboard disclosure stays immediate. This replaces the old whole-overlay slide. Validate transfer endpoints, unscaled capsules, wires and interruption with `scripts/check-agent-transfer.cjs`. This supersedes earlier one-graph and header requirements.

## User-authorized conversation composer bottom spacing (2026-11-27)

- Keep the conversation input shell 8px (`--space-2`) above the page bottom. Retain the 4px demonstration-to-input gap and existing input inner padding. The dock background cover follows the 8px bottom inset. Mask the 4px graph-to-input gap with the same page background, including adjacent corner cutouts; keep the mask behind both cards and non-interactive.

## User-authorized composer-only graph and workbench overlay (2026-11-27)

- The input-composer graph is now the only conversation execution demonstration. Remove the upper-right graph DOM, its overview dock, independent agent splitter/width management and proportional graph-height allocation. Keep its existing 118px card, 28px capsules, 14px status ring/check, typography, spacing and execution lifecycle. The result workbench fills the right column height minus 4px top/bottom insets in every conversation.
- Opening the composer graph control slides an opaque agent conversation card from the right over the workbench, matching its exact bounds, border, radius and shadow. Do not resize/reflow the conversation or workbench, and never add an execution graph above this transcript. Reuse the existing merged message stream, ordering, incremental updates, scroll and per-session expansion persistence. Preserve the covered workbench DOM, selection, dimensions and scroll; make it inert while covered. A header close button, the composer toggle and Escape close the overlay; focus enters the close button and returns to the composer toggle.
- Use an interruptible transform-only 200ms slide with the existing motion/easing roles; keyboard and reduced-motion changes are immediate. Validate at widths >=1920px with adaptive heights using scripts/check-composer-agent.cjs, scripts/check-agent-overlay.cjs and the workbench placeholder regression. This section supersedes the older dual-graph, independent-agent-column and proportional-graph-height requirements below.

## User-authorized additional composer agent demonstration (2026-11-27)

- Keep the existing workbench demonstration and add a second presentation immediately above the conversation input shell, within the same composer chat column. Match its exact width and use the same 4px (`--space-1`) gap as the right-hand cards. The demonstration is an independent card using the same full corner radius, four-sided border, background and shadow as the upper-right demonstration; preserve the input shell's own complete corners. This supersedes the joined surface, zero gap and removed bottom border/shadow. The composer variant uses left-to-right routing: coordinator on the left, three children stacked on the right with 8px gaps, coordinator aligned with the middle child, 24–48px adaptive horizontal separation, and right-edge-to-left-edge connectors. Use the composer-only compact geometry: 28px capsule height matching the composer toolbar controls, 8px vertical graph insets and unchanged 8px child gaps, for a 116px graph and 118px bordered card. This supersedes its earlier 32px/40px capsules and 130px/162px card heights only for this variant. Align horizontal content insets with the input at 12px from the outer edge, using 11px graph padding plus the 1px card border. Match the disclosure control to the input toolbar at 28px square and align its right edge to the same 12px inset; consume the inherited composer toolbar size token. Preserve capsule width (80px + 5ic), 14px/20px large label typography, 20px identity icons and left-aligned text. Composer status graphics follow the font size (1em, 14px large), not the 20px line height, and remain centered. Replace the composer running dots with the shared loading ring (spin-rot, 700ms linear), tinted by agent identity; done retains the check and idle/queued reserve the empty status slot. Use the same route state and visibility/reduced-motion lifecycle to run or pause motion; reduced motion shows a static ring. The original workbench retains its dots and status sizing. Use 28px icon columns so icon centers remain 14px from the ends at the semicircle/rectangle junctions; vertically center the 20px label and identity icons with 4px clearance and retain a 4px icon-to-text gap. The upper-right variant retains vertical routing. Preserve input padding, font, drafts, attachments, send behavior and multiline sizing; the existing measured composer reserve must include this addition so the last chat content remains reachable.
- Reuse `PVKAgentRoute.create` and the shared capsule/connector/state styles, with only the composer geometry exception above. Feed both renderers the same call snapshot. Create both toggle buttons through one shared factory and use the same `setMode`, expanded state, transcript DOM, keyboard Escape, persistence and movement logic; do not create a second transcript or execution state. The input presentation remains available while the shared right-hand transcript is expanded. Keep IDs unique, focus on the invoking toggle, and hide with the conversation on home routes. Validate alignment, lifecycle, live states, draft/height behavior, both controls, resize and wire endpoints with `scripts/check-composer-agent.cjs`.

## User-authorized merged material card and shared action (2026-11-27)

- `.iw-details` directly contains `section#iwInspector.panel-surface.iw-inspector`. This one element owns silhouette-aligned width, card appearance and live-region announcements; remove the separate `.iw-inspector-host`. Update its header/data/footer in place during material selection. Keep the details viewport responsible for centering and independent scrolling, and preserve content-aware fitting probes, 12px card inset/content gap and existing rows.
- The material's “分析组分” action uses the same `.btn.btn-sm` compact primary button as recipe actions. Consume shared control typography, padding, corner, theme colors and focus/disabled states without local button-style overrides. Preserve the current action handler, busy gating and analysis flow.

## User-authorized platform-wide compact text rhythm (2026-11-27)

- Apply the current input typography across the platform's ordinary text. At the large desktop scale, body/chat, process, navigation, buttons/tabs, form controls, table/file names and numerical values use 16px/20px; both homepage inputs fully reuse the conversation composer font role at 16px/20px, weight 400; metadata/status/code use 14px/20px. Preserve existing semantic weights, font families, colors and heading/metric hierarchy. The retained compact scale keeps its existing font sizes with 20px line boxes for ordinary text, with homepage inputs matching the compact composer at 14px/20px.
- `assets/codex-typography.css` is the single owner of complete font roles and aliases. This supersedes the prior 23/26px body and 22/24px process/table line heights, including the earlier input-only exception. Line height includes interline leading; never add 8px between wrapped lines. The input-to-toolbar gap remains 8px; other structural spacing stays on its existing shared roles.
- Keep 26/28px attachment shell line boxes as geometry-only roles so the two visible text rows remain separate; their text uses the new table/caption roles. Preserve capsule, control and chart geometry, functional behavior and input 2–4-line sizing. Validate all routes and expanded content at >=1920px with adaptive heights.

## User-authorized three-part agent capsules (2026-11-27)

- Workbench demonstration capsules are 40px-high pills; the composer-only compact exception is specified above. Icon centers sit on the semicircle/rectangle junctions, exactly 20px from either outer end, superseding centering inside the semicircle area. Use 40px icon columns flanking the left-aligned five-character text column: total width 80px + 5ic. Both icon boxes equal the label line height via 1lh and share the 1.75 stroke; vertically center the icons and label line box in the capsule. Current label typography is 14px/20px large and 12px/20px compact, so icons are 20px square with 10px text clearance. Running uses three 1lh/5 dots and equal gaps, filling the same 1lh width. Idle/queued retain the empty status slot. This supersedes the 16px icon rule. Apply to all four nodes in overview and expanded modes; preserve bounded graph height and existing narrow-column horizontal overflow fallback. Validate junction alignment, line-height equality, vertical centering, icon parity and all execution states.

## User-authorized 20px composer line boxes (2026-11-27)

- Both homepages and conversation editors fully reuse the same typography: `assets/codex-typography.css` owns `--pvk-font-composer`, and `--pvk-font-home-input` directly aliases it with no independent size override. This supersedes all earlier homepage-specific font sizes. Chat messages retain the separate `--pvk-font-chat` reading role, also using 20px line height under the platform-wide rule above.
- Retain native `lh` sizing: conversation and V2 start at two lines (40px) and grow through four (80px), then scroll. Original home keeps four lines (80px), or three (60px) under its existing compact-height rule. Preserve 8px section gap, theme buttons, attachments, drafts and IME/send behavior. The platform-wide rule above extends this rhythm to ordinary text; validate widths >=1920px at adaptive heights.

## User-authorized composer spacing and shared button theme (2026-11-27)

- Both homepages and the conversation composer keep the shared `--control-radius` (8px) on both the shell and buttons. Use 12px horizontal padding and symmetric 8px top/bottom padding, superseding the earlier 16px top inset; retain the existing 8px section gap. Apply through the shared composer style to both homepages and conversations, including focus states. Upload and send are the only toolbar functions; use the shared compact 28px control size. The user's latest correction replaces the circular/neutral buttons with the design system's rounded-square controls and theme colors: send inherits primary fill/white icon; upload inherits primary icon and shared hover treatment. Keep existing font roles, editor line capacities, alignment, drafts, file upload and send/IME behavior.
- `assets/composer.css` owns only the local compact toolbar size and `--pvk-composer-shadow`, matching the inspected Codex light surface with a faint shadow stroke and soft elevation that persists during editor focus. Keep errors semantic and button keyboard focus visible, using the existing theme focus role. This supersedes the earlier 32px composer actions without changing global primary tokens or synchronized REE assets. `scripts/check-design.cjs` permits only the compact toolbar alias and shadow values.
- Validate both homepage routes and conversations at widths >=1920px with adaptive heights; do not add smaller-screen acceptance for this change.

## User-authorized adaptive agent graph structure (2026-11-27)

- Use additional demonstration space moderately while keeping the graph a cohesive centered group. Keep capsule widths, heights, padding, icons and typography unchanged within each global type scale. Cap the graph canvas height at 128px: its two 40px tiers retain a 24–48px gap, with extra height becoming balanced outer whitespace rather than pushing the tiers to the panel edges. Center the coordinator above three evenly distributed children. Retain the existing 12px vertical and 8px horizontal minimum content insets and 8px minimum sibling gaps; narrow/short panes compact spacing before using existing overflow fallback. This supersedes the earlier instruction to fill the entire content height.
- Resize the existing curved connectors with the canvas; preserve packet/status motion, the four existing identities, execution state and display-only nodes. Overview and expanded modes share the same layout rules. Validate taller and wider layouts, narrow expanded columns, connector endpoints and capsule/typography invariance in `scripts/check-agent-height.cjs`.

## User-authorized proportional agent demonstration height (2026-11-27)

- Replace the fixed 144px demonstration height with 20% of the conversation layout height after subtracting three shared 4px spaces. Clamp the preferred height to 144–260px. Preserve about 380px for results by allowing the demonstration down to 130px; only an even smaller available canvas may limit that floor. Results fill the remainder and scroll independently without a page height floor.
- Both viewport width scales share this formula. Keep capsule geometry, font roles, graph centering, card gaps, widths and existing disclosure motion. Expanded mode retains the same graph height as overview (minus the 2px card border); its transcript fills the rest of the full-height agent column. This supersedes earlier fixed-height and 1:5 instructions. Validate live height changes, the comfort/floor/cap transitions, empty and real results, and overview/expanded round trips with `scripts/check-agent-height.cjs`.

## User-authorized merged structure mount and layout (2026-11-27)

- `#panel-interface > article#researchInterface.iw-layout` is the single structure mount/layout element, directly containing `.iw-scene` and `.iw-details`. Put workspace classes, research metadata, focusability and accessible label on this existing mount; never render a nested `.iw-layout` article. Fitting reads the mount itself. Clear its layout classes, mode and object metadata when rendering no output, and restore them for subsequent results. This supersedes the older `#researchInterface > .iw-layout` structure only; preserve the shared pane inset, tab semantics, content-aware direction, card alignment, geometry, typography and hover/selection behavior.

## User-authorized consistent empty/result workbench shell (2026-11-27)

- Empty device presentation retains the complete result module, including the original `#tab-interface` icon/label, tab-row height, panel border, background and shared content inset. Replace only the content with the five-layer schematic. Remove the duplicate title/subtitle from inside the schematic; its accessible panel/stack names still describe the illustration.
- With no open result/preview, reuse the interface tab as a presentation label marked `data-workbench-placeholder`, controlling `workbenchEmpty`. Hide its close control while retaining the same tab width; never add the schematic to persisted result tabs, available results, selected result or material data. When real results exist, restore normal tab visibility, controls, close behavior and `aria-controls`. Closing all results restores the same schematic shell; clicks, Delete, reload and conversation changes must not reopen closed results or create duplicates. This supersedes the earlier instruction to show no tab for the schematic.
- Validate shell/tab/pane geometry and styles across empty → real → closed → reopened states with `scripts/check-workbench-placeholder.cjs`; keep previews, material interaction and independent agent demonstration unchanged.

## User-authorized hover-only layer transparency (2026-11-27)

- All cuboids retain normal semantic colors and full opacity by default. During mouse hover, keep the hovered cuboid fully colored and fade the other cuboid surfaces to 55% opacity; keep labels fully legible. Opacity follows hover independently of the selected material and remains until pointer exit. Exit restores every layer. This supersedes the three-second click emphasis below; remove its timeline and delayed recovery.
- Click still selects the material and restores the default geometric gaps, while color emphasis remains under the stationary pointer until it leaves. Preserve touch and keyboard selection without sticky hover, instantaneous state updates for reduced motion, and cleanup on hidden pages or render changes.

## User-authorized selector removal, card structure and selection hold (2026-11-26)

- Remove the device structure selector DOM, chevron, styles, pointer/keyboard/change handlers and `selectObject` API. Render the first structure supplied by the upstream workbench; retain per-structure material-layer selection within each conversation. No internal structure switching control or switching state remains.
- Material cards use a semantic heading, single-column recipe-style data and a trailing action footer. Use `--card-inset-compact` (12px) and `--gap-content` (12px); preserve the recipe rows' standard 8px vertical padding, dividers and label/value alignment. Titles and functions wrap safely without overlap; functions and footer actions align to the same right inset. Buttons stay within the card and may wrap their labels. Preserve product typography, silhouette width alignment, vertical centering and blank missing values. Fitting probes must retain the inspector host's class-based sizing when IDs are removed.
- Pointer opacity now follows the hover-only rule above, superseding the earlier three-second selection hold. Keep material geometry, hover spacing and keyboard selection unchanged.

## User-authorized silhouette-aligned material cards (2026-11-26)

- Side-by-side material cards match the rendered FRONT face width. Stacked cards match the full rendered front-plus-side silhouette and align with both silhouette edges. Center the card horizontally and center diagram/details vertically in their own available regions. Measure details at their actual card width, including wrapping, when deciding whether stacked content fits; prefer stacked when the diagram can retain at least 75% native size. This supersedes measuring details at full panel width. Retain single-column recipe-style rows, upper-left material name, upper-right function, lower-right action and no measurement-basis field.
- The background fills the entire device pane, including its shared 16px inset. Empty material values remain blank, without dash placeholders or empty unit annotations. Use existing product font roles for diagram labels and material-card content; cancel diagram fitting scale on text without changing font roles. Preserve ordinary overflow-free fitting and the existing detail-scroll fallback for exceptionally short panels or long custom content.
- Current acceptance starts at 1920px viewport width with no minimum height, per the latest global user preference. Preserve existing smaller-screen code, but do not add smaller-screen adaptation or acceptance work for this change.

## User-authorized shared workbench content inset (2026-11-26)

- The `.workbench-pane.wp-body` owns a uniform `--workbench-inset` (16px) on all four sides for structures, composition, previews and empty states. Keep border-box sizing and bounded content. Child panels must not remove this inset or duplicate it as their own outer padding; retain their internal card padding and spacing. Preview headers and bodies align within the pane. Adaptive structure fitting uses the remaining content area. This supersedes earlier edge-to-edge pane exceptions.

## User-authorized content-aware structure direction (2026-11-26)

- Prefer the diagram above single-column details when the actual panel height fits the details at their silhouette-aligned width, the shared 8px gap and the diagram at 75% of its native size (or width-limited size). Recompute for resizing, material selection and changed structures. Use the existing 52:48 side-by-side view when that content does not fit. This supersedes the fixed side-by-side direction below; preserve the flat DOM, direct proportional fitting, cuboid geometry and information card. Keep ordinary layouts free of internal overflow and retain the existing detail-scroll fallback for exceptionally short panels or long custom content.

## User-authorized flat, fully fitted structure layout (2026-11-26)

- Render one direct `#researchInterface > .iw-layout` article owning the workspace metadata, background and two columns. Remove the separate workspace/structure/layout nesting and `.iw-fit` sizing wrapper. Diagram viewport and details are its direct children; retain the independent inspector. Remove stacked outer/scene padding. Fit and center the diagram directly from available width AND height, allowing enlargement as well as reduction, without overflow or scroll coupling to details.
- Preserve the existing 364px slab width, all face geometry, colors, typography, 1:2 body thickness and front-face gaps (8px default, 16px hover, 8px after click/exit). Trim the old 420px frame with asymmetric insets to a 380px frame with 8px stack padding, retaining hover clearance. Apply the same direct fitting to the five-layer placeholder. This supersedes prior fixed 420px frame/asymmetric inset requirements, while preserving 52:48 columns and the information card design.

## User-authorized execution-only node status icons (2026-11-26)

- In the workbench demonstration, idle and queued nodes show no status icon; running nodes show the existing three animated dots, and completed nodes show the check icon. Hide only the unused status contents, retaining the slot and permanent capsule geometry. Preserve actual execution state, identity icons, neutral dashed curves, transmission motion and reduced-motion cleanup. Small message identities and homepage presentation remain unchanged.

## User-authorized curved dashed agent connectors (2026-11-26)

- The workbench demonstration uses smooth cubic curves between the center of the central capsule's bottom edge and each child capsule's top edge. All execution states retain neutral gray dashed connectors, including running; only the identity-colored transmission dot and existing status animations indicate execution. This supersedes the right-angle routing and running solid-line rules. Preserve permanent nodes, endpoint anchoring and homepage styling.

## User-authorized permanent demonstration nodes (2026-11-26)

- Always render the central agent and all three child identities in the workbench demonstration, including empty and knowledge-only conversations. Create their DOM once; task call lists, progress, completion and conversation switches update execution state without removing, rebuilding, fading or hiding nodes. Omitted child calls remain honestly idle; no fabricated messages or activity. Preserve genuine running dots, transmission/completion motion, neutral connectors, reduced-motion/background cleanup and the independent overview/expanded layout transition. This supersedes task-specific graph pruning and node entrance fades. Keep the homepage demonstration unchanged.

## User-authorized uniform material cuboids and hover-only spacing (2026-11-26)

- All workbench material cuboids and the static placeholder use one cap, width, perspective, outline and face geometry. Only semantic color and vertical body thickness vary. Normal bodies are 59px high; interface/thin bodies are 29.5px high. The unchanged 19px cap and 3px insets produce SVG/layout frames of 84px and 54.5px. This supersedes the older 42px frame and overlapping layout, which distorted the cap origin and gaps. Keep the 420px diagram frame, stack insets, inspector and viewport fitting.
- Measure spacing between adjacent FRONT faces: upper front bottom to lower front top. Default is uniformly 8px, including before/after thin layers; hover alone moves neighboring layers by 8px, making the hovered layer's adjacent front-face gaps 16px. The unchanged 19px cap and 6px frame insets require a -17px row margin; retain existing z-order so upper cuboids correctly occlude lower rear caps. This supersedes prior cap-edge gap measurements and the non-overlap rule above. Fixed layer frames prevent text from stretching SVG geometry; full material labels remain available in accessible names and the inspector. Pointer exit and EVERY click (including an already selected layer, while the pointer stays over it) restore default spacing. Persist selection and its inspector/shadow, never the hover gap. Preserve brief spotlight, stationary targets, keyboard access, reduced motion and layer composition analysis.

## User-authorized uniform 4px workbench spacing (2026-11-26)

- Use `--space-1` (4px) for the demonstration and result workbench's outer top/bottom/right insets, spacing from the main conversation, stacked card gap and both horizontal resize tracks. Apply the same top/bottom insets to the expanded agent card. This supersedes earlier 8px outer/card spacing; preserve graph, label and content dimensions and the enlarged resize hit targets. CSS and width/height calculations must use the same spacing.

## User-authorized two-scale workbench geometry (2026-11-26)

- The user explicitly requests small and large desktop layouts, including the current approximately 1280px window. Use the existing typography boundary: <=1440px defaults to a 600px result workbench with a hard 560px minimum; >1440px defaults to 640px with a hard 600px minimum. Both use a 400px minimum expanded agent column. Enforce floors on initial render, pointer/keyboard resizing, reset, legacy preferences, refresh and breakpoint changes without overwriting saved preferences during fitting. This supersedes the 520px default, ratio-only minimum widths and older 1920px-only acceptance rules.
- Replace the forced 1:5 outer split with a shared 144px demonstration on both small and large screens; do not grow it with window height. To preserve about 380px for results, allow it down to a 130px full-graph floor. Results fill the remainder after the three 8px spaces. Very short windows use independent detail scrolling, never a page height floor or shrunken graph capsules.
- Keep device structure internals side by side at all heights, 52:48 diagram/details, with complete fitted material stacks and existing property typography. Remove the height-based stacked alternative. Preserve default paired visibility, idle identities, five-layer placeholder, independent expanded widths, identical graph dimensions through disclosure, motion, closed tabs, resize guides and persistence.
- Document both schemes in DESIGN.md. Own geometry tokens in workbench-layout.css, keep typography in codex-typography.css and REE manifest assets read-only. Preserve proportional resize limits above content floors; compact the sidebar before falling back to a scrollable conversation canvas. Test 1280px, 1440/1441px, large screens and adaptive heights.

## User-authorized always visible workbench combination (2026-11-26)

- Show the agent demonstration together with the result workbench by default in every conversation, including new/empty conversations before any calls. Display the four existing idle identities without fabricating execution, messages or opened agents. Keep actual-activity detection independent of presentation visibility. This supersedes the older no-activity hiding and agent-sizing cleanup rules.
- Preserve overview/expanded modes, saved per-conversation disclosure, identical graph dimensions and existing expansion motion. Overview keeps the full-width demonstration above results with a 1:5 height ratio and uniform 8px outer insets and card gaps. Without results, show the static five-layer schematic below; without messages, full expansion shows the existing waiting text below the graph.

## User-authorized default five-layer structure and uniform 8px insets (2026-11-26)

- When no unclosed result/preview tab exists, retain the workbench and show a static five-layer device schematic, top to bottom: 金属电极 / 电子传输层 / 钙钛矿层 / 空穴传输层 / 透明电极. Reuse the existing device slab geometry, semantic tones, background and viewport fitting. It is a presentation placeholder, never a result, adopted recipe, material record or analysis target; do not synthesize a tab, concrete materials or thickness data. Available selected results replace it; closing every tab restores it.
- Use `--space-2` (8px) for workbench top/bottom/right outer insets, the left spacing from the conversation, all horizontal resize tracks and vertically stacked card gaps. Apply matching outer insets to the independent expanded agent card. Keep the 1:5 split after subtracting the three 8px spaces, and preserve centered conversation reading gutters, bounded capsules, resizing limits and hover/focus/drag guides. This supersedes prior 12px outer insets.

## User-authorized always visible result workbench (2026-11-26)

- Show the result workbench by default in every conversation, including new/empty conversations and after closing the final tab. Keep the existing empty-content placeholder without fabricating tabs or results. Migrate prior hidden preferences, retain closed-tab persistence and original-entry reopening, and preserve result widths/resizing and independent agent disclosure. This supersedes natural result hiding in the previous instruction.

## User-authorized result workbench without collapse (2026-11-26)

- Remove result-workbench collapse/reopen controls and their handlers/styles. Results show whenever an unclosed result/preview tab exists; old saved manual collapse must not hide available tabs. Empty/new conversations and closing the last tab hide results naturally. Reopen closed content through its original workflow/file/report entry. Preserve tab closure/persistence, widths, resizing and the independent overview/expanded agent switch. After final-tab closure, focus the visible agent switch or the main composer.

## User-authorized aligned disclosure widths and compact gaps (2026-11-26)

- In overview, always fit the demonstration card to the result card's width and align both edges, including after manual resizing, repeated expansion/return and viewport fitting. Preserve the independent expanded agent width preference for reopening; this supersedes retaining a differently sized overview card in a wider track below. Keep bounded capsule geometry, result width, DOM, scrolling and disclosure persistence.
- Reuse `--space-2` (8px) for horizontal resize tracks and the vertical gap between overview/results. Retain `--space-3` (12px) outer insets and calculate the default 1:5 heights after subtracting both outer insets and the 8px gap. Existing resize handles stay transparent while idle and show a centered guide on hover, keyboard focus or active dragging, preserving enlarged targets, bounds, cancellation and reset.

## User-authorized identical demonstration and capsules (2026-11-26)

- Overview and expanded modes share the exact same demonstration viewport dimensions, canvas, node geometry and graph controls. Expansion translates that presentation left without resizing/reflowing it, then reveals only the transcript below while results fill upward. Keep the shared 1:5-derived demonstration height even when results are hidden. This supersedes the old overview-only compact graph, automatic 320px expanded width and sole-card full-height rules.
- Start the shared presentation at the result width, preserve its dimensions through mode changes, and change them only for explicit resizing or viewport fitting. Preserve independent result widths. If a manually resized agent presentation differs from results when returned to overview, reserve the wider track and align both cards to the right; retain that demonstration width on reopening and reload. Clear agent-specific sizing when there is no activity.
- All four graph capsules use one bounded width, height, padding, corner, font, icon/name/status track and gap specification, with full names in both modes. Only identity color/icon/text and actual execution state differ. Do not stretch child capsules with the card width or introduce separate central/child or narrow/wide presentation styles. Keep the existing small inline message identities and homepage graph unchanged. Verify exact viewport/canvas/node geometry before/after toggles at 1920–3440px, manual resizing, persistence, connectors and motion.

## User-authorized spatial agent expansion (2026-11-26)

- Keep only the default overview card above results and the fully expanded independent agent column to their left. Pointer expansion moves the same card left first, then fills its height downward while the result card fills upward with its bottom edge fixed. Returning follows the reverse path. Do not restore collapsed buttons, extra placements or intermediate selectable modes.
- Use the shared motion duration/easing and compositor transforms/clipping. Scale only a temporary empty card surface, never live text or graph. Preserve actual graph/transcript DOM, selection, scroll, widths and per-conversation preference. Rapid toggles start from current visible bounds; keyboard/reduced-motion switches settle immediately. Clean up on resize, changed result visibility, backgrounding and conversation changes. Validate with check-agent-motion.cjs, check-agent-cards.cjs and check-design.cjs at widths >=1920px and adaptive heights.

## User-authorized two agent disclosure modes (2026-11-26)

- Remove the collapsed agent button/avatar-stack state entirely. Agent activity defaults directly to the overview card; the only saved modes are overview and expanded. Migrate old collapsed/absent modes to overview while honoring an explicitly expanded mode and legacy expanded=true when mode is absent. No actual activity still means no agent module.
- Keep only the existing view-switch button inside the graph. Full expansion and Escape/legacy close return to overview, never a hidden button state. Preserve result disclosure, 1:5 card heights, spacing, resizable columns, graph/transcript DOM, scroll and conversation isolation. Progress must respect the chosen mode. Verify legacy migration, default/progressive visibility, keyboard/focus, reload and result collapse independently.

## User-authorized inline retrieval results (2026-11-26)

- Retrieval entries reuse the resource library's `kb-file-row` and `kb-mf-name` layout and the sidebar's `REEVisuals.icon('book')` monochrome academic-literature icon. Display a single inline `DOI (year), journal` label (ASCII parentheses and comma; one ASCII space before the opening parenthesis and after the comma, no spaces inside parentheses, and no trailing full stop) with a trailing jump icon, without top/bottom separators. Use the shared default icon size inside a dedicated inline holder, without the file-format holder's 24px stretching, so icons fit within the original text line height. Keep the library's spacing, text truncation and neutral hover treatment instead of a separate publication-row design.
- Remove the retrieval workbench tab, panel and evidence-use area. Search results belong inside their conversation search node, collapsed by default. Clicking the node title or using its native summary keyboard controls toggles the result list. Show one publication per row with DOI, year, journal and the final external-link icon only; omit titles, dates, favicons, excerpts and use annotations from this presentation. Keep the underlying evidence and bibliography intact.
- Preserve incremental result arrival and the user's disclosure state during execution/completion. Retired retrieval entry points locate the inline search node without opening the result workbench. Load retrieval metadata before conversation rendering so saved histories work on initial load. Validate all three demos, progress, reload, keyboard and source links at widths >=1920px with adaptive height. This supersedes the older workbench retrieval and three-line publication layout below.

## User-authorized one-to-five card heights and unified gaps (2026-11-26)

- When both overview and results are visible, split their available card height 1:5 after subtracting outer insets and the inter-card gap. Keep the graph centered vertically when it fits and independently scrollable when short, without shrinking original capsules. A sole visible card fills the available height.
- Reuse `--space-3` (12px) for top/bottom/right outer insets, the gap between stacked cards and transparent horizontal resize tracks. Width calculations must subtract these same resize tracks, preserving actual pane widths, limits and pointer/keyboard operations. Keep separators invisible and all disclosure modes independent.

## User-authorized invisible resize separators (2026-11-26)

- Hide the visible strokes/backgrounds of the result and agent column resize separators. Preserve their layout tracks, enlarged pointer hit areas, resize cursor, keyboard focus indicator, ARIA semantics, width limits, drag/cancel/reset and persistence. Rounded cards supply the visible section boundaries; never remove or disable the separator elements.

## User-authorized two-scale global typography (2026-11-26)

- The user explicitly replaces the 1920px-only baseline with two desktop typography scales: viewport width <=1440 CSS px uses the compact scale, and width >1440 uses the large scale. This supersedes earlier viewport restrictions and fixed Codex 14px type requirements for this work. Height stays adaptive; do not add a third type scale for short windows or narrow panels.
- `DESIGN.md` documents the approved size/leading/weight table. `assets/codex-typography.css` is the only owner of Demo type values, project-prefixed complete font roles and aliases from existing REE font roles. The global font aliases are now explicitly authorized; this supersedes the earlier restriction allowing only `--sans`. Keep manifest-owned REE files and the sibling source checkout read-only. Business CSS consumes complete font roles, never raw font sizes.
- Both homepages, messages, composers, processes, navigation, cards, dialogs, files, research prose, parameters and tables use this contract. Reading text is 14/23 small and 16/26 large; homepage input is 16/26 and 18/28; process text is 14/22 and 15/24. Keep process colors, white user-bubble text and 600 inline emphasis. Preserve existing interaction, resizable panels and line-based composer sizing. Attachment shells use a dedicated 26/28px line box to retain two readable rows.
- Run `check-design.cjs`, `check-typography.cjs`, `check-ree-conversation-design.cjs`, `check-conversation-flow.cjs`, `check-ree-workbench.cjs` and the affected homepage/sidebar/responsive checks. Verify 1440 and 1441 explicitly, representative small/large widths, short heights and resizing back across the boundary.

## User-authorized stacked workbench cards (2026-11-26)

- Present the result workbench as one rounded card containing its existing label bar and content. In overview mode, put the live agent demonstration in a separate rounded card directly above the result card, sharing its full width with a shared spacing gap. Use existing card background/border/radius and subtle shadow roles, with vertical outer insets. This supersedes both the seamless integrated surface and conversation information-rail placement below.
- Keep graph controls in its upper-right without a separate header, original horizontal agent capsules, and expanded agent conversations in their independent resizable column with matching card framing. Preserve column width preferences, result visibility/selections, all three saved agent modes, scrolling and live graph/transcript DOM. Validate at widths >=1920px with adaptive heights, independent collapse/reopen, resize and connector geometry.

## User-authorized conversation information cards and capsule restoration (2026-11-26)

- Restore and preserve the original horizontal agent capsules in every panel width: icon, name and status stay in one row with pill corners. Remove the 96px vertical card override; do not redesign the capsules or small message identities.
- The user explicitly selected the conversation page for the small agent-interaction overview card in its unused right space. Show ONLY that card; do not add structure, execution or other summary cards. At supported viewports (1920px and above), host the same live overview graph beside the reading area only when its original 768px reading width and gutters still fit. Keep expanded agent conversations in their independent column. When there is insufficient space, retain the existing integrated workbench overview and controls. Preserve result widths, tabs, saved modes, connector animation and graph/transcript DOM. This supersedes integrated overview placement only while the information rail fits.

## User viewport baseline (2026-11-26)

- Design and accept layouts at viewport widths of 1920px and above. Do not add mobile/tablet or narrower-window adaptations or require tests below 1920px unless explicitly requested. Existing fallback behavior may remain. Height remains adaptive; there is no assumed minimum height or 1080px requirement. This supersedes older narrow-viewport requirements below for new work and acceptance.

## User-authorized minimum viewport width (2026-11-26)

- Use 1920px as the minimum viewport width for UI design, implementation and layout acceptance. Support widths of 1920px and above. Do not add or require responsive adaptations or layout tests for smaller windows, phones or tablets unless explicitly requested later.
- This supersedes earlier smaller-screen adaptation and viewport-matrix requirements in this file. No minimum height was specified; do not infer a 1080px minimum height. This preference update does not itself request removal of existing responsive code.

## User-authorized material-only seven-layer workbench (2026-11-26)

- Remove all synthetic contact bodies, invisible contact targets, contact selection/keyboard stops, contact inspectors and surface/contact decorations from the interface workbench. Render and inspect actual material layers only. Legacy contact records may remain in source archives but must not create UI or inferred materials. This supersedes earlier contact-boundary interaction requirements.
- Preserve the earlier slab design, original 420px diagram frame, asymmetric stack insets (16px top/bottom, 48px right, 8px left) and 12px overlap. Removing contacts must naturally compact the stack; do not widen or inflate remaining slabs. Keep the original 84px normal material height and use 42px for thin materials (1:2). Preserve typography, colors, perspective, inspector layout and stationary targets. This supersedes the later 48px/96px enlargement. Known thickness ≤10nm is thin; otherwise normal. Without numerical data, explicit interlayers/SAM/modifiers are thin. Do not invent numerical thickness data or imply real-scale proportions. Preserve layer hover separation (12px), persistent selection, brief spotlight, keyboard access, reduced motion and the composition-analysis action.
- Both active design and interface screening demos show seven materials: FTO / NiOx / SAM / perovskite / C₆₀ / SnO₂ / Au. The two design recipes differ by SAM (MeO-DPPACz versus 2PACz); Al₂O₃ remains a subsequent optional study, not part of the displayed baseline. Preserve recipe selection and the structure → explicit layer research → composition results → report flow. Retain legacy recipe IDs solely for saved confirmation/report compatibility.
- Catalog v15 upgrades only built-in demo selections/structures, preserves prior snapshots and leaves custom candidates, drafts, uploads and historical analysis provenance intact. Validate interface, recipe confirmation, layer analysis, current independent-column layout and design checks.

## User-authorized integrated agent overview (2026-11-26)

- Blend the full-width overview into the result workbench surface above its labels: no separate card border, rounding, shadow or gap. Use the existing workbench background across the right column while overview is visible. This supersedes the floating overview card appearance below; retain the dock placement and upper-right controls without a header row.
- Preserve the independent column on full expansion, saved modes, result state, graph/transcript DOM and scroll behavior. Verify contiguous overview/result geometry and responsive transitions with the existing subagent checks.

## User-authorized controls inside agent graph (2026-11-26)

- In both overview and full expansion, agent-route begins directly at the top of its panel. Do not reserve a separate subagent toolbar/header row. Overlay the existing controls group at the graph's upper-right, out of document flow. Anchor to the panel so horizontal graph scrolling never moves the controls. The group remains for accessible naming and keyboard operation only; graph nodes remain display-only. This supersedes the expanded agent header-row requirements below.
- Preserve the full-width overview card outside/above workbench labels, expanded independent column, main/result headers, resize limits, all saved modes and graph/transcript DOM/scroll behavior. Verify zero top gap between graph and panel, controls contained within graph, transitions and responsive connector geometry.

## User-authorized three-column resize limits (2026-11-26)

- The main conversation and all visible right columns together each occupy 20–80% of the available conversation layout width, excluding divider tracks (limits 1:4 and 4:1). With agents and results both expanded, each right column occupies 37.5–62.5% of their combined width (limits 1.5:2.5 and 2.5:1.5). These proportional limits supersede earlier fixed pixel minima/maxima and the shared 40–60% split.
- Each resize changes only its own column. Preserve the other right column's actual pixel width, move it as needed, and let the main conversation absorb the difference. Exception: once the combined right area reaches its 80% maximum, its internal divider redistributes the agent/result widths within the 37.5–62.5% limits while preserving the combined width and left edge, including when a continuous drag first reaches that maximum. The outer agent divider still changes the overall width normally. Pointer, touch, keyboard and reset use the same limits; commit both preferences after redistribution. Escape/pointer cancellation restores both prior widths and preferences.
- `ree-workbench.js` resolves both widths together and keeps unchanged geometry stable across progress refreshes. Only viewport or visibility changes may fit both columns to the available width; preserve stored preferences for restoration in a wider viewport. Compact agent-enabled layouts retain the existing horizontal scrolling inside the conversation region: minimum canvas is three automatic agent widths with full agents, otherwise two and a half; the same ratios apply to that canvas. Keep independent disclosure modes, aligned headers, scroll regions, default widths, sidebar compaction and result/agent content intact. Validate with `check-independent-panels.cjs` and the shared design/workbench/responsive checks.

## User-authorized two-homepage presentation (2026-11-26)

- Delete the first collaboration and research introductory screens. Retain only the original homepage (#home) and V2 (#home-v2). Bare URLs and legacy #intro open V2 directly; the original homepage's V2 link reopens it. Preserve the existing one-gesture/keyboard transition from V2 to the original homepage, reduced motion and entry inertia handling.
- V2 owns its agent graph, structure SVG, labels, lattice and autoplay without cloning deleted screens. Keep capsules without execution statuses, permanent child descriptions, vertical five-layer labels, 3:2 cards, aligned full-width composer, draft/upload/send behavior and visibility-based animation cleanup. Validate at widths >=1920px with adaptive height.

## User-authorized full-width overview card above workbench (2026-11-26)

- The user's explicit correction puts the overview card OUTSIDE and ABOVE the entire result workbench, before its label bar. It fills the complete workbench width, without the old 320px cap. Mount its dock as the workbench shell's preceding sibling in the right column; reserve its own content height without covering messages or results. Put the same compact controls at the card's upper-right. This supersedes the corner-overlay placement and earlier vertical header alignment for the result bar while overview is shown.
- Full expansion still moves the same graph/transcript into the independent resizable agent column, with controls in that column's aligned header. Preserve three saved modes, result width/selection/open state, transcript DOM/scroll and actual graph activity. If results are collapsed, overview remains above the hidden workbench in the same-width right dock; results stay collapsed and their width preference is retained. Collapsing agents removes the card/dock when results are closed. Keep the main header gradient and responsive horizontal column structure intact.

## User-authorized corner overview card (2026-11-26)

- The user's latest correction replaces the in-flow overview row with a small graph-only card at the main conversation's upper-right, below the existing header controls. Anchor it to the conversation, cap its width at 320px and fit smaller columns with insets. Use the existing neutral card border, rounding and subtle shadow; compact only the overview graph. This explicitly supersedes the no-overlay/content-height-row rules for overview alone. Opening overview must not reduce or shift the main reading area; full expansion retains its independent column.
- Preserve the aligned headers, gradient edge, three saved modes, controls, graph activity and transcript DOM/scroll position. Keep result visibility/width/selection independent. Verify the card bounds and unchanged conversation geometry, responsive graph fit and overview/full/collapsed transitions.

## User-authorized aligned conversation headers (2026-11-26)

- Keep one visual header row across main conversation, expanded agent column and result workbench. All segments use the existing 44px tabbar height; visible buttons and document labels use the same 32px height and vertical center. Main conversation header contains compact/overview agent controls and the closed-workbench opener; full agents retain their controls in their own aligned header, and result tabs/collapse stay in the result header. No duplicate controls or floating entry buttons.
- Main conversation header has no hard bottom border: use a short background gradient with masked backdrop blur to soften its lower edge. Preserve the existing other surfaces/dividers. Overview remains a content-height graph row beneath the main header, full agents remain an independent column, and each scroll area stays below its own header. This supersedes header removal and floating-corner rules below. Preserve independent widths, result selection and all three saved agent modes.

## User-authorized agent overview state (2026-11-26)

- The agent module has three per-conversation modes: collapsed button with avatars, overview, and expanded. Overview places the existing live agent-route in a content-height row at the top of the main conversation; hide the transcript and do not reserve an agent column or cover conversation content. The user explicitly chose this location. Complete expansion retains the independent agent column, resize preference, graph and merged transcript.
- The compact disclosure first opens overview. Its collapse control returns either visible mode to the button; a separate view control switches overview and full expansion. Escape collapses with focus restored. Explicit request/reply entries still open the full transcript and locate the requested exchange. Preserve graph/transcript DOM, scroll position, result selection/width/open state and agent preferred width through all transitions. Save `subagentWorkbench.mode`, accept legacy `expanded` when mode is absent, and never let incoming progress change the user's mode. Keep real graph activity, reduced-motion and background cleanup intact. Validate three-state persistence, keyboard behavior, top-row geometry, column independence, message location and responsive layout.

## User-authorized independent agent and result columns (2026-11-26)

- Supersedes the shared 50/50 workbench below: main conversation, agent interaction and result workbench are three separate vertical columns. Results and agents each own their pixel width, resize handle, stored preference and disclosure. Opening/resizing/collapsing agents must preserve the result width, tabs and open state; collapsing results must preserve the agent state and width. Agent content remains a layout region, never an overlay.
- Keep the compact agent entry at the main conversation's top right; move the same module/control to its own column on expansion. Agent width defaults automatically to 320px, with a 256px minimum and 480px maximum, constrained by the remaining conversation width. Reuse existing spacing roles for these dimensions. Preserve preferred width when temporarily clamped and through reload. Double-click/Enter restores automatic width.
- Always retain horizontal columns, including narrow windows; never stack agents beneath the conversation. Under width pressure an expansion/viewport resize may compact the navigation rail once using the existing sidebar implementation. Subsequent explicit user navigation expansion is respected. Only when minimum readable columns still cannot fit may the conversation layout itself scroll horizontally; never overflow the document or shrink the current result width just because agents open.
- Preserve existing source-backed messages, independent scroll positions, real execution motion, reduced-motion and focus semantics. Test all four independent visibility combinations, both resize handles, 1200px automatic navigation compaction, narrow horizontal structure, reload, cancellation and secondary message location. Shared REE assets remain read-only; local `ree-workbench.js` is the existing business adapter, not a manifest-owned source copy.

## User-authorized agent workbench correction (2026-11-26)

- The user explicitly requires a separate area on the left of the results workbench, never an overlay. This correction supersedes the earlier drawer interpretation. Restore the left agent / right result workbench, including its existing 50/50 default and 40–60% divider. Keep the outer workbench sizing intact.
- When collapsed, the single disclosure sits at the main conversation's top right and shows `智能体` plus overlapping child avatars. On expansion, the same module participates in workbench layout with its right-pointing collapse control inside its own top-right corner. No floating panel, shadow or overlay may cover conversation content. Keep the visible heading removed and expansion saved per conversation.
- Preserve message DOM, ordering, reading position, result selection and progressive visibility. Agent-only expansion opens the workbench; collapsing that section closes an otherwise empty workbench. Whole-workbench collapse hides both regions without losing the agent preference. Secondary request/reply entries expand and locate real messages. Use a brief GSAP reveal within the agent region; keyboard/reduced-motion changes are immediate and Escape returns focus to the compact disclosure.

## User-authorized Codex side-panel tabs and header removal (2026-11-26)

- Adapt result/file/report labels to the installed Codex side-panel reference: 32px height, soft neutral gray selection, rounded corners, a fixed leading monochrome icon, left-aligned title and reserved trailing close control. Preserve clean borderless inactive labels, distinct hover, hover/focus-only desktop closure, four-character text minimum, ellipsis and all tab lifecycle behavior. Keep this skin in `workbench-layout.css` and reuse shared tokens.
- Remove the visible agent section header. Retain its accessible name without allocating height, so agent-route begins at the section's top. Overlay the existing single disclosure in the main conversation's upper-right corner with no dedicated toolbar row; retain its position and collapse icon while expanded. Keep whole-workbench collapse in the results header, including when that section is hidden, to avoid a duplicate control in agent-only mode. Preserve message DOM, scrolling and persisted expansion.

## User-authorized collapsible agent interaction (2026-11-26)

- Default the agent interaction section to collapsed, including existing conversations without an explicit `subagentWorkbench.expanded` preference. Real child activity exposes a top-right control in the main conversation: `智能体` followed by overlapping, identity-colored child avatars with no statuses. The latest position correction keeps this same right-anchored control in place while expanded and replaces its label/avatars with the collapse icon; do not add another button to the agent header. The control toggles only the agent section; nodes and identity capsules remain display-only. Include ARIA expanded/controls, tooltips and keyboard operation.
- Persist expansion per conversation. Incoming execution never overrides collapse. Existing result tabs keep their selection and fill the workbench when agents are collapsed; an agent-only workbench closes when its section is collapsed. Explicit request/reply entries expand and locate the real merged messages. Preserve transcript DOM, order, reader position, split ratio and result state through toggles. Whole-workbench collapse stays independent and manual reopening restores the expansion preference.
- Use shared typography/spacing, existing agent icons and identities for the avatar stack. A brief 200ms GSAP opacity/translation reveal may accompany pointer expansion; keyboard/reduced-motion expansion is immediate. Stop motion when hidden/backgrounded, and validate default, progress, persistence, secondary entry, scroll and responsive behavior with existing subagent/workbench checks.

## User-authorized single-row agent capsules (2026-11-26)

- Use one `PVKAgentRoute.pill` renderer for both sizes: a 40px graph capsule with a 20px icon, and a 28px message-identity capsule with a 16px icon. Large capsules have one continuous row: icon, name, status. The user's latest correction makes small capsules static identity decoration with only icon and name, no status markup, state attribute or status in accessible labels/tooltips. This supersedes the two-row node anatomy and status-free central graph node below. The central graph capsule derives its coordination status from actual child activity.
- Keep capsules display-only, fully rounded, with identity colors and no icon backing. Large capsules retain three running dots and a completion check rather than completion text. Reuse small capsules for known agent names in main conversation process/answer text and merged message identities through shared identities; preserve code text, attributes and separate secondary content actions. Keep neutral connector rules, merged message ordering, scrolling and lifecycle intact. Respect reduced motion and hidden/background cleanup for graph and message entrances.
- Compact graphs use short child names and fit all three capsules at 1200px with the full sidebar; small message names truncate within the capsule. Validate both sizes, static small identities through call transitions, main conversation reuse and large-capsule motion with existing graph/subagent checks, plus shared design/layout checks.

## User-authorized source-backed stability process (2026-11-26)

- Keep the existing main conversation, left merged agent transcript/graph and right result workbench. The stability case shows recorded execution progress, not a fabricated plan or private thinking stream. Main/child agent labels and graph nodes remain display-only; explicit secondary content entries may locate a request/reply in the merged transcript without filtering it. Keep execution sequence, incremental DOM and independent scrolling.
- Secondary entries open existing engineering content only: RAG papers/source excerpts, input Excel, DataAgent's unchanged 15-row processed Excel, actual child requests/replies, device structure, composition settings/metrics/processed_data and original charts. Show feature importance only when returned. Do not fabricate lifetime, a best ratio, validation matrices or extra backend fields.
- Complete both composition exchanges and the main summary for the absorber before the main Agent can deliver the single reference PDF after research confirmation. Input-only analysis of another layer, partial/reloaded runs and qualitative feedback never unlock a new PDF. Preserve whole-recipe confirmation: a pending or alternate recipe cannot receive the static reference report. Chart PNGs remain workbench images, never standalone PDF attachments.
- The renamed initial Word file is `稳定性测试要求.docx`, a protocol rather than measured results. Keep original sample values, curated literature, user edits/drafts/uploads and other demos intact during fixture and session migration. Validate with `check-stability-process.cjs`, binary-content/render checks and applicable shared design checks.

## User-authorized global scrollbar reuse (2026-11-26)

- `assets/scrollbars.css` and `assets/scrollbars.js` own all application scrollbars, reusing the sidebar history's 6px track (`--sidebar-inset`), transparent track/idle thumb, `--radius-sm` rounding and `--sidebar-title-fg` active thumb. Each scroll area reveals its thumb while scrolling and hides it 700ms after its last scroll. Use one passive capture listener for existing and dynamically mounted regions; preserve native wheel, keyboard, touch and dragging behavior.
- Keep overflow ownership with the existing components. Conversation layout reserves a stable inner track and matches the floating composer width; compact ordinary chats continue to use document scrolling. Do not restore hidden or differently styled business scrollbars. Browser-owned embedded PDF internals retain native behavior. Shared REE copies remain read-only. Validate with `check-scrollbars.cjs`, design, conversation layout, responsive, sidebar and workbench checks.

## User-authorized whole-recipe confirmation (2026-11-26)

- New device-design runs deliver complete recipe choices in the main conversation before generating an interactive structure. A single explicit `使用配方A / 使用配方B` action per whole recipe selects and confirms, publishes the chosen structure and replaces the chosen button with a circular check icon while removing the other adoption buttons. No default adoption or per-layer mixing; material clicks and upstream `confirmed` / `final` flags never count as user adoption.
- Wrap the complete module (title and candidate cards) in the shared card surface. Show only the concise action title `选择配方` above the candidates, with no description. Every ordered layer row has its functional heading in the left column and composition in the right column, aligned on the first baseline with subtle row separators. Keep long compositions wrapping within the right column. Inside each candidate card show only structure, without recipe numbers or descriptions. Side-by-side cards stretch to the taller card's content height. Before confirmation, place each always-visible adoption button outside and directly below its card, aligned right with intrinsic text width. Reuse the shared primary button colors used by New Conversation. After adoption, replace the chosen button with a non-interactive primary-colored circular check icon in the same lower-right position, with an accessible adopted-recipe label. Remove all other adoption buttons. Keep the action rows at the shared compact control height so the information cards remain aligned. Preserve every information card's neutral appearance and lock further submissions. Do not reserve internal action space.
- Layer row titles align left and compositions align right, flush to the card's inner edges, including wrapped compositions.
- `assets/recipe-confirmation.js` owns the gate, input adaptation and card. Gate structure tabs, node links, research objects and automatic layer creation across progress, reload and conversation changes. Publish only the selected recipe, record the user confirmation and preserve candidates/source snapshots per conversation. Keep existing completed histories intact.
- The supplied legacy snapshot's first items belong to recipe one and second items to recipe two, explicitly confirmed by the user. Apply this positional adapter only with `legacyPaired: true`; retain `C60/SnO2 bilayer` as one alternative and do not copy the shared model fit into individual candidate predictions. Future input uses independent `recipes` with explicit `layerOrder` and complete `layers`.
- The existing offline case offers its documented double-interlayer candidate and no-interlayer control. Downstream analysis uses the chosen whole recipe; the control must not inherit the original static report. Use shared card/type/action tokens without modifying shared REE assets. Run `check-recipe-confirmation.cjs` plus applicable shared design/conversation/workbench checks.

## User-authorized closable workbench tabs (2026-11-26)

- Every result/report/file tab uses the same `workbench-tab-item` wrapper with a tab button containing one flexible `workbench-tab-label` and a sibling close button. Left-align text at the shared leading inset; the text region fills available space while the close control retains its fixed trailing reserve. Preserve this anatomy for dynamically created previews too.
- All workbench labels share a minimum width of four CJK characters (`4em`) plus the existing leading inset and trailing close-button reserve. Short labels use that same width; longer labels grow up to the existing maximum and then ellipsize. Keep the minimum responsive to text size and preserve horizontal overflow.
- Unselected labels use clean text on a transparent surface, with no visible border or shadow. Hover adds only a subtle neutral background and darker text. Selected labels use a gray background and neutral foreground, with no green surface, border or shadow; hovering a selected label deepens its gray background. Keep dimensions and hover-only close behavior stable across all states.
- The latest visual request supersedes the continuous underline style for workbench tabs only. Use compact lightly rounded document labels with neutral selected/hover surfaces, without the slider/underline. Own this adaptation in `workbench-layout.css`, consume existing tokens, and preserve ARIA tab semantics, keyboard navigation, overflow, lifecycle and hover-only close controls. Shared REE assets remain read-only.
- Show every desktop tab close button only while its tab is hovered, including the selected tab. Keyboard focus-visible also reveals it; mouse-click focus alone does not. Keep touch close buttons available and reserve their space to avoid label movement.
- Every result, report/output and file-preview tab has a labeled close button. Keep the close button a sibling of the tab button, preserve shared tab appearance and slider geometry, and support Delete on a focused tab. Closing the selected tab chooses its right neighbor, then its left; closing an inactive tab preserves selection.
- Closed domain tabs stay closed across progress, navigation and reload per conversation. Explicit workflow result entries reopen them. Closing previews removes only preview state/DOM; original report/file cards, data and downloads remain available to reopen. Never duplicate wrappers during synchronization.
- When the final result tab closes, actual agent activity fills the workbench. With no agents, collapse and suppress automatic reopening until an explicit open. Preserve existing split proportions and lifecycle. Validate with `check-workbench-tab-close.cjs` and existing workbench, design, conversation, responsive and file-preview checks. Shared REE assets remain read-only.

## User-authorized display-only agent demonstration (2026-11-26)

- This supersedes node selection, keyboard navigation and clickable delegation mentions below. Central and child nodes are display-only, with no buttons, pressed state, click handlers or pointer/focus affordances. Execution automatically emphasizes running nodes; completed nodes settle into a soft identity tint and a checkmark. The merged transcript remains visible without choosing an agent. Main conversation delegation labels are plain text. Keep application navigation, result tabs and workbench resizing/collapse available.
- Use real execution states and message arrival order; never fabricate activity or replay completed research as a running job. Preserve neutral dashed wires except during running connections, identity-colored transmission points and continuous running dots. New messages alone receive a short GSAP entrance when following the bottom; preserve existing DOM nodes and the reader’s position. Stop animations offscreen, in the background and with reduced motion.
- The graph stays above the merged transcript in the left workbench section. At 1200px with the full sidebar, fit all three compact nodes in the approximately 260px section without horizontal scrolling. Validate with graph, subagent, progressive-workbench, design/conversation and responsive checks.


## User-authorized merged agent messages (2026-11-26)

- The latest request supersedes separate selected-child transcripts and the omission of message identities below. Display every available child request/reply together in one scrollable message stream. Use execution sequence or real timestamps when available, otherwise preserve observed arrival order per conversation. Do not invent timestamps or alter message content.
- Precede every message with one avatar/name row. Requests show the central agent and recipient (`中心智能体 → …`); replies show the child agent. Reuse existing agent icons/colors, shared right-aligned request bubbles and full-width neutral replies. Keep the graph above the transcript. Its child nodes highlight/locate messages without filtering out other agents. Clearing node selection never hides the merged history.
- Preserve the reader's scroll position during progress; follow new messages when already at the bottom. Keep workbench lifecycle, result selection and conversation isolation intact. Validate merged ordering/identities/progress with `check-subagents.cjs`, plus graph, progressive-workbench and shared design/conversation checks.

## User-authorized left agent workbench (2026-11-26)

- The latest layout supersedes the stacked result/agent sections and the vertical node rail described below. Put `subagentPanel` on the left of the result workbench, both full height. A single available section fills the whole workbench. Preserve progressive visibility, independent selection/scrolling and per-conversation collapse preferences.
- The existing section divider now adjusts left/right widths: default 50/50, bounded 40/60–60/40, pointer/touch dragging and Left/Right keys, Home/End bounds, Enter/double-click reset. Preserve the ratio through collapse/reopen and reset it on reload. Keep the outer workbench resize and preferred width unchanged.
- In the agent section, put the graph at the top and the full-width selected conversation below. Center the display-only central node over a horizontal row of child nodes, with connectors from the parent's bottom center to each child's top center. Keep identity colors, running/completion animation, reduced-motion behavior and saved selection. Scroll narrow diagrams inside the graph; Left/Right moves keyboard focus between children.
- Validate with `check-subagents.cjs`, `check-agent-route.cjs`, `check-workbench-row-resize.cjs`, `check-workbench-progressive.cjs` and the existing shared design/conversation/workbench checks.

## User-authorized single file-card standard (2026-11-25)

- All pending attachments, message files, legacy document references and generated outputs use `PVKFiles.card` and the sole body definition in `assets/file-cards.css`. Resource-library `.kb-file-row` is the only separate layout. Both call `PVKFiles.icon` for the same PDF/Word/Excel icon family.
- A removable card passes `{ remove: 'home' | 'chat' }` to the standard renderer. The latest user correction requires a medium 20px button with a 16px glyph aligned inside the upper-right rounded corner, hidden until hover or keyboard focus (always available on touch). Never add body padding or change body dimensions/type/grid. Remove the former external-control offsets and strip spacing. Keep removal state, drafts, file metadata and keyboard focus behavior intact.
- The standard card explicitly owns left text alignment so homepage `.hero` centering cannot affect its format label. File names and format labels share the same left edge in every context; computed-style checks include `textAlign`.
- In the conversation flow, a user attachment strip follows the actual width and right edge of its own message bubble via `messageFileWidths`, without the old 384px strip cap. Short groups align right through the first card's automatic leading margin; overflow begins on the left and scrolls horizontally. Files-only messages omit the empty bubble and use the same 72% maximum message track.
- Every file card in the conversation flow supports pointer activation across its body and keyboard activation. Inputs and historical references open session-scoped file tabs via `PVKResources`; generated outputs and reports reuse their existing workbench tabs. Preserve previews, selection, file content, downloads and session isolation across reload. The former demo attachment modal is removed; resource-library previews retain their existing dialog. Local DOCX/XLSX uploads use `file-preview.js` to show document text / worksheet values; PDF uses the native embedded viewer. Validate with `check-message-file-previews.cjs`, `check-message-files.cjs` and the existing report/conversation checks.
- This user's cleanup narrowly authorizes deterministic removal of retired three-row file grids/operation bars and overridden icon dimensions from synchronized local assets via `scripts/sync-ree-design.cjs`. Do not edit generated copies manually or modify the sibling REE checkout. The manifest records the adaptation and `--check` verifies reproducibility. Preserve shared tokens and all other shared components.
- Delete unused business file-card/chip variants rather than layering overrides. Validate body geometry, corner-button positioning, icon identity, removal and persistence using `scripts/check-file-cards.cjs`, plus existing file, homepage and conversation checks.

## User-authorized sidebar collapse (2026-11-25)

- The 2026-11-26 motion correction uses a 200ms sliding reveal with the existing `--motion-dialog` duration, clip/translation only and no icon scaling. Move the external control and sidebar edge together, preserve centered content positions at the start, support reversal from the current position and skip positional movement with reduced motion. Keep the right divider visible in collapsed mode; hide only the account footer's horizontal separator when collapsed. Shared REE assets remain read-only.
- `assets/sidebar.css` and `app.js` provide a 52px collapsed rail. Navigation buttons are 36px squares centered in the collapsed rail, preserving the expanded icon coordinates. The latest correction (2026-11-26) makes the account button and its filled avatar a true 36x36px circle in both sidebar states; keep its bounds and leading inset unchanged across desktop toggles. Keep the trailing account action aligned with history actions. Place the expanded `sidebarToggle` within the sidebar header to the right of the full brand title; reserve its space without overlap. Keep the collapsed opener outside the rail and preserve its sliding transition. On narrow screens the expanded header contains the control without a separate top control row. The separate compact `sidebarHome` link always navigates home, including on hover/focus, without expanding the sidebar. Expanded mode retains the original brand home link and collapse glyph. Only labels, history and the trailing account-more action disappear in collapsed mode. Preserve view/reload preferences and keyboard focus. Keep shared REE assets unchanged.

## User-authorized removal of inline references (2026-11-25)

- This platform has no inline-reference feature. Homepage and conversation editors accept plain text; typing `@` must not open a menu or create a token. `assets/composer.js` replaces the former local `ree-composer.js` adapter, preserving shared surface classes. This supersedes earlier instructions to preserve composer references, not the read-only canonical REE assets or sibling checkout.
- Uploads use the shared removable `PVKFiles.card` strip above editor text. Conversation pending attachments live in each session's `pendingFiles`, survive reload/navigation and clear on send; removal updates pending files. Old draft file tokens migrate to cards and other tokens become plain text. Existing message attachments and evidence remain intact.

## User-authorized homepage case attachments (2026-11-25)

- Selecting a homepage case prefills its first user message and that turn's files together. Render pending files inside the homepage input surface using `PVKFiles.card`, `.kb-mf.case-file` and the horizontally scrolling `.case-files` strip. Keep the attachment strip, editor and toolbar as three vertically stacked regions with equal gaps; the strip adds no bottom inset of its own. Switching cases replaces prior simulated attachments and preserves real user uploads; deduplicate names without losing upload metadata.
- Homepage pending files live in `homeFiles`, separate from editable text. Preserve them across edits, navigation and reload, merge their file references when sending, and clear them on send or new conversation. Restore legacy inline file references into the same row. Removal affects the actual pending files; a prompt missing a required case attachment starts an ordinary conversation rather than silently reattaching it. Shared REE composer sources remain read-only.

## User-authorized homepage alignment and input size (2026-11-25)

- The homepage institution-logo row spans the same width and shares both horizontal edges with the homepage input box. `assets/home.css` removes its earlier 650px cap while keeping responsive logo proportions.
- Homepage input and placeholder use the dedicated `--pvk-font-home-input` role in `assets/codex-typography.css`: 16px / 1.625, weight 400, with the existing chat foreground. This supersedes the homepage part of the earlier shared 14px composer role. Conversation inputs and messages stay at 14px / 1.625. Preserve the shared composer surface, toolbar and responsive three/four-line capacity using `lh` units. Responsive comparisons allow this intentional type-size difference.

## User-authorized search spacing (2026-11-25)

- The search dialog uses shared spacing roles consistently at all viewport sizes: 16px shell padding on every side, 8px between heading and input, and one 16px gap between controls and results. Do not stack result-region padding onto this gap or add a separator below the input.
- Heading, search input and results share one full-width track inside the shell. Keep the shared 560px search-dialog width and responsive viewport cap. Do not reserve a blank scrollbar gutter in the list.
- Result rows use 8px vertical insets, the input's horizontal text inset (including its border), and a 44px minimum target height. Each row reuses the homepage case-card `case-go icon icon-arrow-up-right` icon, hydration and hover color. Long titles truncate before the fixed-size icon.
- The shell keeps a fixed 352px height (11 shared 32px spacing units), limited by the shared responsive viewport cap. Filtering, fewer results and empty results never resize or reposition the shell or input. Only the list scrolls. Keep the dialog centered, with no helper or result-count rows; show the empty-state message centered in the results region only when there are no matches.

## User-authorized demo file unification (2026-11-25)

- Conversation uploads, references, generated documents and reports all use `PVKFiles.card` and the existing `.kb-mf.case-file` two-row attachment surface and `.case-files` scrolling. Do not add a second report-card style. The resource library uses the same Microsoft PDF/Word/Excel icon family.
- Only PDF, Word (`.doc` / `.docx`) and Excel (`.xls` / `.xlsx`) are allowed as user-facing attachments and downloads. HTML remains an internal webpage/preview implementation format only. Do not expose HTML, Markdown, CSV, JSON, TXT or images as downloadable demo files.
- `scripts/build-device-demo.cjs` builds genuine PDF/OOXML binary fixtures and the offline file catalog; never rename text payloads to Office extensions. Keep source data values and provenance intact. Shared REE assets stay read-only.
- Validate download signatures, extracted contents, shared card geometry, rejected upload formats, resource listing and saved-session migration with `check-file-formats.cjs`, plus existing design/conversation checks.

- REE-Science is the visual source of truth. The sibling checkout is `../../稀土/REE-Science`; use `REE_SCIENCE_ROOT` or `--source` when it lives elsewhere.
- `assets/ree-design-manifest.json` lists the read-only shared assets. Never edit these copies or generated `assets/ree-*.js` by hand. Run `node scripts/sync-ree-design.cjs` to copy the complete shared stylesheet entry, tokens, components, icons, original conversation renderer and dropdown placement from REE.
- Sidebar structure uses the shared `sb-brand-zone`, `sb-quick`, `sb-scroll`, `sb-tools`, `sb-history`, `sess-row` and `sb-foot` components. Only history rows scroll on desktop; compact desktop retains the full sidebar and mobile uses REE's document-flow navigation. Keep business event hooks separate from shared visual classes.
- `assets/style.css` is the single shared stylesheet entry. Do not add another theme or redefine shared CSS variables in business styles. Consume the existing REE semantic and complete font roles.
- Conversation process cards, steps, tool nodes, user bubbles and answer text use REE markup and styles. Business code adapts case data and lifecycle only; do not add a conversation skin, custom status labels, icon dimensions or typography overrides.
- After UI changes, run `node scripts/check-design.cjs`. For conversation changes, also run `check-ree-conversation-design.cjs` and `check-conversation-flow.cjs`; for layout changes, run `check-ree-workbench.cjs`. Browser checks use `playwright-core` and `PVK_CHROME_PATH` when necessary.

## User-authorized typography adaptation (2026-11-25)

- The user's latest request applies the inspected local Codex typography to this project. This narrowly supersedes the typography restrictions above: `assets/codex-typography.css` owns the system sans stack and conversation text roles, with project-prefixed tokens. It may alias `--sans`; all other shared tokens and assets remain read-only.
- Main and subagent messages use 14px / 1.625, weight 400, #1a1c1f (user bubbles retain white text on the shared blue background); process text uses 14px / 22px and 70% foreground; planning summaries use 60%. Homepage and conversation editor text use the same `--pvk-font-chat` and `--pvk-chat-text` roles via `.composer .cmdbox .cmd-input` in the typography adaptation. Placeholders inherit the editor font and keep the shared muted color. Input heights use `lh` units to preserve two-to-four-line conversation growth and three/four homepage lines when the body role changes. Inline emphasis stays 600. Pending rows must not multiply text opacity. Navigation and table sizes retain REE roles. No local process markup or geometry changes.
- New typography values belong only in this adaptation file. `check-design.cjs` validates its allowed scope, and `check-ree-conversation-design.cjs` checks the new computed text values independently while preserving REE geometry, icons and other appearance parity.

## User-authorized primary-color replacement (2026-11-25)

- Use one primary color, `#1b9857`, explicitly selected by the user. The user also requested removal of residual blue hover and related interaction states. `assets/pvk-theme.css` may override --primary and the nine existing --reference-blue-* aliases to use this same primary for actions, links, focus and selection feedback. Do not introduce a separate palette or new color-scale tokens.
- Preserve warning/error, file-format, neutral, logo and archived image colors. Existing components keep their current semantic bindings. Shared assets remain read-only; do not modify the sibling REE checkout.
- `check-design.cjs` limits changes to primary-related aliases. The conversation reference fixture applies the same primary states while preserving REE structure and typography. Sidebar checks verify green hover, pressed and keyboard-focus states.

## User-authorized conversation sizing (2026-11-25)

- `assets/conversation-layout.css` owns the central reading column and matching composer geometry. Its only local token is `--pvk-chat-max-width: 48rem` (768px at the normal root size). Keep REE components and source copies unchanged.
- Center messages and the input box with identical widths and responsive 16–32px gutters based on the central container. The column shrinks when the workbench opens or resizes. Single-column and workbench modes share desktop dock placement. Compact layouts use document flow without artificial 680/620px center/column minima.
- Run `check-conversation-layout.cjs` for open/closed/resized panels, long content, responsive widths and text scaling, plus the existing design, conversation and workbench checks.

## User-authorized workbench width (2026-11-25)

- `assets/workbench-layout.css` overrides only the preferred workbench width to 520px, as confirmed in a 1200px-wide window with the full 240px sidebar. Keep the shared 400px main-conversation minimum; the workbench split automatically clamps at narrower widths. At 1200px, preserve the measured 439px main conversation, 231px node rail and 289px subagent conversation. Keep the shared minimum, max calculation, resize interaction and storage behavior intact. Run `check-ree-workbench.cjs` to cover this and existing resize behavior.

## User-authorized global responsive layout (2026-11-25)

- `assets/responsive.css` owns cross-page geometry adjustments and loads after conversation layout, before typography. Keep shared assets and design tokens unchanged.
- Support the current 1280×720 screen, including 1280×580 browser content and shorter windows. Reflow workbench fields by their container width, keep preview frames usable in stacked mode, fit case conversation height to the viewport, and align resource header backgrounds with mobile gutters.
- Keep mobile navigation in document flow. Home content should not reserve another full viewport below it. Preserve scroll access to long messages, tables and workbench content.
- Homepage and conversation composers share `configureComposer` in `app.js` and `assets/composer.css`: direct paperclip upload, square arrow-up send button and no hint row. The conversation editor defaults to two lines, grows with typed/wrapped/restored content up to four lines, then scrolls internally; deleting content shrinks it back to two lines. Use native contenteditable auto height and `lh` units derived from the shared body font role. Homepage reserves three lines on compact screens (width ≤1360px or height ≤720px) and four on larger screens via its scoped rule in `responsive.css`. Preserve the shared REE editor and references. Validate with `check-home.cjs` and the cross-page composer comparison in `check-responsive.cjs`.
- Run `node scripts/check-responsive.cjs` alongside design, conversation layout, workbench and sidebar checks. It covers 11 viewport sizes, all three conversations, available tabs, search/preview dialogs, panel resizing and multiline input.

## Workbench navigation fixes (2026-11-25)

- Keep the collapse action inside `.workbench-header`; only the closed-workbench opener floats above the conversation. The header owns its full-width shared tab divider.
- The user requested independent stacked workbench sections: `.workbench-results` contains result tabs and content above; `.subagent-panel` contains agent labels and conversations below. Default to equal heights with independent content scrolling. `.workbench-row-split` allows pointer/keyboard resizing between 40% and 60% (the user's 4:6 limit); double-click or Enter restores equal heights. Keep the adjusted ratio while switching tabs or collapsing/reopening; a fresh page starts at 50%. The lower section shows an empty state when no agent is open. Validate bounds, cancellation and responsive resizing with `check-workbench-row-resize.cjs`.
- Selecting results or reports preserves the lower agent conversation; opening an agent preserves the selected result and its underline. Persist the two selections independently.
- `.workbench-navigation` owns result-tab horizontal scrolling. The lower section header contains only the title `智能体交互`; no agent labels, tabs, status badges or close buttons. Agent selection and keyboard focus belong to the vertical nodes. Run `check-subagents.cjs` for selection, keyboard behavior and section/header bounds.

## User-authorized progressive workbench visibility (2026-11-25)

- Start new conversations with the workbench collapsed. Retrieval becomes available at execution start and updates at each returned tool result; composition and device-structure tabs wait for their corresponding completed nodes. Keep display order retrieval / device structure / composition analysis, and append report tabs on explicit preview.
- The first real child call (running/done or carrying messages) can independently open the workbench. Queued or idle nodes alone do not count. Preserve the first automatic child selection, then respect manual selections and closures across subsequent progress. Explicit agent mentions may reveal the lower section.
- Show only available sections: one section fills the entire workbench height; when both exist, restore the current 50% default or user-adjusted 40–60% split. Hide the divider in single-section mode. Put the collapse action in the upper header when available, otherwise in the lower header; the lower header remains title-only in split mode. This supersedes the earlier always-visible two-section requirement.
- Manual collapse suppresses all automatic reopening from new results or calls, while data keeps updating. Explicit open, result entry, agent mention and report preview reopen it. Store open/selection state per conversation, preserve the split through collapse/reopen, and reset the split on a fresh page. Keep the underlying evidence intact; offline demos reveal verified literature progressively as retrieval tools complete.

## User-authorized subagent conversation layout (2026-11-25)

- Inside the lower agent section, size the vertical node rail from the card width, centered parent connector, branch length and insets; cap it at half the available width so the conversation retains space. The user's latest request supersedes the fixed 1:3 ratio; there is still no horizontal resize control. The display-only parent is named `中心智能体`, has no status row or execution state, and emits connectors from the center of its bottom edge. Only child nodes select conversations. Default to the first child that starts execution or receives messages, then preserve manual selections and closures across progress refreshes.
- Node names and status indicators occupy two contiguous text lines without separate surfaces or a gap. The user's latest size adjustment makes the unbacked square icon 24px (`--space-6`), vertically centered within the two-line track; it supersedes the earlier full-height icon requirement. Preserve card height and padding. Width calculations and text insets follow the smaller icon. Running nodes retain GSAP dot and connector motion for the duration of execution; completion stops the loop and presents a checkmark plus distinct node styling. Stop motion when hidden, collapsed or reduced motion is preferred.
- Every main/child node retains a visible card surface and border, including unselected nodes; selection adds the node's identity border and tinted surface. Keep the icon itself unbacked. Reserve eight ideographic characters for the name track when space permits, with consistent card padding and responsive shrinking inside the node-sized rail.
- The main node keeps the primary green. The three child nodes have user-requested stable identity colors: data blue, composition purple, interface amber. `pvk-theme.css` owns only these three additional project color roles; `subagents.css` consumes them for names, icons, indicators, transmission dots and card interaction states. Connectors always use the same neutral gray: only running paths are solid; idle, queued and completed paths are dashed, including when selected. GSAP animates colored round transmission dots independently and never overrides the connector dash pattern. Identity color persists through selection and execution states; completion still uses the checkmark and completed styling. This narrowly supersedes the primary-only color restriction for these nodes, leaving shared tokens and other surfaces unchanged.
- Subagent request and response messages omit visible avatars and sender names. Reuse the main conversation's `chat-msg is-user / is-ai` layout and shared `chat-bubble-user` request surface (right-aligned, 72% maximum width). Replies span the available width and retain a neutral bubble. This explicitly authorizes the local reply surface in `subagents.css`; shared assets and the main conversation stay unchanged.

## User-authorized retrieval list (2026-11-25)

- Retrieval rows use three fixed lines: paper title with a right-aligned jump icon, DOI, then publication date (YYYY-MM-DD) | real journal website favicon + journal (local assets/icons/journals copies). Omit the leading source dot and excerpt from the list; keep original evidence and excerpts in stored data. Rows link directly to their source webpage in a new tab, using an explicit HTTP(S) URL or DOI resolver. There is no retrieval preview dialog. Sources without an external URL remain plain rows without a jump icon. Use the shared hit components and typography, with scoped geometry in research-workbench.css. Bibliographic display annotations live in retrieval-metadata.js and apply to saved sessions as well.

- The three demos show curated real literature (4 stability / 3 interface / 2 knowledge) via `PVKRetrievalMetadata.forDemo`, only after their existing RAG evidence gate. Keep uploaded records and task protocols as original internal evidence; do not relabel them as papers. Follow-up confirmations, feedback and teaching calculations reuse the existing papers. Verify changes against the Crossref snapshot and `check-retrieval-literature.cjs`; retain the per-paper relevance and transfer limits.

## User-authorized independent homepage V2 (2026-11-26)

- V2 agent identities use PVKAgentRoute.pill with the shared large capsule styling and showStatus: false; omit status DOM, state attributes and status in accessible labels. Keep three child descriptions permanently visible beneath their capsules. Reuse the shared capsule entrance and transmission animation helpers; pause on page exit/background/reduced motion, skip entrance for keyboard page turns, and keep explanatory highlighting separate from execution states. The complete 3:2 introduction-card row and actual composer surface have identical widths and aligned outer edges.

- The three child agent descriptions are permanently visible inside their own V2 cards; remove the shared rotating agent caption on this page. Continue automatic diagram emphasis without changing or hiding these descriptions. Arrange the five device layer labels as ordered vertical rows beside the structure diagram, beside the structure diagram. Preserve both homepage versions; the separate introductory screens have been removed. Validate new layout changes at 1920px and above, with adaptive height.

- Preserve original #home and keep V2 as the only .intro-stage, with existing institution logos/platform name at top, passive agent/device cards in a 3:2 desktop ratio, open central spacing and actual composer at the bottom. Stack cards on narrow screens. No page numbers/navigation/footer or sample-question cards. Automatic diagram emphasis plays only while settled on V2 and visible; pause while turning/backgrounded.
- assets/home-v2.css and .js own the experiment. Move the existing homeForm DOM into its V2 dock while that page is visible; restore its original position on exit. Preserve actual draft/upload/send/IME behavior and original home layout. #home-v2 directly previews this page. Keep presentation paging between V2 and the original homepage/workspace and preserve one-gesture turns, reverse/keyboard/touch, reduced motion and entry inertia handling. Validate both homepage routes, shared design and applicable homepage/sidebar checks.
## User-authorized removal of the empty device schematic (2026-11-27)

- Remove the static five-layer workbench placeholder, its rendering/fitting/styles and synthetic interface tab state. When no result/preview is open, keep the existing workbench shell with an empty content area and no active result tab. Only actual available results or explicit previews create visible tabs. Preserve real structures, recipe confirmation, tab closure/reopening, saved state and workbench disclosure. This supersedes all earlier five-layer placeholder requirements; the separate homepage illustration remains unchanged. Validate empty → real → closed → reopened states, reload and conversation changes with `scripts/check-workbench-placeholder.cjs` at widths >=1920px and adaptive heights.

## User-authorized conversation reading rhythm (2026-11-30)

- Main conversations use 8px for related content, 16px between a question and its first answer content or between answer sections, and 32px before the next user turn. Reuse `--space-2`, `--space-4` and `--space-8`; retain component-specific padding and established sizes. No initial message margin, empty wrapper spacing or cumulative margin/padding around generated files. Answer-to-file spacing is exactly 8px.
- Keep REE inline escaping/citation rendering and read-only shared assets. The project answer adapter adds semantic paragraphs, headings, lists, tables and escaped code using existing components/type roles. Preserve source facts, citations and streaming behavior. Agent conversations reuse these prose blocks and compatible message spacing, retaining their distinct bubbles and identity headers.
- Uploaded files remain with their user question; assistant files appear at the answer footer via the shared file-card component, preserving existing generated outputs and avoiding duplicates. Main answers remain full-width plain text; user bubbles retain their 72% cap. Typography, reading width, workbench disclosure, graph geometry and motion remain unchanged. Validate at widths >=1920px and variable heights with `check-conversation-rhythm.cjs` plus existing design, conversation flow and agent checks.

## User-authorized agent disclosure polish (2026-11-30)

- Preserve the 200ms shared-element graph transfer, 118px composer card, adaptive expanded height and unscaled capsules. During either direction, hide both live graph mounts so only the travelling copy is visible. Snapshot graph geometry, backdrop/transcript opacity and both toggle glyph opacities on reversal.
- Establish the opaque overlay backdrop in the first half of expansion, then reveal the transcript in the second half; reverse that ordering on collapse to avoid overlapping workbench and agent text. Keep the full transition within the existing duration/easing tokens. Cross-fade the existing expand/collapse SVG groups using the 150ms state token and give the button shared neutral hover/pressed feedback. Keyboard and reduced-motion disclosure remain immediate; cleanup both live mounts and every animation on interruption, resize, session change or backgrounding.


